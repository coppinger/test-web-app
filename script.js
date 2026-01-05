const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const announcements = document.getElementById('announcements');

// Load tasks from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFocus = -1;

// Plant data model and localStorage management
let plants = JSON.parse(localStorage.getItem('plants')) || [];

// Plant schema and data functions
function createPlant(plantData) {
    const plant = {
        id: generateId(),
        name: plantData.name || '',
        species: plantData.species || '',
        location: plantData.location || '',
        photos: plantData.photos || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        schedules: {
            watering: {
                frequency: plantData.wateringFrequency || 7, // days
                lastDate: plantData.lastWatered || null,
                nextDate: plantData.nextWatering || null,
                enabled: plantData.wateringEnabled || true
            },
            fertilizer: {
                frequency: plantData.fertilizerFrequency || 30, // days
                lastDate: plantData.lastFertilized || null,
                nextDate: plantData.nextFertilizer || null,
                enabled: plantData.fertilizerEnabled || true
            }
        },
        history: {
            watering: [], // Array of { date: ISO string, notes: string }
            fertilizing: [], // Array of { date: ISO string, type: string, amount: string, notes: string }
            growth: [] // Array of { date: ISO string, height: number, width: number, notes: string, photos: array }
        },
        notes: plantData.notes || '',
        health: plantData.health || 'healthy', // healthy, sick, recovering, dead
        tags: plantData.tags || [] // Array of strings for categorization
    };
    
    return plant;
}

function savePlantsToStorage() {
    localStorage.setItem('plants', JSON.stringify(plants));
}

function loadPlantsFromStorage() {
    const storedPlants = localStorage.getItem('plants');
    return storedPlants ? JSON.parse(storedPlants) : [];
}

function addPlant(plantData) {
    const plant = createPlant(plantData);
    plants.push(plant);
    savePlantsToStorage();
    return plant;
}

function updatePlant(plantId, updatedData) {
    const plantIndex = plants.findIndex(p => p.id === plantId);
    if (plantIndex === -1) return null;
    
    const plant = plants[plantIndex];
    
    // Update basic fields
    if (updatedData.name !== undefined) plant.name = updatedData.name;
    if (updatedData.species !== undefined) plant.species = updatedData.species;
    if (updatedData.location !== undefined) plant.location = updatedData.location;
    if (updatedData.notes !== undefined) plant.notes = updatedData.notes;
    if (updatedData.health !== undefined) plant.health = updatedData.health;
    if (updatedData.tags !== undefined) plant.tags = updatedData.tags;
    
    // Update photos
    if (updatedData.photos !== undefined) {
        plant.photos = updatedData.photos;
    }
    
    // Update schedules
    if (updatedData.schedules) {
        if (updatedData.schedules.watering) {
            Object.assign(plant.schedules.watering, updatedData.schedules.watering);
        }
        if (updatedData.schedules.fertilizer) {
            Object.assign(plant.schedules.fertilizer, updatedData.schedules.fertilizer);
        }
    }
    
    plant.updatedAt = new Date().toISOString();
    savePlantsToStorage();
    return plant;
}

function deletePlant(plantId) {
    const plantIndex = plants.findIndex(p => p.id === plantId);
    if (plantIndex === -1) return false;
    
    plants.splice(plantIndex, 1);
    savePlantsToStorage();
    return true;
}

function getPlantById(plantId) {
    return plants.find(p => p.id === plantId) || null;
}

function getAllPlants() {
    return [...plants];
}

// History management functions
function addWateringRecord(plantId, wateringData) {
    const plant = getPlantById(plantId);
    if (!plant) return false;
    
    const record = {
        id: generateId(),
        date: wateringData.date || new Date().toISOString(),
        notes: wateringData.notes || '',
        amount: wateringData.amount || null
    };
    
    plant.history.watering.push(record);
    
    // Update last watered date and calculate next watering
    plant.schedules.watering.lastDate = record.date;
    if (plant.schedules.watering.enabled) {
        const nextDate = new Date(record.date);
        nextDate.setDate(nextDate.getDate() + plant.schedules.watering.frequency);
        plant.schedules.watering.nextDate = nextDate.toISOString();
    }
    
    plant.updatedAt = new Date().toISOString();
    savePlantsToStorage();
    return record;
}

