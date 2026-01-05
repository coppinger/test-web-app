const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const announcements = document.getElementById('announcements');

// Load tasks from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFocus = -1;

// Gamification System
let gamificationData = JSON.parse(localStorage.getItem('gamificationData')) || null;

function initializeGamification() {
    return {
        version: 1,
        xp: 0,
        level: 1,
        streak: {
            current: 0,
            longest: 0,
            lastCompletionDate: null
        },
        dailyGoal: {
            target: 5,
            todayCount: 0,
            lastResetDate: new Date().toISOString().split('T')[0]
        },
        achievements: [],
        stats: {
            totalTasksCompleted: 0,
            totalTasksCreated: 0,
            joinedAt: new Date().toISOString()
        },
        settings: {
            enabled: true,
            soundEffects: false,
            showAnimations: true
        }
    };
}

function getGamificationData() {
    if (!gamificationData) {
        gamificationData = initializeGamification();
        saveGamificationData();
    }
    return gamificationData;
}

function saveGamificationData() {
    localStorage.setItem('gamificationData', JSON.stringify(gamificationData));
}

function calculateLevel(xp) {
    return Math.floor(Math.sqrt(xp / 10)) + 1;
}

function getXPForNextLevel(currentLevel) {
    return Math.pow(currentLevel, 2) * 10;
}

function checkAndResetDailyGoal() {
    const data = getGamificationData();
    const today = new Date().toISOString().split('T')[0];

    if (data.dailyGoal.lastResetDate !== today) {
        data.dailyGoal.todayCount = 0;
        data.dailyGoal.lastResetDate = today;
        saveGamificationData();
    }
}

function updateStreak() {
    const data = getGamificationData();
    const today = new Date().toISOString().split('T')[0];
    const lastDate = data.streak.lastCompletionDate;

    if (!lastDate) {
        // First task ever
        data.streak.current = 1;
        data.streak.longest = 1;
        data.streak.lastCompletionDate = today;
    } else if (lastDate === today) {
        // Already completed a task today, streak unchanged
        return;
    } else {
        const lastDay = new Date(lastDate);
        const todayDay = new Date(today);
        const diffDays = Math.floor((todayDay - lastDay) / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
            // Consecutive day
            data.streak.current++;
            if (data.streak.current > data.streak.longest) {
                data.streak.longest = data.streak.current;
            }
        } else if (diffDays > 1) {
            // Streak broken
            data.streak.current = 1;
        }
        data.streak.lastCompletionDate = today;
    }

    saveGamificationData();
}

function addXP(amount) {
    const data = getGamificationData();
    const oldLevel = data.level;

    data.xp += amount;
    data.level = calculateLevel(data.xp);

    saveGamificationData();

    // Check for level up
    if (data.level > oldLevel) {
        showLevelUpAnimation(data.level);
        checkAchievements();
    }

    return data.level > oldLevel;
}

// Plant watering system
function getWateringFrequencyOptions() {
    return {
        daily: { days: 1, label: 'Daily' },
        weekly: { days: 7, label: 'Weekly' },
        biweekly: { days: 14, label: 'Bi-weekly' },
        monthly: { days: 30, label: 'Monthly' }
    };
}

function calculateNextWateringDate(lastWatered, frequency) {
    if (!lastWatered) return new Date();
    
    const lastDate = new Date(lastWatered);
    const frequencyOptions = getWateringFrequencyOptions();
    const days = frequencyOptions[frequency]?.days || 7;
    
    const nextDate = new Date(lastDate);
    nextDate.setDate(nextDate.getDate() + days);
    return nextDate;
}

function isPlantNeedingWater(plant) {
    if (!plant.plantInfo) return false;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const nextWatering = calculateNextWateringDate(plant.plantInfo.lastWatered, plant.plantInfo.wateringFrequency);
    nextWatering.setHours(0, 0, 0, 0);
    
    return nextWatering <= today;
}

function isPlantOverdue(plant) {
    if (!plant.plantInfo) return false;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const nextWatering = calculateNextWateringDate(plant.plantInfo.lastWatered, plant.plantInfo.wateringFrequency);
    nextWatering.setHours(0, 0, 0, 0);
    
    return nextWatering < today;
}

