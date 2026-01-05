const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');

// Load tasks from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFocus = -1;

function renderTasks() {
    taskList.innerHTML = '';
    tasks.forEach((task, index) => {
        const li = document.createElement('li');
        li.className = 'task-item';
        li.tabIndex = 0;
        li.dataset.index = index;
        li.innerHTML = `
            <span class="task-text ${task.completed ? 'completed' : ''}">${task.text}</span>
            <button class="delete-btn" onclick="deleteTask(${index})">Delete</button>
        `;
        
        // Add keyboard event listeners to each task item
        li.addEventListener('keydown', handleTaskKeydown);
        li.addEventListener('focus', () => currentFocus = index);
        
        taskList.appendChild(li);
    });
    
    // Restore focus if needed
    if (currentFocus >= 0 && currentFocus < tasks.length) {
        const taskItems = document.querySelectorAll('.task-item');
        if (taskItems[currentFocus]) {
            taskItems[currentFocus].focus();
        }
    }
}

function handleTaskKeydown(e) {
    const taskItems = document.querySelectorAll('.task-item');
    const currentIndex = parseInt(e.target.dataset.index);
    
    switch(e.key) {
        case 'ArrowDown':
            e.preventDefault();
            if (currentIndex < taskItems.length - 1) {
                taskItems[currentIndex + 1].focus();
            }
            break;
            
        case 'ArrowUp':
            e.preventDefault();
            if (currentIndex > 0) {
                taskItems[currentIndex - 1].focus();
            }
            break;
            
        case 'Delete':
            e.preventDefault();
            deleteTask(currentIndex);
            // Focus management after deletion
            setTimeout(() => {
                const newTaskItems = document.querySelectorAll('.task-item');
                if (newTaskItems.length > 0) {
                    const focusIndex = Math.min(currentIndex, newTaskItems.length - 1);
                    newTaskItems[focusIndex].focus();
                }
            }, 0);
            break;
            
        case ' ':
            e.preventDefault();
            toggleTask(currentIndex);
            break;
    }
}

function addTask() {
    const task = taskInput.value.trim();
    if (task) {
        tasks.push({ text: task, completed: false });
        localStorage.setItem('tasks', JSON.stringify(tasks));
        taskInput.value = '';
        renderTasks();
    }
}

function deleteTask(index) {
    tasks.splice(index, 1);
    localStorage.setItem('tasks', JSON.stringify(tasks));
    currentFocus = Math.max(0, Math.min(currentFocus, tasks.length - 1));
    if (tasks.length === 0) currentFocus = -1;
    renderTasks();
}

function toggleTask(index) {
    tasks[index].completed = !tasks[index].completed;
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
taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});

// Initialize tasks with proper structure for existing data
tasks = tasks.map(task => {
    if (typeof task === 'string') {
        return { text: task, completed: false };
    }
    return task;
});

renderTasks();
