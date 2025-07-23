// FLAPS - DayPilot Lite Implementation
// Professional timeline scheduler with Apache license (business-friendly)

let scheduler;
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
        initializeDayPilotScheduler();
        updatePerformanceTables();
        
    } catch (error) {
        console.error('Error loading schedule data:', error);
        showError('Failed to load schedule data: ' + error.message);
    }
}

// Initialize DayPilot Scheduler
function initializeDayPilotScheduler() {
    const container = document.getElementById('timeline');
    
    if (!container) {
        console.error('Timeline container not found!');
        return;
    }

    if (typeof DayPilot === 'undefined') {
        console.error('DayPilot library not loaded!');
        showError('DayPilot library failed to load');
        return;
    }

    try {
        // Convert data for DayPilot
        const { events, resources } = convertToDayPilotData();
        
        console.log('Initializing DayPilot Scheduler with', events.length, 'events and', resources.length, 'resources');
        
        // Create DayPilot Scheduler instance
        scheduler = new DayPilot.Scheduler("timeline", {
            // Date range
            startDate: new DayPilot.Date(YEAR, 1, 1),
            days: 365,
            
            // Scale
            scale: "Day",
            timeHeaders: [
                { groupBy: "Month", format: "MMM yyyy" },
                { groupBy: "Day", format: "d" }
            ],
            
            // Resources
            resources: resources,
            events: events,
            
            // Appearance
            cellWidth: 30,
            eventHeight: 25,
            rowHeaderWidth: 150,
            
            // Interactivity
            eventMoveHandling: "Update",
            eventResizeHandling: "Update",
            eventClickHandling: "Enabled",
            eventRightClickHandling: "ContextMenu",
            
            // Event handlers
            onEventMoved: function(args) {
                console.log("Event moved:", args.e.text());
                updateScheduleFromEvent(args.e);
            },
            
            onEventResized: function(args) {
                console.log("Event resized:", args.e.text());
                updateScheduleFromEvent(args.e);
            },
            
            onEventClicked: function(args) {
                console.log("Event clicked:", args.e.text());
                showEventDetails(args.e);
            },
            
            onBeforeEventRender: function(args) {
                // Style events based on role
                const role = args.data.tags && args.data.tags.role;
                if (role && ROLE_COLORS[role]) {
                    args.data.backColor = ROLE_COLORS[role];
                    args.data.fontColor = getTextColor(ROLE_COLORS[role]);
                    args.data.borderColor = ROLE_COLORS[role];
                }
            },
            
            // Context menu
            contextMenu: new DayPilot.Menu({
                items: [
                    { text: "Change to PIC", onclick: function(args) { changeEventRole(args.source, 'P'); } },
                    { text: "Change to SIC", onclick: function(args) { changeEventRole(args.source, 'S'); } },
                    { text: "Change to Cabin Server", onclick: function(args) { changeEventRole(args.source, 'H'); } },
                    { text: "Change to Vacation", onclick: function(args) { changeEventRole(args.source, 'V'); } },
                    { text: "Change to Off Duty", onclick: function(args) { changeEventRole(args.source, 'X'); } },
                    { text: "-" },
                    { text: "Delete", onclick: function(args) { deleteEvent(args.source); } }
                ]
            })
        });
        
        scheduler.init();
        console.log('DayPilot Scheduler successfully initialized');
        
    } catch (error) {
        console.error('Error initializing DayPilot Scheduler:', error);
        showError('Failed to initialize scheduler: ' + error.message);
    }
}

// Convert schedule data to DayPilot format
function convertToDayPilotData() {
    const events = [];
    const resources = [];
    
    // Create resources for each pilot
    pilotsData.forEach(pilot => {
        resources.push({
            id: pilot.id,
            name: pilot.name,
            tags: {
                role: pilot.crew_role || 'pilot'
            }
        });
        
        // Convert schedule to events
        const blocks = convertScheduleToBlocks(pilot.schedule);
        
        blocks.forEach((block, index) => {
            const startDate = new DayPilot.Date(YEAR, 1, 1).addDays(block.start);
            const endDate = startDate.addDays(block.length);
            
            const roleName = ROLE_NAMES[block.role] || block.role;
            
            events.push({
                id: `${pilot.id}-${index}`,
                resource: pilot.id,
                start: startDate,
                end: endDate,
                text: roleName,
                tags: {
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
    const darkColors = ['#1f2937', '#7c3aed', '#059669', '#10b981'];
    return darkColors.includes(backgroundColor) ? 'white' : 'black';
}

// Event handlers
function updateScheduleFromEvent(event) {
    console.log('Updating schedule data for event:', event.id());
    // TODO: Implement data persistence to database
}

function showEventDetails(event) {
    const role = event.tag("role");
    const pilotName = event.tag("pilotName");
    const duration = event.tag("duration");
    
    alert(`${pilotName}: ${ROLE_NAMES[role] || role}\nDuration: ${duration} day${duration > 1 ? 's' : ''}\nFrom: ${event.start().toString("M/d/yyyy")}\nTo: ${event.end().toString("M/d/yyyy")}`);
}

function changeEventRole(event, newRole) {
    event.data.text = ROLE_NAMES[newRole] || newRole;
    event.data.tags.role = newRole;
    event.data.backColor = ROLE_COLORS[newRole];
    event.data.fontColor = getTextColor(ROLE_COLORS[newRole]);
    scheduler.events.update(event);
    
    console.log('Changed event role to:', newRole);
    updateScheduleFromEvent(event);
}

function deleteEvent(event) {
    if (confirm('Delete this schedule block?')) {
        scheduler.events.remove(event);
        console.log('Deleted event:', event.id());
        updateScheduleFromEvent(event);
    }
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