function waterPlant(taskIndex) {
    const task = tasks[taskIndex];
    if (!task.plantInfo) return;
    
    task.plantInfo.lastWatered = new Date().toISOString();
    localStorage.setItem('tasks', JSON.stringify(tasks));
    
    renderTasks();
    announceToScreenReader(`Plant watered! Next watering: ${formatDate(calculateNextWateringDate(task.plantInfo.lastWatered, task.plantInfo.wateringFrequency))}`);
}

function formatDate(date) {
    return date.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric' 
    });
}

function showWateringReminders() {
    const plantsNeedingWater = tasks.filter(task => task.plantInfo && isPlantNeedingWater(task));
    
    if (plantsNeedingWater.length === 0) return;
    
    let reminder = document.querySelector('.watering-reminder');
    if (reminder) reminder.remove();
    
    reminder = document.createElement('div');
    reminder.className = 'watering-reminder';
    
    const plantNames = plantsNeedingWater.map(p => p.text).join(', ');
    const verb = plantsNeedingWater.length === 1 ? 'needs' : 'need';
    
    reminder.innerHTML = `
        <div class="reminder-content">
            <span class="reminder-icon">💧</span>
            <span class="reminder-text">${plantsNeedingWater.length} plant${plantsNeedingWater.length > 1 ? 's' : ''} ${verb} watering: ${plantNames}</span>
            <button class="reminder-close" onclick="this.parentElement.parentElement.remove()">×</button>
        </div>
    `;
    
    const container = document.querySelector('.container');
    const gamificationHeader = document.querySelector('.gamification-header');
    if (gamificationHeader) {
        gamificationHeader.after(reminder);
    } else {
        const h1 = container.querySelector('h1');
        h1.after(reminder);
    }
}

// Achievement definitions
const ACHIEVEMENTS = [
    {
        id: 'first-steps',
        name: 'First Steps',
        description: 'Complete your first task',
        icon: '🎯',
        check: (data) => data.stats.totalTasksCompleted >= 1
    },
    {
        id: 'getting-started',
        name: 'Getting Started',
        description: 'Complete 10 tasks',
        icon: '⭐',
        check: (data) => data.stats.totalTasksCompleted >= 10
    },
    {
        id: 'productivity-pro',
        name: 'Productivity Pro',
        description: 'Complete 50 tasks',
        icon: '🚀',
        check: (data) => data.stats.totalTasksCompleted >= 50
    },
    {
        id: 'century-club',
        name: 'Century Club',
        description: 'Complete 100 tasks',
        icon: '💯',
        check: (data) => data.stats.totalTasksCompleted >= 100
    },
    {
        id: 'week-warrior',
        name: 'Week Warrior',
        description: 'Maintain a 7-day streak',
        icon: '🔥',
        check: (data) => data.streak.current >= 7
    },
    {
        id: 'dedication',
        name: 'Dedication',
        description: 'Maintain a 30-day streak',
        icon: '👑',
        check: (data) => data.streak.current >= 30
    },
    {
        id: 'level-master',
        name: 'Level Master',
        description: 'Reach level 5',
        icon: '🏆',
        check: (data) => data.level >= 5
    },
    {
        id: 'daily-driver',
        name: 'Daily Driver',
        description: 'Complete daily goal 7 days in a row',
        icon: '📅',
        check: (data) => data.dailyGoal.streakDays >= 7
    },
    {
        id: 'task-creator',
        name: 'Task Creator',
        description: 'Create 100 tasks',
        icon: '✏️',
        check: (data) => data.stats.totalTasksCreated >= 100
    },
    {
        id: 'clean-slate',
        name: 'Clean Slate',
        description: 'Complete all tasks on your list',
        icon: '✨',
        check: (data) => {
            const incompleteTasks = tasks.filter(t => !t.completed).length;
            return tasks.length > 0 && incompleteTasks === 0;
        }
    },
    {
        id: 'consistency-king',
        name: 'Consistency King',
        description: 'Maintain a 14-day streak',
        icon: '👹',
        check: (data) => data.streak.current >= 14
    },
    {
        id: 'early-adopter',
        name: 'Early Adopter',
        description: 'User for over 30 days',
        icon: '🌟',
        check: (data) => {
            const joinDate = new Date(data.stats.joinedAt);
            const now = new Date();
            const diffDays = Math.floor((now - joinDate) / (1000 * 60 * 60 * 24));
            return diffDays >= 30;
        }
    }
];

