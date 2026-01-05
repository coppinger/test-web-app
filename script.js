const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const announcements = document.getElementById('announcements');
const careNotificationsContainer = document.getElementById('care-notifications');

// Load tasks from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFocus = -1;

// Plant care data
let plants = JSON.parse(localStorage.getItem('plants')) || [
    {
        id: 'fiddle-leaf',
        name: 'Fiddle Leaf Fig',
        lastWatered: '2024-01-10',
        wateringFrequency: 7,
        lastFertilized: '2024-01-01',
        fertilizingFrequency: 30,
        customReminders: [
            { type: 'misting', lastDone: '2024-01-12', frequency: 3, name: 'Misting' }
        ]
    },
    {
        id: 'snake-plant',
        name: 'Snake Plant',
        lastWatered: '2024-01-05',
        wateringFrequency: 14,
        lastFertilized: '2023-12-15',
        fertilizingFrequency: 60,
        customReminders: []
    },
    {
        id: 'pothos',
        name: 'Golden Pothos',
        lastWatered: '2024-01-11',
        wateringFrequency: 5,
        lastFertilized: '2024-01-08',
        fertilizingFrequency: 21,
        customReminders: [
            { type: 'pruning', lastDone: '2023-12-20', frequency: 45, name: 'Pruning' }
        ]
    }
];

// Dismissed notifications tracking
let dismissedNotifications = JSON.parse(localStorage.getItem('dismissedNotifications')) || [];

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

// Plant care functions
function getDaysBetween(date1, date2) {
    const oneDay = 24 * 60 * 60 * 1000;
    const firstDate = new Date(date1);
    const secondDate = new Date(date2);
    return Math.round((secondDate - firstDate) / oneDay);
}

function checkPlantCareNeeds() {
    const today = new Date().toISOString().split('T')[0];
    const careNeeds = {
        critical: [],
        urgent: [],
        normal: []
    };

    plants.forEach(plant => {
        // Check watering needs
        const daysSinceWatered = getDaysBetween(plant.lastWatered, today);
        const wateringOverdue = daysSinceWatered - plant.wateringFrequency;
        
        if (wateringOverdue >= 3) {
            careNeeds.critical.push({
                plantId: plant.id,
                plantName: plant.name,
                careType: 'watering',
                daysOverdue: wateringOverdue,
                message: `Watering overdue by ${wateringOverdue} days`
            });
        } else if (wateringOverdue >= 0) {
            careNeeds.urgent.push({
                plantId: plant.id,
                plantName: plant.name,
                careType: 'watering',
                daysOverdue: wateringOverdue,
                message: wateringOverdue === 0 ? 'Watering due today' : `Watering overdue by ${wateringOverdue} day${wateringOverdue > 1 ? 's' : ''}`
            });
        } else if (wateringOverdue >= -2) {
            careNeeds.normal.push({
                plantId: plant.id,
                plantName: plant.name,
                careType: 'watering',
                daysUntilDue: Math.abs(wateringOverdue),
                message: `Watering due in ${Math.abs(wateringOverdue)} day${Math.abs(wateringOverdue) > 1 ? 's' : ''}`
            });
        }

        // Check fertilizing needs
        const daysSinceFertilized = getDaysBetween(plant.lastFertilized, today);
        const fertilizingOverdue = daysSinceFertilized - plant.fertilizingFrequency;

        if (fertilizingOverdue >= 7) {
            careNeeds.critical.push({
                plantId: plant.id,
                plantName: plant.name,
                careType: 'fertilizing',
                daysOverdue: fertilizingOverdue,
                message: `Fertilizing overdue by ${fertilizingOverdue} days`
            });
        } else if (fertilizingOverdue >= 0) {
            careNeeds.urgent.push({
                plantId: plant.id,
                plantName: plant.name,
                careType: 'fertilizing',
                daysOverdue: fertilizingOverdue,
                message: fertilizingOverdue === 0 ? 'Fertilizing due today' : `Fertilizing overdue by ${fertilizingOverdue} day${fertilizingOverdue > 1 ? 's' : ''}`
            });
        } else if (fertilizingOverdue >= -3) {
            careNeeds.normal.push({
                plantId: plant.id,
                plantName: plant.name,
                careType: 'fertilizing',
                daysUntilDue: Math.abs(fertilizingOverdue),
                message: `Fertilizing due in ${Math.abs(fertilizingOverdue)} day${Math.abs(fertilizingOverdue) > 1 ? 's' : ''}`
            });
        }

        // Check custom reminders
        plant.customReminders.forEach(reminder => {
            const daysSinceLastDone = getDaysBetween(reminder.lastDone, today);
            const reminderOverdue = daysSinceLastDone - reminder.frequency;

            if (reminderOverdue >= 3) {
                careNeeds.critical.push({
                    plantId: plant.id,
                    plantName: plant.name,
                    careType: reminder.type,
                    daysOverdue: reminderOverdue,
                    message: `${reminder.name} overdue by ${reminderOverdue} days`
                });
            } else if (reminderOverdue >= 0) {
                careNeeds.urgent.push({
                    plantId: plant.id,
                    plantName: plant.name,
                    careType: reminder.type,
                    daysOverdue: reminderOverdue,
                    message: reminderOverdue === 0 ? `${reminder.name} due today` : `${reminder.name} overdue by ${reminderOverdue} day${reminderOverdue > 1 ? 's' : ''}`
                });
            } else if (reminderOverdue >= -2) {
                careNeeds.normal.push({
                    plantId: plant.id,
                    plantName: plant.name,
                    careType: reminder.type,
                    daysUntilDue: Math.abs(reminderOverdue),
                    message: `${reminder.name} due in ${Math.abs(reminderOverdue)} day${Math.abs(reminderOverdue) > 1 ? 's' : ''}`
                });
            }
        });
    });

    return careNeeds;
}

function generateNotificationId(plantId, careType) {
    return `${plantId}-${careType}`;
}

function isNotificationDismissed(notificationId) {
    return dismissedNotifications.includes(notificationId);
}

function dismissNotification(notificationId) {
    if (!dismissedNotifications.includes(notificationId)) {
        dismissedNotifications.push(notificationId);
        localStorage.setItem('dismissedNotifications', JSON.stringify(dismissedNotifications));
    }
}

function renderCareNotifications() {
