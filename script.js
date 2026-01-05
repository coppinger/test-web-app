const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const announcements = document.getElementById('announcements');

// Load tasks from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFocus = -1;

// Plant Management Data Layer
let plantData = JSON.parse(localStorage.getItem('plantData')) || null;

// Plant data schema version management
const PLANT_SCHEMA_VERSION = 1;

function initializePlantData() {
    return {
        version: PLANT_SCHEMA_VERSION,
        plants: [],
        nextId: 1,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString()
    };
}

function getPlantData() {
    if (!plantData) {
        plantData = initializePlantData();
        savePlantData();
    }
    
    // Handle version migrations if needed
    if (plantData.version < PLANT_SCHEMA_VERSION) {
        plantData = migratePlantData(plantData);
        savePlantData();
    }
    
    return plantData;
}

function savePlantData() {
    plantData.lastModified = new Date().toISOString();
    localStorage.setItem('plantData', JSON.stringify(plantData));
}

function migratePlantData(data) {
    // Future version migrations would go here
    data.version = PLANT_SCHEMA_VERSION;
    return data;
}

// Photo compression and validation utilities
function compressImage(file, maxWidth = 800, maxHeight = 600, quality = 0.8) {
    return new Promise((resolve) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        img.onload = () => {
            // Calculate new dimensions
            let { width, height } = img;
            if (width > height) {
                if (width > maxWidth) {
                    height = (height * maxWidth) / width;
                    width = maxWidth;
                }
            } else {
                if (height > maxHeight) {
                    width = (width * maxHeight) / height;
                    height = maxHeight;
                }
            }
            
            canvas.width = width;
            canvas.height = height;
            
            // Draw and compress
            ctx.drawImage(img, 0, 0, width, height);
            const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
            resolve(compressedDataUrl);
        };
        
        const reader = new FileReader();
        reader.onload = (e) => {
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    });
}

function validatePhoto(file) {
    const maxSize = 5 * 1024 * 1024; // 5MB limit
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    
    if (file.size > maxSize) {
        throw new Error('Photo size must be less than 5MB');
    }
    
    if (!allowedTypes.includes(file.type)) {
        throw new Error('Photo must be JPEG, PNG, or WebP format');
    }
    
    return true;
}

// Plant data validation
function validatePlantData(plantData) {
    const errors = [];
    
    // Required fields
    if (!plantData.name || typeof plantData.name !== 'string' || plantData.name.trim().length === 0) {
        errors.push('Plant name is required and must be a non-empty string');
    }
    
    if (!plantData.species || typeof plantData.species !== 'string' || plantData.species.trim().length === 0) {
        errors.push('Plant species is required and must be a non-empty string');
    }
    
    if (!plantData.location || typeof plantData.location !== 'string' || plantData.location.trim().length === 0) {
        errors.push('Plant location is required and must be a non-empty string');
    }
    
    // Optional but typed fields
    if (plantData.photos && !Array.isArray(plantData.photos)) {
        errors.push('Photos must be an array');
    }
    
    if (plantData.wateringSchedule) {
        if (typeof plantData.wateringSchedule !== 'object') {
            errors.push('Watering schedule must be an object');
        } else {
            if (plantData.wateringSchedule.frequency && (typeof plantData.wateringSchedule.frequency !== 'number' || plantData.wateringSchedule.frequency <= 0)) {
                errors.push('Watering frequency must be a positive number');
            }
            if (plantData.wateringSchedule.unit && !['days', 'weeks', 'months'].includes(plantData.wateringSchedule.unit)) {
                errors.push('Watering unit must be "days", "weeks", or "months"');
            }
        }
    }
    
    if (plantData.fertilizerSchedule) {
        if (typeof plantData.fertilizerSchedule !== 'object') {
            errors.push('Fertilizer schedule must be an object');
        } else {
            if (plantData.fertilizerSchedule.frequency && (typeof plantData.fertilizerSchedule.frequency !== 'number' || plantData.fertilizerSchedule.frequency <= 0)) {
                errors.push('Fertilizer frequency must be a positive number');
            }
            if (plantData.fertilizerSchedule.unit && !['days', 'weeks', 'months'].includes(plantData.fertilizerSchedule.unit)) {
                errors.push('Fertilizer unit must be "days", "weeks", or "months"');
            }
        }
    }
    
    if (errors.length > 0) {
        throw new Error('Validation failed: ' + errors.join(', '));
    }
    
    return true;
}

function createPlantRecord(plantInput) {
    validatePlantData(plantInput);
    
    const now = new Date().toISOString();
    const data = getPlantData();
    
    const plant = {
        id: data.nextId++,
        name: plantInput.name.trim(),
        species: plantInput.species.trim(),
        location: plantInput.location.trim(),
        description: plantInput.description ? plantInput.description.trim() : '',
        photos: plantInput.photos || [],
        wateringSchedule: plantInput.wateringSchedule || {
            frequency: 7,
            unit: 'days',
            lastWatered: null,
            nextWatering: null
        },
        fertilizerSchedule: plantInput.fertilizerSchedule || {
            frequency: 4,
            unit: 'weeks',
            lastFertilized: null,
            nextFertilizing: null
        },
        healthStatus: plantInput.healthStatus || 'healthy',
        notes: plantInput.notes || [],
        createdAt: now,
        lastModified: now,
        tags: plantInput.tags || []
    };
    
    return plant;
}

