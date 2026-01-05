const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const announcements = document.getElementById('announcements');

// Load tasks from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFocus = -1;
let completedTasksToday = parseInt(localStorage.getItem('completedTasksToday')) || 0;
let lastCompletionDate = localStorage.getItem('lastCompletionDate') || new Date().toDateString();

// Reset daily counter if it's a new day
if (lastCompletionDate !== new Date().toDateString()) {
    completedTasksToday = 0;
    localStorage.setItem('completedTasksToday', '0');
    localStorage.setItem('lastCompletionDate', new Date().toDateString());
}

function announceToScreenReader(message) {
    announcements.textContent = message;
    setTimeout(() => {
        announcements.textContent = '';
    }, 1000);
}

function showXPAnimation(xpAmount, element, isStreak = false) {
    const xpElement = document.createElement('div');
    xpElement.className = `xp-animation ${isStreak ? 'streak-bonus' : ''}`;
    xpElement.textContent = `+${xpAmount} XP${isStreak ? ' (Streak!)' : ''}`;
    
    // Position the animation relative to the task item
    const rect = element.getBoundingClientRect();
    const container = document.querySelector('.container');
    const containerRect = container.getBoundingClientRect();
    
    xpElement.style.left = (rect.left - containerRect.left + rect.width / 2) + 'px';
    xpElement.style.top = (rect.top - containerRect.top) + 'px';
    
    container.appendChild(xpElement);
    
    // Remove the element after animation completes
    setTimeout(() => {
        if (xpElement.parentNode) {
            xpElement.parentNode.removeChild(xpElement);
        }
    }, 1500);
}

function calculateXP() {
    const baseXP = 10;
    const streakMultiplier = 1.5;
    
    // Check if user is on a streak (completed 3+ tasks today)
    if (completedTasksToday >= 2) { // 3rd task and beyond get bonus
        return Math.floor(baseXP * streakMultiplier);
    }
    
    return baseXP;
}

function renderTasks() {
    taskList.innerHTML = '';
    if (tasks.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty-state';
        li.innerHTML = `
            <h3>🎯 Ready to get productive?</h3>
            <p>No tasks yet. Add your first task above and start earning XP!</p>
            <p>Complete 3+ tasks for streak bonuses! 🔥</p>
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
            li.addEventListener('click', () => {
                if (!task.completed) {
                    toggleTask(index, li);
                }
            });
            
            li.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!task.completed) {
                        toggleTask(index, li);
                    }
                }
            });
            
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

function toggleTask(index, element) {
    if (tasks[index].completed) return; // Don't allow uncompleting tasks
    
    tasks[index].completed = true;
    completedTasksToday++;
    
    // Update storage
    localStorage.setItem('tasks', JSON.stringify(tasks));
    localStorage.setItem('completedTasksToday', completedTasksToday.toString());
    localStorage.setItem('lastCompletionDate', new Date().toDateString());
    
    // Calculate XP and show animation
    const xpGained = calculateXP();
    const isStreak = completedTasksToday >= 3;
    
    showXPAnimation(xpGained, element, isStreak);
    
    renderTasks();
    
    const streakMessage = isStreak ? ' Streak bonus active!' : '';
    announceToScreenReader(`Task completed: ${tasks[index].text}. Gained ${xpGained} XP!${streakMessage}`);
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

renderTasks();
