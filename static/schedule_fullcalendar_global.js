// FLAPS FullCalendar Timeline Implementation
// Fallback implementation for when Syncfusion fails

let fullCalendar = null;
let fullCalendarData = [];

// Initialize FullCalendar as fallback
function initializeFullCalendarTimeline() {
    console.log('Initializing FullCalendar timeline fallback...');
    
    const calendarElement = document.getElementById('fullcalendar-timeline');
    if (!calendarElement) {
        console.error('FullCalendar timeline container not found');
        return;
    }
    
    // Convert pilot data to FullCalendar events format
    const events = convertPilotsToFullCalendarEvents(fullCalendarData);
    
    fullCalendar = new FullCalendar.Calendar(calendarElement, {
        schedulerLicenseKey: 'CC-Attribution-NonCommercial-NoDerivatives',
        initialView: 'resourceTimelineMonth',
        aspectRatio: 2.5,
        height: 'auto',
        resourceAreaWidth: '380px',
        resourceAreaColumns: [
            {
                field: 'title',
                headerContent: 'Crew Member / Role Line',
                width: 380,
                minWidth: 380
            }
        ],
        resources: generateFullCalendarResources(fullCalendarData),
        events: events,
        eventDisplay: 'block',
        eventOverlap: false,
        slotMinWidth: 40,
        headerToolbar: false,
        
        // Interactive features
        editable: true,
        selectable: true,
        selectMirror: true,
        eventResizableFromStart: true,
        eventDurationEditable: true,
        eventStartEditable: true,
        
        // Event handlers
        eventClick: function(info) {
            console.log('Event clicked:', info.event);
            showEventDetails(info.event);
        },
        
        eventDrop: function(info) {
            console.log('Event dropped:', info.event);
            updateEventData(info.event);
        },
        
        eventResize: function(info) {
            console.log('Event resized:', info.event);
            updateEventData(info.event);
        },
        
        select: function(info) {
            console.log('Selection made:', info);
            createNewEvent(info);
        }
    });
    
    fullCalendar.render();
    console.log('FullCalendar timeline initialized successfully');
}

// Convert pilots data to FullCalendar events
function convertPilotsToFullCalendarEvents(pilots) {
    const events = [];
    const today = new Date();
    
    pilots.forEach(pilot => {
        if (!pilot.schedule) return;
        
        // Create resource groups for each pilot
        const roleGroups = {
            'Days Worked': ['P', 'S', 'I', 'H'],
            'Line 2': ['T', 'R'],
            'Line 3': ['X', 'V']
        };
        
        // Process schedule blocks
        let currentBlock = null;
        
        pilot.schedule.forEach((role, dayIndex) => {
            const eventDate = new Date(today);
            eventDate.setDate(today.getDate() + dayIndex);
            
            if (role && role !== '') {
                if (!currentBlock || currentBlock.role !== role || dayIndex - currentBlock.lastDay > 1) {
                    // Start new block
                    if (currentBlock) {
                        events.push(createFullCalendarEvent(pilot, currentBlock));
                    }
                    
                    currentBlock = {
                        role: role,
                        startDay: dayIndex,
                        lastDay: dayIndex,
                        resourceId: `${pilot.id}_${getGroupForRole(role, roleGroups)}`
                    };
                } else {
                    // Extend current block
                    currentBlock.lastDay = dayIndex;
                }
            } else if (currentBlock) {
                // End current block
                events.push(createFullCalendarEvent(pilot, currentBlock));
                currentBlock = null;
            }
        });
        
        // Add final block if exists
        if (currentBlock) {
            events.push(createFullCalendarEvent(pilot, currentBlock));
        }
    });
    
    return events;
}

// Generate FullCalendar resources
function generateFullCalendarResources(pilots) {
    const resources = [];
    
    pilots.forEach(pilot => {
        if (pilot.crew_role !== 'pilot') return;
        
        // Add pilot parent resource
        resources.push({
            id: pilot.id,
            title: pilot.name,
            children: [
                {
                    id: `${pilot.id}_Days Worked`,
                    title: 'Line 1: Days Worked (P, S, I, H)',
                    parentId: pilot.id
                },
                {
                    id: `${pilot.id}_Line 2`,
                    title: 'Line 2: T, R',
                    parentId: pilot.id
                },
                {
                    id: `${pilot.id}_Line 3`,
                    title: 'Line 3: X, V',
                    parentId: pilot.id
                }
            ]
        });
    });
    
    return resources;
}

