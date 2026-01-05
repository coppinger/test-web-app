const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const announcements = document.getElementById('announcements');

// Load tasks from localStorage
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFocus = -1;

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
            li.setAttribute('tabindex', '0');
            li.setAttribute('aria-label', `Task ${index + 1} of ${tasks.length}: ${task.text || task}`);
            li.setAttribute('data-index', index);
            
            const taskSpan = document.createElement('span');
            taskSpan.textContent = task.text || task;
            taskSpan.className = 'task-text';
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-btn';
            deleteBtn.textContent = 'Delete';
            deleteBtn.setAttribute('aria-label', `Delete task: ${task.text || task}`);
            deleteBtn.setAttribute('tabindex', '-1');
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
            
            // Add task item event listeners
            li.addEventListener('keydown', handleTaskKeyDown);
            li.addEventListener('focus', () => {
                currentFocus = index;
                announceToScreenReader(`Task ${index + 1} of ${tasks.length}: ${task.text || task}`);
            });
            
            li.appendChild(taskSpan);
            li.appendChild(deleteBtn);
            taskList.appendChild(li);
        });
    }
}

function handleTaskKeyDown(e) {
    const taskItems = document.querySelectorAll('.task-item');
    const currentIndex = parseInt(e.currentTarget.getAttribute('data-index'));
    
    switch(e.key) {
        case 'ArrowDown':
            e.preventDefault();
            const nextIndex = (currentIndex + 1) % taskItems.length;
            taskItems[nextIndex].focus();
            break;
            
        case 'ArrowUp':
            e.preventDefault();
            const prevIndex = currentIndex === 0 ? taskItems.length - 1 : currentIndex - 1;
            taskItems[prevIndex].focus();
            break;
            
        case 'Delete':
        case 'Backspace':
            e.preventDefault();
            deleteTask(currentIndex);
            break;
            
        case 'Enter':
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
    
    renderTasks();
    
    // Focus management after deletion
    const taskItems = document.querySelectorAll('.task-item');
    if (taskItems.length > 0) {
        const newFocusIndex = Math.min(index, taskItems.length - 1);
        setTimeout(() => {
            taskItems[newFocusIndex].focus();
        }, 0);
    } else {
        currentFocus = -1;
        taskInput.focus();
    }
    
    announceToScreenReader(`Task deleted: ${deletedTask.text || deletedTask}. ${tasks.length} tasks remaining`);
}

function toggleTask(index) {
    tasks[index].completed = !tasks[index].completed;
    localStorage.setItem('tasks', JSON.stringify(tasks));
    
    const taskItems = document.querySelectorAll('.task-item');
    const currentItem = taskItems[index];
    const taskText = currentItem.querySelector('.task-text');
    
    if (tasks[index].completed) {
        taskText.classList.add('completed');
        announceToScreenReader(`Task completed: ${tasks[index].text}`);
    } else {
        taskText.classList.remove('completed');
        announceToScreenReader(`Task uncompleted: ${tasks[index].text}`);
    }
    
    // Update aria-label to reflect completion status
    const status = tasks[index].completed ? 'completed' : 'incomplete';
    currentItem.setAttribute('aria-label', `${status} task ${index + 1} of ${tasks.length}: ${tasks[index].text}`);
    
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// Handle global keyboard navigation
document.addEventListener('keydown', (e) => {
    if (e.target === taskInput || e.target === addBtn) return;
    
    const taskItems = document.querySelectorAll('.task-item');
    
    // If no task is focused and arrow keys are pressed, focus first task
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && taskItems.length > 0 && !document.querySelector('.task-item:focus')) {
        e.preventDefault();
        if (e.key === 'ArrowDown') {
            taskItems[0].focus();
        } else {
            taskItems[taskItems.length - 1].focus();
        }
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

taskInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
        const taskItems = document.querySelectorAll('.task-item');
        if (taskItems.length > 0) {
            e.preventDefault();
            taskItems[0].focus();
        }
    }
});

renderTasks();
