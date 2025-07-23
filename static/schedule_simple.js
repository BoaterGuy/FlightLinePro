// FLAPS - Simplified FullCalendar Implementation
// Using basic FullCalendar without premium scheduler features

let calendar;
let pilotsData = [];
const YEAR = new Date().getFullYear();

// Role definitions
const ROLE_COLORS = {
    'P': { bg: '#1f2937', border: '#374151', text: 'white' },
    'S': { bg: '#3b82f6', border: '#1d4ed8', text: 'white' },  
    'H': { bg: '#f97316', border: '#ea580c', text: 'white' },
    'V': { bg: '#eab308', border: '#ca8a04', text: 'black' },
    'X': { bg: '#6b7280', border: '#4b5563', text: 'white' },
    'R': { bg: '#7c3aed', border: '#5b21b6', text: 'white' },
    'T': { bg: '#059669', border: '#047857', text: 'white' },
    'I': { bg: '#10b981', border: '#047857', text: 'white' },
    '': { bg: 'transparent', border: 'transparent', text: 'transparent' }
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
        initializeCalendar();
        
    } catch (error) {
        console.error('Error loading schedule data:', error);
        showError('Failed to load schedule data: ' + error.message);
    }
}

// Initialize FullCalendar with basic month view
function initializeCalendar() {
    const calendarEl = document.getElementById('timeline');
    
    if (!calendarEl) {
        console.error('Timeline container not found!');
        return;
    }

    if (typeof FullCalendar === 'undefined') {
        console.error('FullCalendar library not loaded!');
        showError('FullCalendar library failed to load');
        return;
    }

    try {
        // Convert schedule data to events
        const events = convertScheduleToEvents();
        
        console.log('Initializing FullCalendar with', events.length, 'events');
        
        calendar = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth',
            
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,listMonth'
            },
            
            events: events,
            
            // Date range
            validRange: {
                start: new Date(YEAR, 0, 1),
                end: new Date(YEAR + 1, 0, 1)
            },
            
            // Styling
            height: 600,
            
            // Event handling  
            eventClick: function(info) {
                console.log('Event clicked:', info.event);
            },
            
            // Multiple events per day
            dayMaxEvents: false,
            moreLinkClick: 'popover'
        });
        
        calendar.render();
        console.log('FullCalendar successfully initialized');
        
    } catch (error) {
        console.error('Error initializing FullCalendar:', error);
        showError('Failed to initialize calendar: ' + error.message);
    }
}

// Convert schedule array to blocks format
function convertScheduleToBlocks(schedule) {
    const blocks = [];
    let currentBlock = null;
    
    for (let i = 0; i < schedule.length; i++) {
        const role = schedule[i];
        
        if (role && role !== '') {
            if (!currentBlock || currentBlock.role !== role) {
                // Start new block
                if (currentBlock) {
                    blocks.push(currentBlock);
                }
                currentBlock = {
                    start: i,
                    length: 1,
                    role: role
                };
            } else {
                // Extend current block
                currentBlock.length++;
            }
        } else {
            // End current block
            if (currentBlock) {
                blocks.push(currentBlock);
                currentBlock = null;
            }
        }
    }
    
    // Add final block if exists
    if (currentBlock) {
        blocks.push(currentBlock);
    }
    
    return blocks;
}

// Convert schedule to FullCalendar events
function convertScheduleToEvents() {
    const events = [];
    
    pilotsData.forEach(pilot => {
        if (!pilot || !pilot.schedule) {
            return;
        }
        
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
                title: `${pilot.name}: ${roleName}`,
                start: startDate.toISOString().split('T')[0],
                end: endDate.toISOString().split('T')[0],
                backgroundColor: roleColor.bg,
                borderColor: roleColor.border,
                textColor: roleColor.text,
                extendedProps: {
                    pilotId: pilot.id,
                    pilotName: pilot.name,
                    role: block.role,
                    duration: block.length
                }
            });
        });
    });
    
    return events;
}

// Show error notification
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