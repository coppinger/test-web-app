const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const announcements = document.getElementById('announcements');

// Load tasks and XP from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFocus = -1;

function getXP() {
    return parseInt(localStorage.getItem('xp')) || 0;
}

function setXP(xp) {
    localStorage.setItem('xp', xp.toString());
}

function awardXP(amount, element) {
    const currentXP = getXP();
    const newXP = currentXP + amount;
    setXP(newXP);
    
    // Create XP notification
    showXPNotification(amount, element);
}

function showXPNotification(amount, element) {
    const notification = document.createElement('div');
    notification.className = 'xp-notification';
    notification.textContent = `+${amount} XP`;
    
    // Position relative to the element
    const rect = element.getBoundingClientRect();
    notification.style.left = `${rect.right + 10}px`;
    notification.style.top = `${rect.top}px`;
    
    document.body.appendChild(notification);
    
    // Trigger animation
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // Remove after animation
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 2000);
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
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.className = 'task-checkbox';
            checkbox.checked = task.completed;
            checkbox.setAttribute('aria-label', `Mark task as ${task.completed ? 'incomplete' : 'complete'}: ${task.text}`);
            checkbox.addEventListener('change', () => toggleTask(index, checkbox));
            
            const taskSpan = document.createElement('span');
            taskSpan.textContent = task.text;
            taskSpan.className = `task-text ${task.completed ? 'completed' : ''}`;
            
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

function toggleTask(index, checkboxElement) {
    const wasCompleted = tasks[index].completed;
    tasks[index].completed = !tasks[index].completed;
    localStorage.setItem('tasks', JSON.stringify(tasks));
    
    // Award XP when task is completed (not when uncompleted)
    if (!wasCompleted && tasks[index].completed) {
        awardXP(10, checkboxElement);
        announceToScreenReader(`Task completed: ${tasks[index].text}. Earned 10 XP! Total XP: ${getXP()}`);
    } else if (wasCompleted && !tasks[index].completed) {
        announceToScreenReader(`Task marked incomplete: ${tasks[index].text}`);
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

renderTasks();
