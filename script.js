const addPlantBtn = document.getElementById('addPlantBtn');
const plantsList = document.getElementById('plantsList');
const announcements = document.getElementById('announcements');
const plantModal = document.getElementById('plantModal');
const plantForm = document.getElementById('plantForm');
const modalTitle = document.getElementById('modalTitle');
const closeBtn = document.querySelector('.close-btn');
const cancelBtn = document.querySelector('.btn-cancel');

// Load plants from localStorage
let plants = JSON.parse(localStorage.getItem('plants')) || [];
let editingPlantId = null;

// Form elements
const plantNameInput = document.getElementById('plantName');
const plantSpeciesInput = document.getElementById('plantSpecies');
const plantLocationInput = document.getElementById('plantLocation');

// Error message elements
const nameError = document.getElementById('nameError');
const speciesError = document.getElementById('speciesError');
const locationError = document.getElementById('locationError');

function generateId() {
    return '_' + Math.random().toString(36).substr(2, 9);
}

function announceToScreenReader(message) {
    announcements.textContent = message;
    setTimeout(() => {
        announcements.textContent = '';
    }, 1000);
}

function savePlants() {
    localStorage.setItem('plants', JSON.stringify(plants));
}

function openModal(mode = 'add', plant = null) {
    editingPlantId = plant ? plant.id : null;
    
    if (mode === 'edit' && plant) {
        modalTitle.textContent = 'Edit Plant';
        plantNameInput.value = plant.name;
        plantSpeciesInput.value = plant.species;
        plantLocationInput.value = plant.location;
    } else {
        modalTitle.textContent = 'Add New Plant';
        plantForm.reset();
    }
    
    clearErrors();
    plantModal.classList.add('active');
    plantModal.setAttribute('aria-hidden', 'false');
    plantNameInput.focus();
    
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    plantModal.classList.remove('active');
    plantModal.setAttribute('aria-hidden', 'true');
    editingPlantId = null;
    clearErrors();
    plantForm.reset();
    
    // Restore body scroll
    document.body.style.overflow = '';
    
    // Return focus to the add button
    addPlantBtn.focus();
}

function clearErrors() {
    nameError.textContent = '';
    speciesError.textContent = '';
    locationError.textContent = '';
    
    plantNameInput.classList.remove('error');
    plantSpeciesInput.classList.remove('error');
    plantLocationInput.classList.remove('error');
}

function validateForm() {
    let isValid = true;
    clearErrors();
    
    const name = plantNameInput.value.trim();
    const species = plantSpeciesInput.value.trim();
    const location = plantLocationInput.value.trim();
    
    if (!name) {
        nameError.textContent = 'Plant name is required';
        plantNameInput.classList.add('error');
        isValid = false;
    } else if (name.length < 2) {
        nameError.textContent = 'Plant name must be at least 2 characters';
        plantNameInput.classList.add('error');
        isValid = false;
    }
    
    if (!species) {
        speciesError.textContent = 'Species is required';
        plantSpeciesInput.classList.add('error');
        isValid = false;
    } else if (species.length < 2) {
        speciesError.textContent = 'Species must be at least 2 characters';
        plantSpeciesInput.classList.add('error');
        isValid = false;
    }
    
    if (!location) {
        locationError.textContent = 'Location is required';
        plantLocationInput.classList.add('error');
        isValid = false;
    } else if (location.length < 2) {
        locationError.textContent = 'Location must be at least 2 characters';
        plantLocationInput.classList.add('error');
        isValid = false;
    }
    
    return isValid;
}

function savePlant(event) {
    event.preventDefault();
    
    if (!validateForm()) {
        announceToScreenReader('Please fix the form errors');
        return;
    }
    
    const plantData = {
        name: plantNameInput.value.trim(),
        species: plantSpeciesInput.value.trim(),
        location: plantLocationInput.value.trim(),
        createdAt: new Date().toISOString()
    };
    
    if (editingPlantId) {
        // Update existing plant
        const plantIndex = plants.findIndex(p => p.id === editingPlantId);
        if (plantIndex !== -1) {
            plants[plantIndex] = { ...plants[plantIndex], ...plantData };
            announceToScreenReader(`Plant "${plantData.name}" updated successfully`);
        }
    } else {
        // Add new plant
        plantData.id = generateId();
        plants.push(plantData);
        announceToScreenReader(`Plant "${plantData.name}" added successfully`);
    }
    
    savePlants();
    renderPlants();
    closeModal();
}

function deletePlant(plantId) {
    const plant = plants.find(p => p.id === plantId);
    if (!plant) return;
    
    if (confirm(`Are you sure you want to delete "${plant.name}"?`)) {
        plants = plants.filter(p => p.id !== plantId);
        savePlants();
        renderPlants();
        announceToScreenReader(`Plant "${plant.name}" deleted`);
    }
}

function editPlant(plantId) {
    const plant = plants.find(p => p.id === plantId);
    if (plant) {
        openModal('edit', plant);
    }
}

function renderPlants() {
    plantsList.innerHTML = '';
    
    if (plants.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        emptyState.innerHTML = `
            <h3>No plants yet!</h3>
            <p>Add your first plant to start building your collection. Track their species, location, and care details all in one place.</p>
        `;
        emptyState.setAttribute('aria-label', 'No plants in collection');
        plantsList.appendChild(emptyState);
    } else {
        plants.forEach(plant => {
            const plantCard = document.createElement('div');
            plantCard.className = 'plant-card';
            plantCard.setAttribute('role', 'listitem');
            plantCard.innerHTML = `
                <h3>${escapeHtml(plant.name)}</h3>
                <div class="plant-info">
                    <p><span class="label">Species:</span> ${escapeHtml(plant.species)}</p>
                    <p><span class="label">Location:</span> ${escapeHtml(plant.location)}</p>
                </div>
                <div class="plant-actions">
                    <button class="btn-edit" onclick="editPlant('${plant.id}')" aria-label="Edit ${escapeHtml(plant.name)}">
                        Edit
                    </button>
                    <button class="btn-delete" onclick="deletePlant('${plant.id}')" aria-label="Delete ${escapeHtml(plant.name)}">
                        Delete
                    </button>
                </div>
            `;
            plantsList.appendChild(plantCard);
        });
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Event listeners
addPlantBtn.addEventListener('click', () => openModal('add'));

closeBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);

plantForm.addEventListener('submit', savePlant);

// Close modal when clicking outside
plantModal.addEventListener('click', (e) => {
    if (e.target === plantModal) {
        closeModal();
    }
});

// Close modal with Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && plantModal.classList.contains('active')) {
        closeModal();
    }
});

// Focus management for modal
plantModal.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
        const focusableElements = plantModal.querySelectorAll(
            'input, button, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        
        if (e.shiftKey && document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
        }
    }
});

// Real-time validation feedback
plantNameInput.addEventListener('input', () => {
    if (nameError.textContent && plantNameInput.value.trim()) {
        nameError.textContent = '';
        plantNameInput.classList.remove('error');
    }
});

plantSpeciesInput.addEventListener('input', () => {
    if (speciesError.textContent && plantSpeciesInput.value.trim()) {
        speciesError.textContent = '';
        plantSpeciesInput.classList.remove('error');
    }
});

plantLocationInput.addEventListener('input', () => {
    if (locationError.textContent && plantLocationInput.value.trim()) {
        locationError.textContent = '';
        plantLocationInput.classList.remove('error');
    }
});

// Global functions for button event handlers
window.editPlant = editPlant;
window.deletePlant = deletePlant;

// Initial render
renderPlants();
