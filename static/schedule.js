// FLAPS - Flight Line Assignment & Pairing System
// vis-timeline implementation for interactive schedule management

const YEAR = 2025;
let timeline = null;
let pilots = [];
let groups = null;
let items = null;

// Initialize the schedule system
async function initializeSchedule() {
    console.log('Initializing vis-timeline schedule system...');
    
    try {
        await loadScheduleData();
        setupTimeline();
        setupControls();
        console.log('Schedule system initialized successfully');
    } catch (error) {
        console.error('Failed to initialize schedule:', error);
        showError('Failed to load schedule data. Please try refreshing the page.');
    }
}

// Load schedule data from API
async function loadScheduleData() {
    console.log('Loading schedule data from API...');
    
    const response = await fetch('/api/schedule');
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    pilots = data.pilots || [];
    
    console.log(`Loaded ${pilots.length} pilots with schedule data`);
    return pilots;
}

// Convert pilot data to vis-timeline format
function convertToTimelineData() {
    // Create groups (one per pilot)
    const groupsData = pilots.map(pilot => ({
        id: pilot.id,
        content: pilot.id
    }));
    
    // Create items (schedule blocks)
    const itemsData = pilots.flatMap(pilot => {
        if (!pilot.blocks || pilot.blocks.length === 0) {
            return [];
        }
        
        return pilot.blocks.map((block, index) => {
            // Convert day index to actual date
            const startDate = new Date(YEAR, 0, 1);
            startDate.setDate(startDate.getDate() + block.start);
            
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + block.length);
            
            return {
                id: `${pilot.id}-${index}`,
                group: pilot.id,
                start: startDate,
                end: endDate,
                className: block.role,
                content: block.role,
                title: `${pilot.id}: ${block.role} (${block.length} days)`,
                pilotId: pilot.id,
                blockIndex: index,
                role: block.role
            };
        });
    });
    
    console.log(`Converted to ${groupsData.length} groups and ${itemsData.length} items`);
    
    groups = new vis.DataSet(groupsData);
    items = new vis.DataSet(itemsData);
    
    return { groups, items };
}

// Setup the vis-timeline
function setupTimeline() {
    console.log('Setting up vis-timeline...');
    
    const { groups, items } = convertToTimelineData();
    
    const options = {
        stack: false,
        editable: {
            updateTime: true,
            updateGroup: false,
            remove: true,
            add: false
        },
        min: new Date(YEAR, 0, 1),
        max: new Date(YEAR, 11, 31),
        zoomKey: 'ctrlKey',
        margin: {
            item: 10,
            axis: 5
        },
        orientation: 'top',
        showCurrentTime: true,
        format: {
            minorLabels: {
                millisecond:'SSS',
                second:     's',
                minute:     'HH:mm',
                hour:       'HH:mm',
                weekday:    'ddd D',
                day:        'D',
                week:       'w',
                month:      'MMM',
                year:       'YYYY'
            },
            majorLabels: {
                millisecond:'HH:mm:ss',
                second:     'D MMMM HH:mm',
                minute:     'ddd D MMMM',
                hour:       'ddd D MMMM',
                weekday:    'MMMM YYYY',
                day:        'MMMM YYYY',
                week:       'MMMM YYYY',
                month:      'YYYY',
                year:       ''
            }
        }
    };
    
    const container = document.getElementById('timeline');
    timeline = new vis.Timeline(container, items, groups, options);
    
    // Setup event listeners
    setupTimelineEvents();
    
    // Set initial view to current month
    zoomTo(31);
    
    console.log('vis-timeline setup complete');
}

// Setup timeline event listeners
function setupTimelineEvents() {
    // Handle item moves (drag)
    timeline.on('itemover', function(properties) {
        // Show tooltip on hover if needed
    });
    
    // Handle item moves
    timeline.on('itemmove', function(properties) {
        console.log('Item moved:', properties);
        updateScheduleBlock(properties);
    });
    
    // Handle item resize
    timeline.on('itemresize', function(properties) {
        console.log('Item resized:', properties);
        updateScheduleBlock(properties);
    });
    
    // Handle item removal
    timeline.on('remove', function(properties) {
        console.log('Item removed:', properties);
        // Handle removal if needed
    });
}

// Update schedule block after drag/resize
async function updateScheduleBlock(properties) {
    try {
        const item = items.get(properties.id);
        if (!item) return;
        
        // Calculate new start day and length
        const startOfYear = new Date(YEAR, 0, 1);
        const newStartDay = Math.floor((item.start - startOfYear) / (1000 * 60 * 60 * 24));
        const newLength = Math.floor((item.end - item.start) / (1000 * 60 * 60 * 24));
        
        const updateData = {
            pilotId: item.pilotId,
            blockIndex: item.blockIndex,
            newStart: newStartDay,
            newLength: newLength,
            role: item.role
        };
        
        console.log('Updating schedule block:', updateData);
        
        // POST update to server
        const response = await fetch('/api/timeline/update', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updateData)
        });
        
        if (!response.ok) {
            throw new Error(`Update failed: ${response.statusText}`);
        }
        
        console.log('Schedule block updated successfully');
        
    } catch (error) {
        console.error('Failed to update schedule block:', error);
        showError('Failed to update schedule. Changes may not be saved.');
        
        // Revert the change
        await loadScheduleData();
        const { groups: newGroups, items: newItems } = convertToTimelineData();
        timeline.setGroups(newGroups);
        timeline.setItems(newItems);
    }
}

// Setup control buttons
function setupControls() {
    document.getElementById('btn-1month').addEventListener('click', () => zoomTo(31));
    document.getElementById('btn-2months').addEventListener('click', () => zoomTo(62));
    document.getElementById('btn-quarter').addEventListener('click', () => zoomTo(92));
    document.getElementById('btn-year').addEventListener('click', () => zoomTo(365));
    
    // Set initial active button
    setActiveButton('btn-1month');
}

// Zoom to specific number of days
function zoomTo(days) {
    if (!timeline) return;
    
    const window = timeline.getWindow();
    const mid = (window.start.valueOf() + window.end.valueOf()) / 2;
    const span = 1000 * 60 * 60 * 24 * days;
    
    timeline.setWindow(mid - span/2, mid + span/2);
    
    // Update active button
    const buttonMap = {
        31: 'btn-1month',
        62: 'btn-2months', 
        92: 'btn-quarter',
        365: 'btn-year'
    };
    
    setActiveButton(buttonMap[days]);
    
    console.log(`Zoomed to ${days} days view`);
}

// Set active button styling
function setActiveButton(buttonId) {
    // Remove active class from all buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Add active class to current button
    const activeBtn = document.getElementById(buttonId);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
}

// Show error message
function showError(message) {
    // Create error notification
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-notification';
    errorDiv.textContent = message;
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ef4444;
        color: white;
        padding: 1rem;
        border-radius: 8px;
        z-index: 10000;
        max-width: 300px;
    `;
    
    document.body.appendChild(errorDiv);
    
    // Remove after 5 seconds
    setTimeout(() => {
        errorDiv.remove();
    }, 5000);
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', initializeSchedule);