function addFertilizerRecord(plantId, fertilizerData) {
    const plant = getPlantById(plantId);
    if (!plant) return false;
    
    const record = {
        id: generateId(),
        date: fertilizerData.date || new Date().toISOString(),
        type: fertilizerData.type || '',
        amount: fertilizerData.amount || '',
        notes: fertilizerData.notes || ''
    };
    
    plant.history.fertilizing.push(record);
    
    // Update last fertilized date and calculate next fertilizing
    plant.schedules.fertilizer.lastDate = record.date;
    if (plant.schedules.fertilizer.enabled) {
        const nextDate = new Date(record.date);
        nextDate.setDate(nextDate.getDate() + plant.schedules.fertilizer.frequency);
        plant.schedules.fertilizer.nextDate = nextDate.toISOString();
    }
    
    plant.updatedAt = new Date().toISOString();
    savePlantsToStorage();
    return record;
}

function addGrowthMeasurement(plantId, measurementData) {
    const plant = getPlantById(plantId);
    if (!plant) return false;
    
    const record = {
        id: generateId(),
        date: measurementData.date || new Date().toISOString(),
        height: measurementData.height || null,
        width: measurementData.width || null,
        notes: measurementData.notes || '',
        photos: measurementData.photos || []
    };
    
    plant.history.growth.push(record);
    plant.updatedAt = new Date().toISOString();
    savePlantsToStorage();
    return record;
}

// Helper functions
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function getPlantsByLocation(location) {
    return plants.filter(p => p.location.toLowerCase().includes(location.toLowerCase()));
}

function getPlantsByTag(tag) {
    return plants.filter(p => p.tags.includes(tag));
}

function getPlantsNeedingWater() {
    const now = new Date();
    return plants.filter(p => {
        if (!p.schedules.watering.enabled || !p.schedules.watering.nextDate) return false;
        const nextWatering = new Date(p.schedules.watering.nextDate);
        return nextWatering <= now;
    });
}

function getPlantsNeedingFertilizer() {
    const now = new Date();
    return plants.filter(p => {
        if (!p.schedules.fertilizer.enabled || !p.schedules.fertilizer.nextDate) return false;
        const nextFertilizing = new Date(p.schedules.fertilizer.nextDate);
        return nextFertilizing <= now;
    });
}

// Initialize plants from localStorage on page load
plants = loadPlantsFromStorage();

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

            li.appendChild(checkbox);
            li.appendChild(label);
            li.appendChild(deleteBtn);
            taskList.appendChild(li);
        });
    }

    // Update gamification UI after rendering tasks
    updateGamificationUI();
}

function addTask() {
    const task = taskInput.value.trim();
    if (task) {
        tasks.push({ text: task, completed: false, createdAt: new Date().toISOString() });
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
                        <div class="progress-text">${progress.current}/${progress.target}</div>
                    </div>
                ` : `
                    <div class="unlocked-date">Unlocked ${new Date(data.achievements.find(a => a.id === achievement.id).unlockedAt).toLocaleDateString()}</div>
                `}
            </div>
        `;
    });

    achievementsHTML += '</div>';
    panel.innerHTML = achievementsHTML;
    document.body.appendChild(panel);
}

// Handle global keyboard navigation
document.addEventListener('keydown', (e) => {
    if (e.target === taskInput || e.target === addBtn) return;
    
    const taskItems = document.querySelectorAll('.task-item');
    
    if (e.key === 'Tab' && !e.shiftKey && taskItems.length > 0) {
        if (document.activeElement !== taskItems[taskItems.length - 1]) return;
        // Let natural tab behavior work
    }
    
    // If no task is focused and arrow keys are pressed, focus first task
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && taskItems.length > 0 && currentFocus === -1) {
        e.preventDefault();
        taskItems[0].focus();
    }
});

addBtn.addEventListener('click', addTask);
addBtn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        addTask();
    }
});

taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});

// Focus management
taskInput.addEventListener('keydown', (
