// FLAPS - Event Calendar Implementation
// Modern FullCalendar alternative with resource timeline

let calendar;
let pilotsData = [];
const YEAR = new Date().getFullYear();

// Role definitions
const ROLE_COLORS = {
    'P': '#1f2937',
    'S': '#3b82f6',  
    'H': '#f97316',
    'V': '#eab308',
    'X': '#6b7280',
    'R': '#7c3aed',
    'T': '#059669',
    'I': '#10b981',
    '': 'transparent'
};

const ROLE_NAMES = {
    'P': 'PIC (Pilot)',
    'S': 'SIC (Second)',
    'H': 'Cabin Server',
    'V': 'Vacation',
    'X': 'Off Duty',
    'R': 'Recurrent',
    'T': 'Training',
    'I': 'Instructor',
    '': ''
};

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    loadScheduleData();
});

// Load data from API
async function loadScheduleData() {
    try {
        const response = await fetch('/api/timeline');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Loaded schedule data:', data);
        
        pilotsData = data;
        initializeEventCalendar();
        updatePerformanceTables();
        
    } catch (error) {
        console.error('Error loading schedule data:', error);
        showError('Failed to load schedule data: ' + error.message);
    }
}

// Initialize Event Calendar with resource timeline
function initializeEventCalendar() {
    const container = document.getElementById('timeline');
    
    if (!container) {
        console.error('Timeline container not found!');
        return;
    }

    if (typeof EventCalendar === 'undefined') {
        console.error('Event Calendar library not loaded!');
        showError('Event Calendar library failed to load');
        return;
    }

    try {
        // Convert data for Event Calendar
        const { events, resources } = convertToEventCalendarData();
        
        console.log('Initializing Event Calendar with', events.length, 'events and', resources.length, 'resources');
        
        // Create Event Calendar instance
        calendar = new EventCalendar(container, {
            view: 'resourceTimeGridMonth',
            
            // Header toolbar
            headerToolbar: {
                start: 'prev,next today',
                center: 'title',
                end: 'resourceTimeGridDay,resourceTimeGridWeek,resourceTimeGridMonth'
            },
            
            // Data
            events: events,
            resources: resources,
            
            // Date range
            date: new Date(YEAR, 0, 15), // Start in January
            validRange: {
                start: new Date(YEAR, 0, 1),
                end: new Date(YEAR + 1, 0, 1)
            },
            
            // Timeline configuration
            slotDuration: '1d',
            slotMinWidth: 40,
            resourceAreaWidth: 200,
            
            // Interaction
            editable: true,
            eventStartEditable: true,
            eventDurationEditable: true,
            eventResourceEditable: true,
            
            // Snap to day boundaries
            snapDuration: '1d',
            
            // Event handlers
            eventDrop: handleEventDrop,
            eventResize: handleEventResize,
            eventClick: handleEventClick,
            select: handleSelect,
            
            // Appearance
            height: 600,
            dayMaxEvents: false,
            
            // Performance
            lazyFetching: false,
            eventLimit: false
        });
        
        console.log('Event Calendar successfully initialized');
        
    } catch (error) {
        console.error('Error initializing Event Calendar:', error);
        showError('Failed to initialize calendar: ' + error.message);
    }
}

// Convert schedule data to Event Calendar format
function convertToEventCalendarData() {
    const events = [];
    const resources = [];
    
    // Create resources for each pilot
    pilotsData.forEach(pilot => {
        resources.push({
            id: pilot.id,
            title: pilot.name,
            subtitle: pilot.crew_role || 'pilot'
        });
        
        // Convert schedule to events
        const blocks = convertScheduleToBlocks(pilot.schedule);
        
        blocks.forEach((block, index) => {
            const startDate = new Date(YEAR, 0, 1);
            startDate.setDate(startDate.getDate() + block.start);
            
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + block.length);
            
            const roleColor = ROLE_COLORS[block.role] || ROLE_COLORS['X'];
            const roleName = ROLE_NAMES[block.role] || block.role;
            
            events.push({
                id: `${pilot.id}-${index}`,
                resourceId: pilot.id,
                title: roleName,
                start: startDate.toISOString().split('T')[0],
                end: endDate.toISOString().split('T')[0],
                backgroundColor: roleColor,
                borderColor: roleColor,
                textColor: getTextColor(roleColor),
                extendedProps: {
                    pilotId: pilot.id,
                    pilotName: pilot.name,
                    role: block.role,
                    blockIndex: index,
                    duration: block.length
                }
            });
        });
    });
    
    return { events, resources };
}

// Convert schedule array to blocks
function convertScheduleToBlocks(schedule) {
    const blocks = [];
    let currentBlock = null;
    
    for (let i = 0; i < schedule.length; i++) {
        const role = schedule[i];
        
        if (role && role !== '') {
            if (!currentBlock || currentBlock.role !== role) {
                if (currentBlock) {
                    blocks.push(currentBlock);
                }
                currentBlock = {
                    start: i,
                    length: 1,
                    role: role
                };
            } else {
                currentBlock.length++;
            }
        } else {
            if (currentBlock) {
                blocks.push(currentBlock);
                currentBlock = null;
            }
        }
    }
    
    if (currentBlock) {
        blocks.push(currentBlock);
    }
    
    return blocks;
}

// Get appropriate text color for background
function getTextColor(backgroundColor) {
    // Simple logic for text color based on background
    const darkColors = ['#1f2937', '#7c3aed', '#059669', '#10b981'];
    return darkColors.includes(backgroundColor) ? 'white' : 'black';
}

// Event handlers
function handleEventDrop(info) {
    console.log('Event dropped:', info.event.title, 'to', info.event.start);
    updateScheduleFromEvent(info.event);
}

function handleEventResize(info) {
    console.log('Event resized:', info.event.title, 'duration:', info.event.end - info.event.start);
    updateScheduleFromEvent(info.event);
}

function handleEventClick(info) {
    console.log('Event clicked:', info.event.title);
    showEventDetails(info.event);
}

function handleSelect(info) {
    console.log('Date range selected:', info.start, 'to', info.end);
    showCreateEventDialog(info);
}

// Update schedule data from event changes
function updateScheduleFromEvent(event) {
    console.log('Updating schedule data for event:', event.id);
    // TODO: Implement data persistence
}

function showEventDetails(event) {
    console.log('Showing details for:', event.title);
    // TODO: Implement event details modal
}

function showCreateEventDialog(selectionInfo) {
    console.log('Creating new event for selection:', selectionInfo);
    // TODO: Implement event creation dialog
}

function updatePerformanceTables() {
    console.log('Updating performance tables');
    // TODO: Update performance and PTO tables
}

function showError(message) {
    // Remove existing error
    const existing = document.querySelector('.error-notification');
    if (existing) {
        existing.remove();
    }
    
    // Create error notification
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-notification';
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.parentNode.removeChild(errorDiv);
        }
    }, 5000);
}