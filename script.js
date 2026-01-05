// Plant data management
let plants = JSON.parse(localStorage.getItem('plants')) || [];

// DOM elements
const plantForm = document.getElementById('addPlantForm');
const plantList = document.getElementById('plantList');
const announcements = document.getElementById('announcements');

// Screen reader announcements
function announceToScreenReader(message) {
    announcements.textContent = message;
    setTimeout(() => {
        announcements.textContent = '';
    }, 1000);
}

// Form validation
function validateForm(formData) {
    const errors = {};
    
    if (!formData.plantName || formData.plantName.trim() === '') {
        errors.plantName = 'Plant name is required';
    }
    
    if (!formData.plantSpecies || formData.plantSpecies.trim() === '') {
        errors.plantSpecies = 'Species is required';
    }
    
    return errors;
}

// Display form errors
function displayFormErrors(errors) {
    // Clear previous errors
    document.querySelectorAll('.form-error').forEach(error => error.remove());
    document.querySelectorAll('.form-group').forEach(group => group.classList.remove('has-error'));
    
    Object.keys(errors).forEach(field => {
        const formGroup = document.querySelector(`#${field}`).closest('.form-group');
        formGroup.classList.add('has-error');
        
        const errorSpan = document.createElement('span');
        errorSpan.className = 'form-error';
        errorSpan.textContent = errors[field];
        formGroup.appendChild(errorSpan);
    });
}

// Clear form errors
function clearFormErrors() {
    document.querySelectorAll('.form-error').forEach(error => error.remove());
    document.querySelectorAll('.form-group').forEach(group => group.classList.remove('has-error'));
}

// Save plants to localStorage
function savePlants() {
    localStorage.setItem('plants', JSON.stringify(plants));
}

// Add new plant
function addPlant(plantData) {
    const newPlant = {
        id: Date.now().toString(),
        name: plantData.plantName.trim(),
        species: plantData.plantSpecies.trim(),
        location: plantData.plantLocation.trim() || 'Not specified',
        createdAt: new Date().toISOString(),
        lastWatered: null,
        wateringHistory: []
    };
    
    plants.push(newPlant);
    savePlants();
    renderPlants();
    
    // Add animation class to newly added plant
    setTimeout(() => {
        const newPlantCard = document.querySelector(`[data-plant-id="${newPlant.id}"]`);
        if (newPlantCard) {
            newPlantCard.classList.add('newly-added');
        }
    }, 100);
    
    announceToScreenReader(`Plant added: ${newPlant.name}. Total plants: ${plants.length}`);
}

// Delete plant
function deletePlant(plantId) {
    const plantIndex = plants.findIndex(p => p.id === plantId);
    if (plantIndex > -1) {
        const deletedPlant = plants[plantIndex];
        plants.splice(plantIndex, 1);
        savePlants();
        renderPlants();
        announceToScreenReader(`Plant deleted: ${deletedPlant.name}. ${plants.length} plants remaining`);
    }
}

// Water plant
function waterPlant(plantId) {
    const plant = plants.find(p => p.id === plantId);
    if (plant) {
        const now = new Date().toISOString();
        plant.lastWatered = now;
        plant.wateringHistory.push(now);
        savePlants();
        renderPlants();
        
        // Add water animation
        const waterBtn = document.querySelector(`[data-plant-id="${plantId}"] .water-btn`);
        if (waterBtn) {
            waterBtn.classList.add('watered');
            setTimeout(() => waterBtn.classList.remove('watered'), 600);
        }
        
        announceToScreenReader(`${plant.name} has been watered`);
    }
}

// Get water status
function getWaterStatus(plant) {
    if (!plant.lastWatered) {
        return { status: 'never', text: 'Never watered', class: 'never-watered' };
    }
    
    const lastWatered = new Date(plant.lastWatered);
    const now = new Date();
    const daysSince = Math.floor((now - lastWatered) / (1000 * 60 * 60 * 24));
    
    if (daysSince === 0) {
        return { status: 'today', text: 'Watered today', class: 'recently-watered' };
    } else if (daysSince === 1) {
        return { status: 'yesterday', text: 'Watered yesterday', class: 'recently-watered' };
    } else if (daysSince <= 3) {
        return { status: 'recent', text: `Watered ${daysSince} days ago`, class: 'recently-watered' };
    } else if (daysSince <= 7) {
        return { status: 'moderate', text: `Watered ${daysSince} days ago`, class: 'needs-water' };
    } else {
        return { status: 'overdue', text: `Watered ${daysSince} days ago`, class: 'needs-water' };
    }
}