function checkAchievements() {
    const data = getGamificationData();
    const unlockedIds = data.achievements.map(a => a.id);

    ACHIEVEMENTS.forEach(achievement => {
        if (!unlockedIds.includes(achievement.id) && achievement.check(data)) {
            // Unlock achievement
            data.achievements.push({
                id: achievement.id,
                unlockedAt: new Date().toISOString(),
                seen: false
            });
            saveGamificationData();
            showAchievementNotification(achievement);
        }
    });
}

function getAchievementProgress(achievement) {
    const data = getGamificationData();

    if (achievement.id === 'first-steps') return { current: data.stats.totalTasksCompleted, target: 1 };
    if (achievement.id === 'getting-started') return { current: data.stats.totalTasksCompleted, target: 10 };
    if (achievement.id === 'productivity-pro') return { current: data.stats.totalTasksCompleted, target: 50 };
    if (achievement.id === 'century-club') return { current: data.stats.totalTasksCompleted, target: 100 };
    if (achievement.id === 'week-warrior') return { current: data.streak.current, target: 7 };
    if (achievement.id === 'dedication') return { current: data.streak.current, target: 30 };
    if (achievement.id === 'level-master') return { current: data.level, target: 5 };
    if (achievement.id === 'task-creator') return { current: data.stats.totalTasksCreated, target: 100 };
    if (achievement.id === 'consistency-king') return { current: data.streak.current, target: 14 };
    if (achievement.id === 'early-adopter') {
        const joinDate = new Date(data.stats.joinedAt);
        const now = new Date();
        const diffDays = Math.floor((now - joinDate) / (1000 * 60 * 60 * 24));
        return { current: diffDays, target: 30 };
    }

    return { current: 0, target: 1 };
}

// Initialize gamification on load
gamificationData = getGamificationData();
checkAndResetDailyGoal();

function announceToScreenReader(message) {
    announcements.textContent = message;
    setTimeout(() => {
        announcements.textContent = '';
    }, 1000);
}

