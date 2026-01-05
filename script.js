const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const announcements = document.getElementById('announcements');

// Load tasks from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFocus = -1;

// Plants system
let plants = JSON.parse(localStorage.getItem('plants')) || [];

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

// Photo Compression Functions
function compressImage(file, maxWidth = 800, quality = 0.7) {
    return new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        img.onload = function() {
            // Calculate new dimensions
            let { width, height } = img;
            if (width > maxWidth) {
                height = (height * maxWidth) / width;
                width = maxWidth;
            }
            
            canvas.width = width;
            canvas.height = height;
            
            // Draw and compress
            ctx.drawImage(img, 0, 0, width, height);
            
            // Get compressed data URL
            let compressedDataURL = canvas.toDataURL('image/jpeg', quality);
            
            // If still too large, reduce quality further
            let attempts = 0;
            while (compressedDataURL.length > 200000 && quality > 0.1 && attempts < 5) {
                quality -= 0.1;
                compressedDataURL = canvas.toDataURL('image/jpeg', quality);
                attempts++;
            }
            
            resolve(compressedDataURL);
        };
        
        img.src = URL.createObjectURL(file);
    });
}

function checkStorageLimit() {
    try {
        const total = JSON.stringify(localStorage).length;
        const limit = 5 * 1024 * 1024; // 5MB typical limit
        const percentage = (total / limit) * 100;
        
        return {
            used: total,
            percentage: Math.round(percentage),
            warning: percentage > 75,
            critical: percentage > 90
        };
    } catch (e) {
        return { used: 0, percentage: 0, warning: false, critical: false };
    }
}

function showStorageWarning(storageInfo) {
    let warning = document.querySelector('.storage-warning');
    if (warning) warning.remove();
    
    if (storageInfo.warning) {
        warning = document.createElement('div');
        warning.className = `storage-warning ${storageInfo.critical ? 'critical' : ''}`;
        warning.innerHTML = `
            <span>⚠️ Storage ${storageInfo.percentage}% full. ${storageInfo.critical ? 'Delete photos to free space.' : 'Consider deleting old photos.'}</span>
            <button onclick="this.parentElement.remove()">×</button>
        `;
        document.querySelector('.container').insertBefore(warning, document.querySelector('h1'));
    }
}

// Plant Management Functions
function savePlants() {
    localStorage.setItem('plants', JSON.stringify(plants));
}

function addPlant() {
    const name = prompt('Enter plant name:');
    if (name && name.trim()) {
        const plant = {
            id: Date.now(),
            name: name.trim(),
            photos: [],
            notes: '',
            createdAt: new Date().toISOString()
        };
        plants.push(plant);
        savePlants();
        renderPlants();
    }
}

function deletePlant(plantId) {
    if (confirm('Are you sure you want to delete this plant and all its photos?')) {
        plants = plants.filter(p => p.id !== plantId);
        savePlants();
        renderPlants();
        
        // Check storage after deletion
        const storageInfo = checkStorageLimit();
        showStorageWarning(storageInfo);
    }
}

function addPhotoToPlant(plantId) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    
    input.onchange = async function(e) {
        const files = Array.from(e.target.files);
        const plant = plants.find(p => p.id === plantId);
        
        if (!plant) return;
        
        // Check if adding photos would exceed limit
        if (plant.photos.length + files.length > 10) {
            alert('Maximum 10 photos per plant allowed');
            return;
        }
        
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'photo-loading';
        loadingDiv.textContent = 'Compressing photos...';
        document.body.appendChild(loadingDiv);
        
        try {
            for (const file of files) {
                const compressed = await compressImage(file);
                plant.photos.push({
                    id: Date.now() + Math.random(),
                    data: compressed,
                    uploadedAt: new Date().toISOString(),
                    size: compressed.length
                });
            }
            
            savePlants();
            renderPlants();
            
            // Check storage after adding photos
            const storageInfo = checkStorageLimit();
            showStorageWarning(storageInfo);
            
        } catch (error) {
            alert('Error compressing photos. Please try again.');
        } finally {
            loadingDiv.remove();
        }
    };
    
    input.click();
}