// Format date for display
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Render plants list
function renderPlants() {
    plantList.innerHTML = '';
    
    if (plants.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        emptyState.innerHTML = `
            <h3>🌱 No plants yet!</h3>
            <p>Start your plant collection by adding your first plant above.</p>
            <p>Track watering schedules and keep your green friends healthy!</p>
            <p class="highlight">🌿 Your plant care journey begins now!</p>
        `;
        emptyState.setAttribute('aria-label', 'No plants in collection');
        plantList.appendChild(emptyState);
        return;
    }
    
    // Sort plants by name
    const sortedPlants = [...plants].sort((a, b) => a.name.localeCompare(b.name));
    
    sortedPlants.forEach(plant => {
        const waterStatus = getWaterStatus(plant);
        
        const plantCard = document.createElement('div');
        plantCard.className = 'plant-card';
        plantCard.setAttribute('data-plant-id', plant.id);
        plantCard.setAttribute('role', 'article');
        plantCard.setAttribute('aria-labelledby', `plant-name-${plant.id}`);
        
        plantCard.innerHTML = `
            <div class="plant-header">
                <div class="plant-info">
                    <h3 id="plant-name-${plant.id}">${plant.name}</h3>
                    <div class="plant-species">${plant.species}</div>
                    ${plant.location !== 'Not specified' ? `<div class="plant-location">📍 ${plant.location}</div>` : ''}
                </div>
                <div class="plant-actions">
                    <button class="water-btn" onclick="waterPlant('${plant.id}')" aria-label="Water ${plant.name}">
                        💧 Water
                    </button>
                    <button class="delete-btn" onclick="confirmDelete('${plant.id}')" aria-label="Delete ${plant.name}">
                        🗑️ Delete
                    </button>
                </div>
            </div>
            <div class="plant-status">
                <div class="last-watered ${waterStatus.class}">
                    ${waterStatus.text}
                </div>
            </div>
        `;
        
        plantList.appendChild(plantCard);
    });
}

// Confirm delete with user
function confirmDelete(plantId) {
    const plant = plants.find(p => p.id === plantId);
    if (plant && confirm(`Are you sure you want to delete "${plant.name}"? This action cannot be undone.`)) {
        deletePlant(plantId);
    }
}

// Show success message
function showSuccessMessage(message) {
    // Remove existing success message
    const existingMessage = document.querySelector('.success-message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    const successDiv = document.createElement('div');
    successDiv.className = 'success-message';
    successDiv.textContent = message;
    
    const addPlantSection = document.querySelector('.add-plant');
    addPlantSection.appendChild(successDiv);
    
    // Remove success message after 3 seconds
    setTimeout(() => {
        if (successDiv.parentNode) {
            successDiv.remove();
        }
    }, 3000);
}

// Form submit handler
plantForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const formData = new FormData(plantForm);
    const plantData = {
        plantName: formData.get('plantName'),
        plantSpecies: formData.get('plantSpecies'),
        plantLocation: formData.get('plantLocation')
    };
    
    // Validate form
    const errors = validateForm(plantData);
    
    if (Object.keys(errors).length > 0) {
        displayFormErrors(errors);
        announceToScreenReader('Please fix the form errors');
        // Focus first error field
        const firstErrorField = document.querySelector('.form-group.has-error input');
        if (firstErrorField) {
            firstErrorField.focus();
        }
        return;
    }
    
    // Clear any existing errors
    clearFormErrors();
    
    // Add plant
    addPlant(plantData);
    
    // Reset form
    plantForm.reset();
    
    // Show success message
    showSuccessMessage(`${plantData.plantName} has been added to your collection!`);
    
    // Focus back to first input
    document.getElementById('plantName').focus();
});

// Real-time form validation
document.getElementById('plantName').addEventListener('blur', function() {
    const value = this.value.trim();
    const formGroup = this.closest('.form-group');
    
    if (!value) {
        formGroup.classList.add('has-error');
        let errorSpan = formGroup.querySelector('.form-error');
        if (!errorSpan) {
            errorSpan = document.createElement('span');
            errorSpan.className = 'form-error';
            formGroup.appendChild(errorSpan);
        }
        errorSpan.textContent = 'Plant name is required';
    } else {
        formGroup.classList.remove('has-error');
        const errorSpan = formGroup.querySelector('.form-error');
        if (errorSpan) {
            errorSpan.remove();
        }
    }
});

document.getElementById('plantSpecies').addEventListener('blur', function() {
    const value = this.value.trim();
    const formGroup = this.closest('.form-group');
    
    if (!value) {
        formGroup.classList.add('has-error');
        let errorSpan = formGroup.querySelector('.form-error');
        if (!errorSpan) {
            errorSpan = document.createElement('span');
            errorSpan.className = 'form-error';
            formGroup.appendChild(errorSpan);
        }
        errorSpan.textContent = 'Species is required';
    } else {
        formGroup.classList.remove('has-error');
        const errorSpan = formGroup.querySelector('.form-error');
        if (errorSpan) {
            errorSpan.remove();
        }
    }
});

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    renderPlants();
    document.getElementById('plantName').focus();
});

// Make functions globally available
window.waterPlant = waterPlant;
window.confirmDelete = confirmDelete;
