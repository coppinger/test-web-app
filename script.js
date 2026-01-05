// Global variables
const plantInput = document.getElementById('plantInput');
const addBtn = document.getElementById('addBtn');
const plantList = document.getElementById('plantList');
const announcements = document.getElementById('announcements');
const modal = document.getElementById('plantModal');

// Load plants from localStorage
let plants = JSON.parse(localStorage.getItem('plants')) || [];
let currentPlant = null;

// Plant data structure
function createPlant(name) {
    return {
        id: Date.now(),
        name: name,
        species: '',
        location: '',
        createdAt: new Date().toISOString(),
        wateringFrequency: 7, // days
        fertilizingFrequency: 30, // days
        lastWatered: null,
        lastFertilized: null,
        careHistory: [],
        photos: []
    };
}

// Utility functions
function announceToScreenReader(message) {
    announcements.textContent = message;
    setTimeout(() => {
        announcements.textContent = '';
    }, 1000);
}

function formatDate(dateString) {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString();
}

function getNextCareDate(lastCare, frequency) {
    if (!lastCare) return 'Overdue';
    const lastDate = new Date(lastCare);
    const nextDate = new Date(lastDate);
    nextDate.setDate(lastDate.getDate() + frequency);
    return nextDate;
}

function getDaysDifference(date1, date2) {
    const oneDay = 24 * 60 * 60 * 1000;
    return Math.round((date2 - date1) / oneDay);
}

function getCareStatus(lastCare, frequency) {
    if (!lastCare) return 'overdue';
    
    const nextCare = getNextCareDate(lastCare, frequency);
    const today = new Date();
    const daysDiff = getDaysDifference(today, nextCare);
    
    if (daysDiff < 0) return 'overdue';
    if (daysDiff <= 2) return 'due-soon';
    return 'ok';
}

// Plant management functions
function savePlants() {
    localStorage.setItem('plants', JSON.stringify(plants));
}

function addPlant() {
    const name = plantInput.value.trim();
    if (name) {
        const newPlant = createPlant(name);
        plants.push(newPlant);
        savePlants();
        plantInput.value = '';
        renderPlants();
        announceToScreenReader(`Plant added: ${name}. Total plants: ${plants.length}`);
        plantInput.focus();
    } else {
        announceToScreenReader('Please enter a plant name');
        plantInput.focus();
    }
}

function deletePlant(plantId) {
    const plantIndex = plants.findIndex(p => p.id === plantId);
    if (plantIndex > -1) {
        const deletedPlant = plants[plantIndex];
        plants.splice(plantIndex, 1);
        savePlants();
        renderPlants();
        closeModal();
        announceToScreenReader(`Plant deleted: ${deletedPlant.name}`);
    }
}

function updatePlantCare(plantId, careType) {
    const plant = plants.find(p => p.id === plantId);
    if (!plant) return;

    const now = new Date().toISOString();
    
    if (careType === 'water') {
        plant.lastWatered = now;
    } else if (careType === 'fertilize') {
        plant.lastFertilized = now;
    }

    // Add to care history
    plant.careHistory.unshift({
        id: Date.now(),
        type: careType,
        date: now,
        note: `${careType === 'water' ? 'Watered' : 'Fertilized'} plant`
    });

    savePlants();
    
    if (currentPlant && currentPlant.id === plantId) {
        currentPlant = plant;
        updateModalContent();
    }
    
    renderPlants();
    announceToScreenReader(`${careType === 'water' ? 'Watered' : 'Fertilized'} ${plant.name}`);
}

// Rendering functions
function renderPlants() {
    plantList.innerHTML = '';
    
    if (plants.length === 0) {
        const li = document.createElement('li');
        li.className = 'empty-state';
        li.innerHTML = `
            <h3>🌱 No plants yet!</h3>
            <p>Add your first plant above to start tracking its care.</p>
            <p>Click on any plant to view details and care history.</p>
        `;
        li.setAttribute('aria-label', 'No plants in collection');
        plantList.appendChild(li);
        return;
    }

    plants.forEach(plant => {
        const li = document.createElement('li');
        li.className = 'plant-item';
        li.setAttribute('role', 'button');
        li.setAttribute('tabindex', '0');
        li.setAttribute('aria-label', `View details for ${plant.name}`);

        const waterStatus = getCareStatus(plant.lastWatered, plant.wateringFrequency);
        const fertilizeStatus = getCareStatus(plant.lastFertilized, plant.fertilizingFrequency);

        const nextWater = getNextCareDate(plant.lastWatered, plant.wateringFrequency);
        const nextFertilize = getNextCareDate(plant.lastFertilized, plant.fertilizingFrequency);

        li.innerHTML = `
            <div class="plant-info">
                <div class="plant-name">${plant.name}</div>
                <div class="plant-details">
                    ${plant.species ? plant.species : 'Species not set'} • 
                    ${plant.location ? plant.location : 'Location not set'} • 
                    Added ${formatDate(plant.createdAt)}
                </div>
            </div>
            <div class="care-status">
                <div class="care-indicator ${waterStatus}">
                    💧 ${nextWater === 'Overdue' ? 'Overdue' : formatDate(nextWater)}
                </div>
                <div class="care-indicator ${fertilizeStatus}">
                    🌱 ${nextFertilize === 'Overdue' ? 'Overdue' : formatDate(nextFertilize)}
                </div>
            </div>
        `;

        li.addEventListener('click', () => openModal(plant));
        li.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openModal(plant);
            }
        });

        plantList.appendChild(li);
    });
}

// Modal functions
function openModal(plant) {
    currentPlant = plant;
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('show');
    
    // Focus management
    const firstTab = modal.querySelector('.tab-button');
    if (firstTab) firstTab.focus();
    
    // Set active tab to overview
    switchTab('overview');
    updateModalContent();
    
    announceToScreenReader(`Opened details for ${plant.name}`);
}

function closeModal() {
    modal.setAttribute('aria-hidden', 'true');
    modal.classList.remove('show');
    currentPlant = null;
    
    // Return focus to the plant item or input
    const focusTarget = document.querySelector('.plant-item') || plantInput;
    if (focusTarget) focusTarget.focus();
    
    announceToScreenReader