function deletePhoto(plantId, photoId) {
    if (confirm('Delete this photo?')) {
        const plant = plants.find(p => p.id === plantId);
        if (plant) {
            plant.photos = plant.photos.filter(p => p.id !== photoId);
            savePlants();
            renderPlants();
            
            // Update storage info
            const storageInfo = checkStorageLimit();
            showStorageWarning(storageInfo);
        }
    }
}

function showPlantDetails(plantId) {
    const plant = plants.find(p => p.id === plantId);
    if (!plant) return;
    
    const modal = document.createElement('div');
    modal.className = 'plant-modal';
    modal.onclick = (e) => {
        if (e.target === modal) modal.remove();
    };
    
    const photosHTML = plant.photos.length > 0 ? `
        <div class="photo-carousel">
            <div class="photo-thumbnails">
                ${plant.photos.map(photo => `
                    <div class="photo-thumbnail">
                        <img src="${photo.data}" alt="Plant photo" onclick="showFullPhoto('${photo.data}')">
                        <button class="delete-photo-btn" onclick="deletePhoto(${plantId}, ${photo.id})" title="Delete photo">×</button>
                    </div>
                `).join('')}
            </div>
        </div>
    ` : '<p class="no-photos">No photos yet</p>';
    
    modal.innerHTML = `
        <div class="plant-modal-content">
            <div class="modal-header">
                <h2>${plant.name}</h2>
                <button class="close-btn" onclick="this.closest('.plant-modal').remove()">×</button>
            </div>
            <div class="modal-body">
                ${photosHTML}
                <div class="modal-actions">
                    <button onclick="addPhotoToPlant(${plantId})" class="add-photo-btn" 
                            ${plant.photos.length >= 10 ? 'disabled title="Maximum 10 photos per plant"' : ''}>
                        📷 Add Photo (${plant.photos.length}/10)
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function showFullPhoto(dataUrl) {
    const fullModal = document.createElement('div');
    fullModal.className = 'full-photo-modal';
    fullModal.onclick = () => fullModal.remove();
    
    fullModal.innerHTML = `
        <div class="full-photo-content">
            <img src="${dataUrl}" alt="Full size photo">
            <button class="close-btn" onclick="this.closest('.full-photo-modal').remove()">×</button>
        </div>
    `;
    
    document.body.appendChild(fullModal);
}

function renderPlants() {
    let plantsContainer = document.querySelector('.plants-section');
    if (!plantsContainer) {
        plantsContainer = document.createElement('div');
        plantsContainer.className = 'plants-section';
        const container = document.querySelector('.container');
        const gamificationHeader = container.querySelector('.gamification-header');
        if (gamificationHeader) {
            gamificationHeader.after(plantsContainer);
        } else {
            container.querySelector('h1').after(plantsContainer);
        }
    }
    
    const storageInfo = checkStorageLimit();
    
    plantsContainer.innerHTML = `
        <div class="plants-header">
            <h2>🌱 My Plants</h2>
            <div class="plants-controls">
                <span class="storage-indicator ${storageInfo.warning ? 'warning' : ''}">
                    Storage: ${storageInfo.percentage}%
                </span>
                <button onclick="addPlant()" class="add-plant-btn">+ Add Plant</button>
            </div>
        </div>
        <div class="plants-grid">
            ${plants.length === 0 ? `
                <div class="plants-empty">
                    <p>No plants yet. Add your first plant to get started!</p>
                </div>
            ` : plants.map(plant => `
                <div class="plant-card" onclick="showPlantDetails(${plant.id})">
                    <div class="plant-preview">
                        ${plant.photos.length > 0 ? `
                            <img src="${plant.photos[0].data}" alt="${plant.name}">
                            <div class="photo-count">${plant.photos.length} photo${plant.photos.length !== 1 ? 's' : ''}</div>
                        ` : `
                            <div class="no-photo-placeholder">📷</div>
                        `}
                    </div>
                    <div class="plant-info">
                        <h3>${plant.name}</h3>
                        <p>Added ${new Date(plant.createdAt).toLocaleDateString()}</p>
                    </div>
                    <button onclick="event.stopPropagation(); deletePlant(${plant.id})" 
                            class="delete-plant-btn" title="Delete plant">×</button>
                </div>
            `).join('')}
        </div>
    `;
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
        const progress = getAchievement