// CRUD Operations
function addPlant(plantInput) {
    try {
        const plant = createPlantRecord(plantInput);
        const data = getPlantData();
        
        data.plants.push(plant);
        savePlantData();
        
        return {
            success: true,
            plant: plant,
            message: `Plant "${plant.name}" added successfully`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
            message: 'Failed to add plant'
        };
    }
}

function updatePlant(plantId, updates) {
    try {
        const data = getPlantData();
        const plantIndex = data.plants.findIndex(p => p.id === plantId);
        
        if (plantIndex === -1) {
            throw new Error(`Plant with ID ${plantId} not found`);
        }
        
        // Create updated plant data
        const updatedPlant = { ...data.plants[plantIndex], ...updates };
        updatedPlant.lastModified = new Date().toISOString();
        
        // Validate updated data
        validatePlantData(updatedPlant);
        
        data.plants[plantIndex] = updatedPlant;
        savePlantData();
        
        return {
            success: true,
            plant: updatedPlant,
            message: `Plant "${updatedPlant.name}" updated successfully`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
            message: 'Failed to update plant'
        };
    }
}

function deletePlant(plantId) {
    try {
        const data = getPlantData();
        const plantIndex = data.plants.findIndex(p => p.id === plantId);
        
        if (plantIndex === -1) {
            throw new Error(`Plant with ID ${plantId} not found`);
        }
        
        const deletedPlant = data.plants[plantIndex];
        data.plants.splice(plantIndex, 1);
        savePlantData();
        
        return {
            success: true,
            plant: deletedPlant,
            message: `Plant "${deletedPlant.name}" deleted successfully`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
            message: 'Failed to delete plant'
        };
    }
}

function getPlants(filters = {}) {
    try {
        const data = getPlantData();
        let plants = [...data.plants];
        
        // Apply filters
        if (filters.location) {
            plants = plants.filter(p => 
                p.location.toLowerCase().includes(filters.location.toLowerCase())
            );
        }
        
        if (filters.species) {
            plants = plants.filter(p => 
                p.species.toLowerCase().includes(filters.species.toLowerCase())
            );
        }
        
        if (filters.healthStatus) {
            plants = plants.filter(p => p.healthStatus === filters.healthStatus);
        }
        
        if (filters.tags && filters.tags.length > 0) {
            plants = plants.filter(p => 
                filters.tags.some(tag => p.tags.includes(tag))
            );
        }
        
        // Apply sorting
        if (filters.sortBy) {
            plants.sort((a, b) => {
                switch (filters.sortBy) {
                    case 'name':
                        return a.name.localeCompare(b.name);
                    case 'species':
                        return a.species.localeCompare(b.species);
                    case 'location':
                        return a.location.localeCompare(b.location);
                    case 'createdAt':
                        return new Date(b.createdAt) - new Date(a.createdAt);
                    case 'lastModified':
                        return new Date(b.lastModified) - new Date(a.lastModified);
                    default:
                        return 0;
                }
            });
        }
        
        return {
            success: true,
            plants: plants,
            count: plants.length,
            message: `Retrieved ${plants.length} plants`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
            plants: [],
            count: 0,
            message: 'Failed to retrieve plants'
        };
    }
}

function getPlantById(plantId) {
    try {
        const data = getPlantData();
        const plant = data.plants.find(p => p.id === plantId);
        
        if (!plant) {
            throw new Error(`Plant with ID ${plantId} not found`);
        }
        
        return {
            success: true,
            plant: plant,
            message: `Plant "${plant.name}" retrieved successfully`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
            plant: null,
            message: 'Failed to retrieve plant'
        };
    }
}

// Photo management functions
async function addPhotoToPlant(plantId, photoFile) {
    try {
        validatePhoto(photoFile);
        
        const compressedPhoto = await compressImage(photoFile);
        const photoData = {
            id: Date.now() + Math.random().toString(36).substr(2, 9),
            dataUrl: compressedPhoto,
            fileName: photoFile.name,
            fileSize: photoFile.size,
            addedAt: new Date().toISOString(),
            description: ''
        };
        
        const plant = getPlantById(plantId);
        if (!plant.success) {
            throw new Error(plant.error);
        }
        
        const currentPhotos = plant.plant.photos || [];
        
        // Limit to 10 photos per plant
        if (currentPhotos.length >= 10) {
            throw new Error('Maximum of 10 photos allowed per plant');
        }
        
        currentPhotos.push(photoData);
        
        const updateResult = updatePlant(plantId, { photos: currentPhotos });
        
        return {
            success: updateResult.success,
            photo: photoData,
            message: updateResult.success ? 'Photo added successfully' : updateResult.message,
            error: updateResult.error
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
            message: 'Failed to add photo'
        };
    }
}

function removePhotoFromPlant(plantId, photoId) {
    try {
        const plant = getPlantById(plantId);
        if (!plant.success) {
            throw new Error(plant.error);
        }
        
        const photos = plant.plant.photos || [];
        const photoIndex = photos.findIndex(p => p.id === photoId);
        
        if (photoIndex === -1) {
            throw new Error('Photo not found');
        }
        
        const removedPhoto = photos[photoIndex];
        photos.splice(photoIndex, 1);
        
        const updateResult = updatePlant(plantId, { photos: photos });
        
        return {
            success: updateResult.success,
            photo: removedPhoto,
            message: updateResult.success ? 'Photo removed successfully' : updateResult.message,
            error: updateResult.error
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
            message: 'Failed to remove photo'
        };
    }
}

// Initialize plant data on load
getPlantData();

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
                <div class="progress-fill" style="width: ${