function renderTasks() {
    taskList.innerHTML = '';
    if (tasks.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty-state';
        li.innerHTML = '<h3>Your task list is empty!</h3><p>Add your first task above to get started and earn XP.</p>';
        li.setAttribute('aria-label', 'No tasks in list');
        taskList.appendChild(li);
    } else {
        tasks.forEach((task, index) => {
            const li = document.createElement('li');
            li.className = 'task-item';
            if (task.completed) li.classList.add('completed');
            
            // Add plant styling if it's a plant task
            if (task.plantInfo) {
                li.classList.add('plant-task');
                if (isPlantOverdue(task)) {
                    li.classList.add('overdue');
                } else if (isPlantNeedingWater(task)) {
                    li.classList.add('needs-water');
                }
            }
            
            li.setAttribute('role', 'listitem');

            // Checkbox for completion toggle
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'task-checkbox';
            checkbox.checked = task.completed;
            checkbox.id = `task-${index}`;
            checkbox.setAttribute('aria-label', `Mark task as ${task.completed ? 'incomplete' : 'complete'}`);
            checkbox.addEventListener('change', () => toggleTask(index));

            // Task text label
            const label = document.createElement('label');
            label.htmlFor = `task-${index}`;
            label.className = 'task-text';
            label.textContent = task.text;
            if (task.completed) label.classList.add('completed');

            // Plant info and controls
            const controls = document.createElement('div');
            controls.className = 'task-controls';

            if (task.plantInfo) {
                const plantInfo = document.createElement('div');
                plantInfo.className = 'plant-info';
                
                const nextWatering = calculateNextWateringDate(task.plantInfo.lastWatered, task.plantInfo.wateringFrequency);
                const frequencyOptions = getWateringFrequencyOptions();
                const frequencyLabel = frequencyOptions[task.plantInfo.wateringFrequency]?.label || 'Weekly';
                
                let statusText;
                let statusClass;
                
                if (isPlantOverdue(task)) {
                    const daysPast = Math.floor((new Date() - nextWatering) / (1000 * 60 * 60 * 24));
                    statusText = `Overdue by ${daysPast} day${daysPast > 1 ? 's' : ''}`;
                    statusClass = 'overdue';
                } else if (isPlantNeedingWater(task)) {
                    statusText = 'Water today';
                    statusClass = 'due-today';
                } else {
                    statusText = `Next: ${formatDate(nextWatering)}`;
                    statusClass = 'upcoming';
                }
                
                plantInfo.innerHTML = `
                    <div class="plant-frequency">🌱 ${frequencyLabel}</div>
                    <div class="plant-status ${statusClass}">${statusText}</div>
                `;
                
                const waterBtn = document.createElement('button');
                waterBtn.className = 'water-btn';
                waterBtn.innerHTML = '💧 Water';
                waterBtn.setAttribute('aria-label', `Water plant: ${task.text}`);
                waterBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    waterPlant(index);
                });
                
                controls.appendChild(plantInfo);
                controls.appendChild(waterBtn);
            }

            // Delete button
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-btn';
            deleteBtn.textContent = 'Delete';
            deleteBtn.setAttribute('aria-label', `Delete task: ${task.text}`);
            deleteBtn.setAttribute('tabindex', '0');
            deleteBtn.addEventListener('click', () => deleteTask(index));
            deleteBtn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    deleteTask(index);
                }
            });

            controls.appendChild(deleteBtn);

            li.appendChild(checkbox);
            li.appendChild(label);
            li.appendChild(controls);
            taskList.appendChild(li);
        });
    }

    // Update gamification UI after rendering tasks
    updateGamificationUI();
    showWateringReminders();
}

