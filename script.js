const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const announcements = document.getElementById('announcements');

// Load tasks from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFocus = -1;

// Gamification system
function initializeGamification() {
    const defaultData = {
        xp: 0,
        level: 1,
        streak: 0,
        dailyGoal: 5,
        achievements: [],
        stats: {
            tasksCompleted: 0,
            totalXpEarned: 0,
            longestStreak: 0,
            lastTaskDate: null
        }
    };
    
    const existingData = localStorage.getItem('gamificationData');
    if (!existingData) {
        localStorage.setItem('gamificationData', JSON.stringify(defaultData));
    }
    return getGamificationData();
}

function getGamificationData() {
    return JSON.parse(localStorage.getItem('gamificationData')) || initializeGamification();
}

function updateGamificationData(updates) {
    const currentData = getGamificationData();
    const newData = { ...currentData, ...updates };
    localStorage.setItem('gamificationData', JSON.stringify(newData));
    return newData;
}

function calculateLevel(xp) {
    return Math.floor(Math.sqrt(xp / 10)) + 1;
}

function earnXP(amount = 10) {
    const gamificationData = getGamificationData();
    const newXp = gamificationData.xp + amount;
    const newLevel = calculateLevel(newXp);
    
    updateGamificationData({
        xp: newXp,
        level: newLevel,
        stats: {
            ...gamificationData.stats,
            tasksCompleted: gamificationData.stats.tasksCompleted + 1,
            totalXpEarned: gamificationData.stats.totalXpEarned + amount
        }
    });
    
    return { xp: newXp, level: newLevel, earnedXp: amount };
}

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
        li.textContent = 'No tasks yet. Add a task above.';
        li.setAttribute('aria-label', 'No tasks in list');
        taskList.appendChild(li);
    } else {
        tasks.forEach((task, index) => {
            const li = document.createElement('li');
            li.className = 'task-item';
            if (task.completed) {
                li.classList.add('completed');
            }
            li.setAttribute('role', 'listitem');
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = task.completed;
            checkbox.className = 'task-checkbox';
            checkbox.setAttribute('aria-label', `Mark task as ${task.completed ? 'incomplete' : 'complete'}: ${task.text}`);
            checkbox.addEventListener('change', () => toggleTask(index));
            
            const taskSpan = document.createElement('span');
            taskSpan.textContent = task.text;
            taskSpan.className = 'task-text';
            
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
            li.appendChild(taskSpan);
            li.appendChild(deleteBtn);
            taskList.appendChild(li);
        });
    }
}

function addTask() {
    const task = taskInput.value.trim();
    if (task) {
        tasks.push({ text: task, completed: false });
        localStorage.setItem('tasks', JSON.stringify(tasks));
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
    localStorage.setItem('tasks', JSON.stringify(tasks));
    
    if (!wasCompleted && tasks[index].completed) {
        // Task just completed - earn XP
        const xpData = earnXP();
        announceToScreenReader(`Task completed! Earned ${xpData.earnedXp} XP. Total XP: ${xpData.xp}, Level: ${xpData.level}`);
    }
    
    renderTasks();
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
taskInput.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.shiftKey) {
        // Allow natural tab flow
    }
});

// Initialize gamification system on app start
initializeGamification();

renderTasks();