// Helper functions
function getGroupForRole(role, roleGroups) {
    for (const [group, roles] of Object.entries(roleGroups)) {
        if (roles.includes(role)) {
            return group;
        }
    }
    return 'Days Worked'; // Default
}

function createFullCalendarEvent(pilot, block) {
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() + block.startDay);
    
    const endDate = new Date(today);
    endDate.setDate(today.getDate() + block.lastDay + 1);
    
    return {
        id: `${pilot.id}_${block.startDay}_${block.role}`,
        title: block.role,
        start: startDate.toISOString().split('T')[0],
        end: endDate.toISOString().split('T')[0],
        resourceId: block.resourceId,
        backgroundColor: getRoleColor(block.role).background,
        borderColor: getRoleColor(block.role).border,
        textColor: getRoleColor(block.role).text,
        extendedProps: {
            pilotId: pilot.id,
            pilotName: pilot.name,
            role: block.role,
            duration: block.lastDay - block.startDay + 1
        }
    };
}

// Role color mapping
function getRoleColor(role) {
    const colors = {
        'P': { background: '#1e3a8a', border: '#1e40af', text: '#ffffff' },
        'S': { background: '#3b82f6', border: '#2563eb', text: '#ffffff' },
        'I': { background: '#059669', border: '#047857', text: '#ffffff' },
        'H': { background: '#ea580c', border: '#dc2626', text: '#ffffff' },
        'T': { background: '#7c3aed', border: '#6d28d9', text: '#ffffff' },
        'R': { background: '#8b5cf6', border: '#7c3aed', text: '#ffffff' },
        'X': { background: '#6b7280', border: '#4b5563', text: '#ffffff' },
        'V': { background: '#eab308', border: '#ca8a04', text: '#000000' }
    };
    
    return colors[role] || { background: '#6b7280', border: '#4b5563', text: '#ffffff' };
}

// Event interaction handlers
function showEventDetails(event) {
    const props = event.extendedProps;
    alert(`${props.pilotName}\nRole: ${props.role}\nDuration: ${props.duration} days\nStart: ${event.start.toDateString()}`);
}

function updateEventData(event) {
    console.log('Updating event data:', event.extendedProps);
    // Update underlying data structure
    // This would sync with the database
}

function createNewEvent(selectionInfo) {
    const role = prompt('Enter role (P, S, I, H, T, R, X, V):');
    if (role && ['P', 'S', 'I', 'H', 'T', 'R', 'X', 'V'].includes(role.toUpperCase())) {
        const event = {
            title: role.toUpperCase(),
            start: selectionInfo.start,
            end: selectionInfo.end,
            resourceId: selectionInfo.resource.id,
            backgroundColor: getRoleColor(role.toUpperCase()).background,
            borderColor: getRoleColor(role.toUpperCase()).border,
            textColor: getRoleColor(role.toUpperCase()).text
        };
        
        fullCalendar.addEvent(event);
    }
}

// Load FullCalendar fallback
async function loadFullCalendarFallback() {
    try {
        console.log('Loading FullCalendar fallback...');
        
        // Load pilot data
        const response = await fetch('/api/timeline');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        fullCalendarData = await response.json();
        console.log('FullCalendar data loaded:', fullCalendarData.length, 'pilots');
        
        // Show FullCalendar container and hide Syncfusion
        document.getElementById('syncfusion-gantt').style.display = 'none';
        document.getElementById('fullcalendar-timeline').style.display = 'block';
        
        // Initialize FullCalendar
        initializeFullCalendarTimeline();
        
        console.log('FullCalendar fallback loaded successfully');
        
    } catch (error) {
        console.error('Error loading FullCalendar fallback:', error);
        throw error;
    }
}

// Export functions for global access
window.loadFullCalendarFallback = loadFullCalendarFallback;
window.fullCalendar = fullCalendar;