function showPlantConfigDialog(taskIndex) {
    const task = tasks[taskIndex];
    const frequencies = getWateringFrequencyOptions();
    
    const dialog = document.createElement('div');
    dialog.className = 'plant-config-dialog';
    dialog.innerHTML = `
        <div class="dialog-content">
            <h3>Configure Plant: ${task.text}</h3>
            <div class="config-group">
                <label for="watering-frequency">Watering Frequency:</label>
                <select id="watering-frequency">
                    ${Object.entries(frequencies).map(([key, freq]) => 
                        `<option value="${key}" ${task.plantInfo?.wateringFrequency === key ? 'selected' : ''}>${freq.label}</option>`
                    ).join('')}
                </select>
            </div>
            <div class="config-group">
                <label for="last-watered">Last Watered:</label>
                <input type="date" id="last-watered" value="${task.plantInfo?.lastWatered ? new Date(task.plantInfo.lastWatered).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}">
            </div>
            <div class="dialog-actions">
                <button onclick="savePlantConfig(${taskIndex})">Save</button>
                <button onclick="removePlantConfig(${taskIndex})">Remove Plant Info</button>
                <button onclick="closeDialog()">Cancel</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(dialog);
}

function savePlantConfig(taskIndex) {
    const frequency = document.getElementById('watering-frequency').value;
    const lastWatered = document.getElementById('last-watered').value;
    
    if (!tasks[taskIndex].plantInfo) {
        tasks[taskIndex].plantInfo = {};
    }
    
    tasks[taskIndex].plantInfo.wateringFrequency = frequency;
    tasks[taskIndex].plantInfo.lastWatered = new Date(lastWatered).toISOString();
    
    localStorage.setItem('tasks', JSON.stringify(tasks));
    closeDialog();
    renderTasks();
    announceToScreenReader('Plant configuration saved');
}

function removePlantConfig(taskIndex) {
    delete tasks[taskIndex].plantInfo;
    localStorage.setItem('tasks', JSON.stringify(tasks));
    closeDialog();
    renderTasks();
    announceToScreenReader('Plant information removed');
}

function closeDialog() {
    const dialog = document.querySelector('.plant-config-dialog');
    if (dialog) dialog.remove();
}

function addTask() {
    const task = taskInput.value.trim();
    if (task) {
        const newTask = { 
            text: task, 
            completed: false, 
            createdAt: new Date().toISOString() 
        };
        
        // Check if this looks like a plant task
        const plantKeywords = ['plant', 'flower', 'herb', 'fern', 'cactus', 'succulent', 'tree', 'garden', 'pot', 'watering', 'water'];
        if (plantKeywords.some(keyword => task.toLowerCase().includes(keyword))) {
            newTask.plantInfo = {
                wateringFrequency: 'weekly',
                lastWatered: new Date().toISOString()
            };
        }
        
        tasks.push(newTask);
        localStorage.setItem('tasks', JSON.stringify(tasks));

        // Update gamification stats
        const data = getGamificationData();
        data.stats.totalTasksCreated++;
        saveGamificationData();
        checkAchievements();

        taskInput.value = '';
        renderTasks();
        announceToScreenReader(`Task added: ${task}. Total tasks: ${tasks.length}`);
        taskInput.focus();
    } else {
        announceToScreenReader('Please enter a task');
        taskInput.focus();
    }
}

function deleteTask(index) {
    const deletedTask = tasks[index];
    tasks.splice(index, 1);
    localStorage.setItem('tasks', JSON.stringify(tasks));
    currentFocus = Math.max(0, Math.min(currentFocus, tasks.length - 1));
    if (tasks.length === 0) currentFocus = -1;
    renderTasks();
    announceToScreenReader(`Task deleted: ${deletedTask.text}. ${tasks.length} tasks remaining`);
}

function toggleTask(index) {
    const wasCompleted = tasks[index].completed;
    tasks[index].completed = !tasks[index].completed;

    if (!wasCompleted && tasks[index].completed) {
        // Task just completed - award XP and update stats
        tasks[index].completedAt = new Date().toISOString();

        const data = getGamificationData();
        data.stats.totalTasksCompleted++;

        // Calculate XP with streak multiplier
        let xpGain = 10;
        if (data.streak.current >= 3) {
            xpGain = Math.floor(xpGain * 1.5); // 1.5x multiplier for streak >= 3
        }

        // Update streak and daily goal
        updateStreak();
        data.dailyGoal.todayCount++;

        // Add XP and check for level up
        const leveledUp = addXP(xpGain);

        // Show XP gain animation
        showXPGainAnimation(xpGain, index);

        // Check achievements
        checkAchievements();

        announceToScreenReader(`Task completed! +${xpGain} XP${leveledUp ? '. Level up!' : ''}`);
    } else if (wasCompleted && !tasks[index].completed) {
        // Task unmarked as complete
        tasks[index].completedAt = null;
        announceToScreenReader('Task marked as incomplete');
    }

    localStorage.setItem('tasks', JSON.stringify(tasks));
    renderTasks();
}

// UI Rendering Functions
function updateGamificationUI() {
    const data = getGamificationData();

    // Update or create gamification header
    let header = document.querySelector('.gamification-header');
    if (!header) {
        header = document.createElement('div');
        header.className = 'gamification-header';
        const container = document.querySelector('.container');
        const h1 = container.querySelector('h1');
        h1.after(header);
    }

    // Calculate progress to next level
    const currentLevelXP = getXPForNextLevel(data.level - 1);
    const nextLevelXP = getXPForNextLevel(data.level);
    const progressXP = data.xp - currentLevelXP;
    const requiredXP = nextLevelXP - currentLevelXP;
    const progressPercent = Math.min(100, (progressXP / requiredXP) * 100);

    header.innerHTML = `
        <div class="stats-row">
            <div class="stat-item">
                <span class="stat-label">XP:</span>
                <span class="stat-value">${data.xp}</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Level:</span>
                <span class="stat-value">${data.level}</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">🔥 Streak:</span>
                <span class="stat-value">${data.streak.current} days</span>
            </div>
            <div class="stat-item">
                <span class="stat-label">Daily Goal:</span>
                <span class="stat-value">${data.dailyGoal.todayCount}/${data.dailyGoal.target}</span>
            </div>
            <button class="achievements-btn" onclick="toggleAchievementsPanel()">
                🏆 ${data.achievements.length}/${ACHIEVEMENTS.length}
            </button>
        </div>
        <div class="level-progress">
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${progressPercent}%"></div>
            </div>
            <div class="progress-label">${progressXP}/${requiredXP} XP to Level ${data.level + 1}</div>
        </div>
    `;

    // Check for streak warning
    checkStreakWarning();
}

function checkStreakWarning() {
    const data = getGamificationData();
    const today = new Date().toISOString().split('T')[0];
    const hour = new Date().getHours();

    // Only show warning after 6 PM if user has a streak but no completions today
    if (data.streak.current > 0 && data.dailyGoal.todayCount === 0 && hour >= 18) {
        if (data.streak.lastCompletionDate !== today) {
            showStreakWarning();
        }
    }
}

function showStreakWarning() {
    const data = getGamificationData();
    let warning = document.querySelector('.streak-warning');
    if (!warning) {
        warning = document.createElement('div');
        warning.className = 'streak-warning';
        warning.innerHTML = `
            <span>⚠️ Your ${data.streak.current}-day streak is at risk! Complete a task today to keep it going.</span>
            <button onclick="this.parentElement.remove()">×</button>
        `;
        document.querySelector('.container').insertBefore(warning, document.querySelector('.gamification-header'));
    }
}

function showXPGainAnimation(xp, taskIndex) {
    const taskItem = document.querySelectorAll('.task-item')[taskIndex];
    if (!taskItem) return;

    const xpLabel = document.createElement('div');
    xpLabel.className = 'xp-gain-animation';
    xpLabel.textContent = `+${xp} XP`;
    taskItem.appendChild(xpLabel);

    setTimeout(() => xpLabel.remove(), 1500);
}

function showLevelUpAnimation(newLevel) {
    const levelUpDiv = document.createElement('div');
    levelUpDiv.className = 'level-up-notification';
    levelUpDiv.innerHTML = `
        <div class="level-up-content">
            <h2>🎉 Level Up!</h2>
            <p>You've reached Level ${newLevel}!</p>
        </div>
    `;
    document.body.appendChild(levelUpDiv);

    setTimeout(() => levelUpDiv.remove(), 3000);
}

function showAchievementNotification(achievement) {
    const notification = document.createElement('div');
    notification.className = 'achievement-notification';
    notification.innerHTML = `
        <div class="achievement-content">
            <div class="achievement-icon">${achievement.icon}</div>
            <div class="achievement-info">
                <h3>Achievement Unlocked!</h3>
                <p><strong>${achievement.name}</strong></p>
                <p>${achievement.description}</p>
            </div>
        </div>
    `;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 500);
    }, 5000);
}

function toggleAchievementsPanel() {
    let panel = document.querySelector('.achievements-panel');

    if (panel) {
        panel.remove();
        return;
    }

    panel = document.createElement('div');
    panel.className = 'achievements-panel';

    const data = getGamificationData();
    const unlockedIds = data.achievements.map(a => a.id);

    let achievementsHTML = '<h2>Achievements 🏆</h2><button class="close-btn" onclick="toggleAchievementsPanel()">×</button><div class="achievements-grid">';

    ACHIEVEMENTS.forEach(achievement => {
        const isUnlocked = unlockedIds.includes(achievement.id);
        const progress = getAchievementProgress(achievement);
        const progressPercent = Math.min(100, (progress.current / progress.target) * 100);

        achievementsHTML += `
            <div class="achievement-card ${isUnlocked ? 'unlocked' : 'locked'}">
                <div class="achievement-icon">${isUnlocked ? achievement.icon : '🔒'}</div>
                <h3>${achievement.name}</h3>
                <p>${achievement.description}</p>
                ${!isUnlocked ? `
                    <div class="achievement-progress">
                        <div class="progress-bar-small">
                            <div class="progress-fill" style="width: ${progressPercent}%"></div>
                        </div>
