const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const announcements = document.getElementById('announcements');
const levelNumber = document.getElementById('levelNumber');
const currentXPElement = document.getElementById('currentXP');
const nextLevelXPElement = document.getElementById('nextLevelXP');
const progressFill = document.getElementById('progressFill');
const levelUpCelebration = document.getElementById('levelUpCelebration');
const newLevelElement = document.getElementById('newLevel');

// Load tasks and XP from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentXP = parseInt(localStorage.getItem('currentXP')) || 0;
let currentFocus = -1;

function calculateLevel(xp) {
    return Math.floor(Math.sqrt(xp / 10)) + 1;
}

function calculateXPForLevel(level) {
    return Math.pow(level - 1, 2) * 10;
}

function calculateXPForNextLevel(level) {
    return Math.pow(level, 2) * 10;
}

function updateLevelDisplay() {
    const level = calculateLevel(currentXP);
    const xpForCurrentLevel = calculateXPForLevel(level);
    const xpForNextLevel = calculateXPForNextLevel(level);
    const progressXP = currentXP - xpForCurrentLevel;
    const neededXP = xpForNextLevel - xpForCurrentLevel;
    const progressPercent = (progressXP / neededXP) * 100;
    
    levelNumber.textContent = level;
    currentXPElement.textContent = currentXP;
    nextLevelXPElement.textContent = xpForNextLevel;
    progressFill.style.width = progressPercent + '%';
}

function gainXP(amount) {
    const previousLevel = calculateLevel(currentXP);
    currentXP += amount;
    localStorage.setItem('currentXP', currentXP.toString());
    
    const newLevel = calculateLevel(currentXP);
    
    updateLevelDisplay();
    
    if (newLevel > previousLevel) {
        showLevelUpCelebration(newLevel);
        announceToScreenReader(`Level up! You are now level ${newLevel}! Gained ${amount} XP.`);
    } else {
        announceToScreenReader(`Gained ${amount} XP! Current XP: ${currentXP}`);
    }
}

function showLevelUpCelebration(level) {
    newLevelElement.textContent = level;
    levelUpCelebration.classList.add('show');
    
    setTimeout(() => {
        levelUpCelebration.classList.remove('show');
    }, 3000);
    
    // Click to dismiss
    levelUpCelebration.addEventListener('click', () => {
        levelUpCelebration.classList.remove('show');
    });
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
            li.setAttribute('role', 'listitem');
            
            const taskSpan = document.createElement('span');
            taskSpan.textContent = task.text || task;
            taskSpan.className = 'task-text';
            if (task.completed) {
                taskSpan.classList.add('completed');
            }
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-btn';
            deleteBtn.textContent = 'Delete';
            deleteBtn.setAttribute('aria-label', `Delete task: ${task.text || task}`);
            deleteBtn.setAttribute('tabindex', '0');
            deleteBtn.addEventListener('click', () => deleteTask(index));
            deleteBtn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    deleteTask(index);
                }
            });
            
            // Add click handler for task completion
            li.addEventListener('click', (e) => {
                if (e.target !== deleteBtn) {
                    toggleTask(index);
                }
            });
            
            li.appendChild(taskSpan);
            li.appendChild(deleteBtn);
            taskList.appendChild(li);
        });
    }
}

function addTask() {
    const taskText = taskInput.value.trim();
    if (taskText) {
        const task = { text: taskText, completed: false };
        tasks.push(task);
        localStorage.setItem('tasks', JSON.stringify(tasks));
        taskInput.value = '';
        renderTasks();
        gainXP(5); // 5 XP for adding a task
        announceToScreenReader(`Task added: ${taskText}. Total tasks: ${tasks.length}`);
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
    announceToScreenReader(`Task deleted: ${deletedTask.text || deletedTask}. ${tasks.length} tasks remaining`);
}

function toggleTask(index) {
    const task = tasks[index];
    const wasCompleted = task.completed;
    task.completed = !task.completed;
    localStorage.setItem('tasks', JSON.stringify(tasks));
    renderTasks();
    
    if (!wasCompleted && task.completed) {
        gainXP(10); // 10 XP for completing a task
        announceToScreenReader(`Task completed: ${task.text}. Well done!`);
    } else if (wasCompleted && !task.completed) {
        announceToScreenReader(`Task marked as incomplete: ${task.text}`);
    }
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

// Convert old task format to new format if needed
function migrateTasksFormat() {
    let migrated = false;
    tasks = tasks.map(task => {
        if (typeof task === 'string') {
            migrated = true;
            return { text: task, completed: false };
        }
        return task;
    });
    
    if (migrated) {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }
}

// Initialize the app
migrateTasksFormat();
renderTasks();
updateLevelDisplay();
