const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const announcements = document.getElementById('announcements');

// Gamification elements
const levelNumber = document.getElementById('levelNumber');
const currentXP = document.getElementById('currentXP');
const nextLevelXP = document.getElementById('nextLevelXP');
const xpProgress = document.getElementById('xpProgress');
const streakInfo = document.getElementById('streakInfo');
const streakCount = document.getElementById('streakCount');

// Load tasks and gamification data from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let gamificationData = JSON.parse(localStorage.getItem('gamificationData')) || {
    xp: 0,
    level: 1,
    streak: 0,
    lastTaskDate: null
};
let currentFocus = -1;

function announceToScreenReader(message) {
    announcements.textContent = message;
    setTimeout(() => {
        announcements.textContent = '';
    }, 1000);
}

function calculateLevelRequirements(level) {
    return level * 100;
}

function updateGamificationDisplay() {
    const currentLevelXP = calculateLevelRequirements(gamificationData.level);
    const progress = (gamificationData.xp / currentLevelXP) * 100;
    
    levelNumber.textContent = gamificationData.level;
    currentXP.textContent = gamificationData.xp;
    nextLevelXP.textContent = currentLevelXP;
    xpProgress.style.width = `${Math.min(progress, 100)}%`;
    
    streakCount.textContent = gamificationData.streak;
    if (gamificationData.streak > 0) {
        streakInfo.classList.add('visible');
    } else {
        streakInfo.classList.remove('visible');
    }
}

function checkLevelUp() {
    const requiredXP = calculateLevelRequirements(gamificationData.level);
    if (gamificationData.xp >= requiredXP) {
        gamificationData.level++;
        gamificationData.xp = gamificationData.xp - requiredXP;
        announceToScreenReader(`Level up! You are now level ${gamificationData.level}!`);
        
        // Check if leveled up again (in case of multiple level ups)
        setTimeout(() => checkLevelUp(), 100);
    }
}

function updateStreak() {
    const today = new Date().toDateString();
    const lastDate = gamificationData.lastTaskDate;
    
    if (!lastDate) {
        gamificationData.streak = 1;
    } else {
        const lastTaskDate = new Date(lastDate);
        const todayDate = new Date(today);
        const diffTime = todayDate.getTime() - lastTaskDate.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) {
            // Continue streak
            gamificationData.streak++;
        } else if (diffDays === 0) {
            // Same day, maintain streak
        } else {
            // Streak broken, start new
            gamificationData.streak = 1;
        }
    }
    
    gamificationData.lastTaskDate = today;
}

function awardXP(amount) {
    gamificationData.xp += amount;
    updateStreak();
    checkLevelUp();
    localStorage.setItem('gamificationData', JSON.stringify(gamificationData));
    updateGamificationDisplay();
}

function renderTasks() {
    taskList.innerHTML = '';
    if (tasks.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty-state';
        li.innerHTML = `
            <h3>🎯 Ready to Level Up?</h3>
            <p>Complete tasks to earn XP and build your streak!</p>
            <p>Each task completed = 25 XP</p>
            <p>Add your first task above to get started!</p>
        `;
        li.setAttribute('aria-label', 'No tasks in list');
        taskList.appendChild(li);
    } else {
        tasks.forEach((task, index) => {
            const li = document.createElement('li');
            li.className = 'task-item';
            li.setAttribute('role', 'listitem');
            li.setAttribute('tabindex', '0');
            
            const taskSpan = document.createElement('span');
            taskSpan.textContent = task.text;
            taskSpan.className = `task-text ${task.completed ? 'completed' : ''}`;
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-btn';
            deleteBtn.textContent = 'Delete';
            deleteBtn.setAttribute('aria-label', `Delete task: ${task.text}`);
            deleteBtn.setAttribute('tabindex', '0');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteTask(index);
            });
            deleteBtn.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    deleteTask(index);
                }
            });
            
            // Add click handler for task completion
            li.addEventListener('click', () => toggleTask(index));
            li.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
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
        tasks.push({ text: taskText, completed: false });
        localStorage.setItem('tasks', JSON.stringify(tasks));
        taskInput.value = '';
        renderTasks();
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
    announceToScreenReader(`Task deleted: ${deletedTask.text}. ${tasks.length} tasks remaining`);
}

function toggleTask(index) {
    const task = tasks[index];
    const wasCompleted = task.completed;
    task.completed = !task.completed;
    
    if (!wasCompleted && task.completed) {
        // Task just completed - award XP
        awardXP(25);
        announceToScreenReader(`Task completed! +25 XP. Current level: ${gamificationData.level}`);
    }
    
    localStorage.setItem('tasks', JSON.stringify(tasks));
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

// Initialize the app
updateGamificationDisplay();
renderTasks();
