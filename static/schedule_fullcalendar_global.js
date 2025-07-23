// FLAPS - FullCalendar Premium Timeline Implementation (Global Version)
// Professional aviation scheduling with daily granularity and resource management
// Uses global FullCalendar objects loaded via CDN

let calendar;
let pilotsData = [];
let copiedEvent = null;
let currentViewMode = 'timeline'; // 'timeline' or 'calendar'

// Aviation role colors and names
const ROLE_COLORS = {
    'P': { bg: '#1e40af', border: '#1d4ed8', text: 'white' }, // PIC - Dark blue
    'S': { bg: '#3b82f6', border: '#1d4ed8', text: 'white' }, // SIC - Blue
    'H': { bg: '#ea580c', border: '#c2410c', text: 'white' }, // Cabin Server - Orange
    'V': { bg: '#fbbf24', border: '#f59e0b', text: 'black' }, // Vacation - Yellow
    'X': { bg: '#6b7280', border: '#4b5563', text: 'white' }, // Off Duty - Gray
    'R': { bg: '#7c3aed', border: '#6d28d9', text: 'white' }, // Recurrent - Purple
    'T': { bg: '#059669', border: '#047857', text: 'white' }, // Training - Green
    'I': { bg: '#10b981', border: '#047857', text: 'white' }  // Instructor - Light green
};

const ROLE_NAMES = {
    'P': 'PIC',
    'S': 'SIC', 
    'H': 'Cabin Server',
    'V': 'Vacation',
    'X': 'Off Duty',
    'R': 'Recurrent',
    'T': 'Training',
    'I': 'Instructor'
};

// Initialize FullCalendar Timeline
async function initializeFullCalendar() {
    try {
        console.log('Initializing FullCalendar Premium Timeline...');
        
        // Load pilot data
        await loadPilotsData();
        
        // Convert data for FullCalendar
        const { events, resources } = convertToFullCalendarData();
        
        console.log('Initializing calendar with', events.length, 'events and', resources.length, 'resources');
        
        // Calendar configuration with premium license
        const calendarEl = document.getElementById('timeline');
        calendar = new FullCalendar.Calendar(calendarEl, {
            // Premium license key - valid commercial license
            schedulerLicenseKey: '0132331602-fcs-1753288521',
            
            // All plugins are included in fullcalendar-scheduler bundle - no need to specify
            
            // Theme
            themeSystem: 'bootstrap5',
            
            // Initial view with daily granularity
            initialView: 'resourceTimelineMonth',
            
            // Header toolbar
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: 'resourceTimelineDay,resourceTimelineWeek,resourceTimelineMonth'
            },
            
            // View-specific settings for daily granularity
            views: {
                resourceTimelineDay: {
                    duration: { days: 1 },
                    slotDuration: '02:00:00',
                    slotLabelFormat: { hour: 'numeric', minute: '2-digit' }
                },
                resourceTimelineWeek: {
                    duration: { weeks: 1 },
                    slotDuration: { days: 1 },
                    slotLabelFormat: function(date) {
                        const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
                        const dayOfWeek = weekdays[date.getDay()];
                        const dayOfMonth = date.getDate();
                        return `${dayOfWeek} ${dayOfMonth}`;
                    }
                },
                resourceTimelineMonth: {
                    type: 'resourceTimeline',
                    duration: { months: 1 },
                    slotDuration: { days: 1 },
                    slotLabelFormat: [
                        { month: 'long' }, // Top header: full month name
                        { day: 'numeric' } // Bottom row: day numbers only
                    ],
                    slotLabelClassNames: function(arg) {
                        const day = arg.date.getDate();
                        return day === 1 ? 'month-start' : '';
                    },
                    dayHeaders: true,
                    slotMinWidth: 50
                },
                resourceTimeline2Months: {
                    type: 'resourceTimeline',
                    duration: { months: 2 },
                    slotDuration: { days: 1 },
                    slotLabelFormat: [
                        { month: 'short' }, // Top header: abbreviated month name
                        { day: 'numeric' } // Bottom row: day numbers
                    ],
                    slotLabelClassNames: function(arg) {
                        const day = arg.date.getDate();
                        return day === 1 ? 'month-start' : '';
                    },
                    dayHeaders: true,
                    slotMinWidth: 25
                },
                resourceTimelineQuarter: {
                    type: 'resourceTimeline',
                    duration: { months: 3 },
                    slotDuration: { days: 1 },
                    slotLabelFormat: [
                        { month: 'short' }, // Top header: abbreviated month name
                        { day: 'numeric' } // Bottom row: day numbers
                    ],
                    slotLabelClassNames: function(arg) {
                        const day = arg.date.getDate();
                        return day === 1 ? 'month-start' : '';
                    },
                    dayHeaders: true,
                    slotMinWidth: 18
                },
                resourceTimelineYear: {
                    type: 'resourceTimeline',
                    duration: { months: 12 },
                    slotDuration: { days: 1 },
                    slotLabelFormat: [
                        { month: 'short' }, // Top header: abbreviated month name
                        { day: 'numeric' } // Bottom row: day numbers
                    ],
                    slotLabelClassNames: function(arg) {
                        const day = arg.date.getDate();
                        return day === 1 ? 'month-start' : '';
                    },
                    dayHeaders: true,
                    slotMinWidth: 8
                }
            },
            
            // Resources (pilots)
            resources: resources,
            
            // Custom day header formatting with single letter weekdays
            dayHeaderFormat: function(date) {
                const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
                const dayOfWeek = weekdays[date.getDay()];
                const dayOfMonth = date.getDate();
                return `${dayOfWeek} ${dayOfMonth}`;
            },
            
            // Events (schedule assignments)
            events: events,
            
            // Interaction settings
            editable: true,
            selectable: true,
            selectMirror: true,
            dayMaxEvents: true,
            weekends: true,
            
            // Resource settings
            resourceAreaHeaderContent: 'Crew Members',
            resourceAreaWidth: '200px',
            
            // Slot settings for better daily granularity
            slotMinWidth: 50,
            
            // Event handlers
            eventDidMount: function(info) {
                // Custom styling and tooltips
                const event = info.event;
                const role = event.extendedProps.role;
                const roleColor = ROLE_COLORS[role] || ROLE_COLORS['X'];
                
                // Apply custom styling
                info.el.style.backgroundColor = roleColor.bg;
                info.el.style.borderColor = roleColor.border;
                info.el.style.color = roleColor.text;
                info.el.style.fontWeight = '500';
                info.el.style.fontSize = '11px';
                info.el.style.borderRadius = '6px';
                
                // Add tooltip
                const startDate = event.start ? event.start.toLocaleDateString() : 'N/A';
                const endDate = event.end ? event.end.toLocaleDateString() : startDate;
                info.el.title = `${event.title} - ${ROLE_NAMES[role] || role}\n${startDate} to ${endDate}`;
                
                // Context menu setup
                info.el.addEventListener('contextmenu', function(e) {
                    e.preventDefault();
                    showContextMenu(e, event);
                });
            },
            
            eventClick: function(info) {
                console.log('Event clicked:', info.event.title);
                calendar.unselect();
            },
            
            eventDrop: function(info) {
                console.log('Event moved:', info.event.title);
                handleEventUpdate(info);
                checkForOverlaps();
            },
            
            eventResize: function(info) {
                console.log('Event resized:', info.event.title);
                handleEventUpdate(info);
                checkForOverlaps();
            },
            
            select: function(info) {
                // Create new event on empty space selection
                showCreateEventMenu(info);
            },
            
            // View did mount - add month grouping after calendar renders
            viewDidMount: function(info) {
                console.log('View mounted:', info.view.type);
                setTimeout(() => {
                    addMonthGrouping(info.view.type);
                }, 500);
            },
            
            // Also trigger on events rendered
            eventsSet: function(events) {
                console.log('Events set, applying month grouping...');
                setTimeout(() => {
                    const currentView = calendar ? calendar.view.type : 'resourceTimelineMonth';
                    addMonthGrouping(currentView);
                }, 300);
            },
            
            // Custom event rendering for overlap detection
            eventContent: function(arg) {
                return {
                    html: `<div class="fc-event-main-frame">
                             <div class="fc-event-title-container">
                               <div class="fc-event-title">${arg.event.title}</div>
                             </div>
                           </div>`
                };
            },
            
            // Height and responsive settings
            height: 'auto',
            aspectRatio: 1.8,
            
            // Performance settings
            eventMaxStack: 3,
            
            // Localization
            locale: 'en',
            firstDay: 0, // Sunday
            
            // Business hours (optional - can be configured)
            businessHours: {
                daysOfWeek: [0, 1, 2, 3, 4, 5, 6], // All days for aviation
                startTime: '00:00',
                endTime: '24:00'
            }
        });
        
        calendar.render();
        console.log('FullCalendar Premium Timeline initialized successfully');
        
        // Set initial zoom to current month with daily granularity
        setTimeout(() => {
            setMonthlyView();
            // Ensure month grouping is applied after initial render
            setTimeout(() => {
                addMonthGrouping(calendar.view.type);
            }, 500);
        }, 200);
        
    } catch (error) {
        console.error('Error initializing FullCalendar:', error);
        showNotification('Error initializing calendar: ' + error.message, 'error');
    }
}

// Load pilots data from API
async function loadPilotsData() {
    try {
        const response = await fetch('/api/timeline');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        pilotsData = await response.json();
        console.log('Loaded pilots data:', pilotsData.length, 'pilots');
    } catch (error) {
        console.error('Error loading pilots data:', error);
        throw error;
    }
}

// Convert pilot data to FullCalendar format
function convertToFullCalendarData() {
    const resources = [];
    const events = [];
    const processedBlocks = new Set(); // Track processed consecutive blocks
    
    // Create resources (pilots)
    pilotsData.forEach(pilot => {
        resources.push({
            id: pilot.id.toString(),
            title: pilot.name,
            extendedProps: {
                role: pilot.role,
                pilot: pilot
            }
        });
    });
    
    // Create events from schedule data
    const today = new Date();
    const startOfYear = new Date(today.getFullYear(), 0, 1);
    
    pilotsData.forEach(pilot => {
        for (let dayIndex = 0; dayIndex < pilot.schedule.length; dayIndex++) {
            const roleCode = pilot.schedule[dayIndex];
            
            if (roleCode && roleCode !== '') {
                const blockKey = `${pilot.id}-${dayIndex}`;
                
                // Skip if we've already processed this block
                if (processedBlocks.has(blockKey)) {
                    continue;
                }
                
                const eventDate = new Date(startOfYear);
                eventDate.setDate(eventDate.getDate() + dayIndex);
                
                // Find consecutive days with same role to create blocks
                let endDate = new Date(eventDate);
                let consecutiveDays = 1;
                
                // Look ahead for consecutive days with same role
                for (let i = dayIndex + 1; i < pilot.schedule.length && pilot.schedule[i] === roleCode; i++) {
                    consecutiveDays++;
                    endDate.setDate(endDate.getDate() + 1);
                    processedBlocks.add(`${pilot.id}-${i}`); // Mark as processed
                }
                
                // Mark current day as processed
                processedBlocks.add(blockKey);
                
                const roleName = ROLE_NAMES[roleCode] || roleCode;
                const endEventDate = new Date(endDate.getTime() + 24 * 60 * 60 * 1000); // Add one day for FullCalendar end
                
                events.push({
                    id: `${pilot.id}-${dayIndex}-${roleCode}`,
                    resourceId: pilot.id.toString(),
                    title: roleName,
                    start: new Date(eventDate),
                    end: endEventDate,
                    allDay: true,
                    extendedProps: {
                        role: roleCode,
                        pilotId: pilot.id,
                        pilotName: pilot.name,
                        duration: consecutiveDays,
                        startDayIndex: dayIndex
                    },
                    className: `role-${roleCode}`
                });
            }
        }
    });
    
    return { events, resources };
}

// Event update handler
function handleEventUpdate(info) {
    const event = info.event;
    console.log('Updating event:', event.title, 'for pilot:', event.extendedProps.pilotName);
    
    // Here you would typically sync with backend
    // For now, just log the change
    showNotification(`Updated ${event.title} for ${event.extendedProps.pilotName}`, 'success');
}

// Context menu for events
function showContextMenu(event, calendarEvent) {
    // Remove existing context menu
    removeContextMenu();
    
    const menu = document.createElement('div');
    menu.id = 'context-menu';
    menu.style.cssText = `
        position: fixed;
        left: ${event.clientX}px;
        top: ${event.clientY}px;
        background: rgba(30, 30, 30, 0.95);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 8px;
        padding: 8px 0;
        z-index: 10000;
        min-width: 160px;
        backdrop-filter: blur(10px);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    `;
    
    const menuItems = [
        { text: 'Change to PIC', role: 'P', icon: 'fas fa-user-tie' },
        { text: 'Change to SIC', role: 'S', icon: 'fas fa-user' },
        { text: 'Change to Cabin Server', role: 'H', icon: 'fas fa-coffee' },
        { text: 'Change to Vacation', role: 'V', icon: 'fas fa-umbrella-beach' },
        { text: 'Change to Off Duty', role: 'X', icon: 'fas fa-home' },
        { text: 'Change to Recurrent', role: 'R', icon: 'fas fa-graduation-cap' },
        { text: 'Change to Training', role: 'T', icon: 'fas fa-chalkboard-teacher' },
        { text: 'Change to Instructor', role: 'I', icon: 'fas fa-award' },
        { text: '---' },
        { text: 'Copy', action: 'copy', icon: 'fas fa-copy' },
        { text: 'Delete', action: 'delete', icon: 'fas fa-trash' }
    ];
    
    menuItems.forEach(menuItem => {
        if (menuItem.text === '---') {
            const separator = document.createElement('div');
            separator.style.cssText = 'height: 1px; background: rgba(255, 255, 255, 0.1); margin: 4px 0;';
            menu.appendChild(separator);
        } else {
            const item = document.createElement('div');
            item.style.cssText = `
                padding: 8px 16px;
                cursor: pointer;
                color: #e2e8f0;
                font-size: 13px;
                display: flex;
                align-items: center;
                gap: 8px;
            `;
            item.innerHTML = `<i class="${menuItem.icon}"></i>${menuItem.text}`;
            
            item.addEventListener('mouseenter', () => {
                item.style.background = 'rgba(255, 255, 255, 0.1)';
            });
            item.addEventListener('mouseleave', () => {
                item.style.background = 'transparent';
            });
            
            item.addEventListener('click', () => {
                if (menuItem.role) {
                    changeEventRole(calendarEvent, menuItem.role);
                } else if (menuItem.action === 'copy') {
                    copyEvent(calendarEvent);
                } else if (menuItem.action === 'delete') {
                    deleteEvent(calendarEvent);
                }
                removeContextMenu();
            });
            
            menu.appendChild(item);
        }
    });
    
    document.body.appendChild(menu);
    
    // Position adjustment if menu goes off screen
    const rect = menu.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
        menu.style.left = (window.innerWidth - rect.width - 10) + 'px';
    }
    if (rect.bottom > window.innerHeight) {
        menu.style.top = (window.innerHeight - rect.height - 10) + 'px';
    }
    
    // Close menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', removeContextMenu, { once: true });
    }, 100);
}

// Create event menu for empty space
function showCreateEventMenu(selectionInfo) {
    const resourceId = selectionInfo.resource.id;
    const startDate = selectionInfo.start;
    
    // Simple prompt for now - could be enhanced with modal
    const role = prompt('Create assignment (P=PIC, S=SIC, H=Cabin Server, V=Vacation, X=Off, R=Recurrent, T=Training, I=Instructor):');
    
    if (role && ROLE_NAMES[role.toUpperCase()]) {
        createNewEvent(resourceId, startDate, role.toUpperCase());
    }
    
    calendar.unselect();
}

// Interactive functions
function changeEventRole(event, newRole) {
    const roleColor = ROLE_COLORS[newRole] || ROLE_COLORS['X'];
    const roleName = ROLE_NAMES[newRole] || newRole;
    
    event.setProp('title', roleName);
    event.setExtendedProp('role', newRole);
    
    // Update visual styling
    const eventEl = event.getElement();
    if (eventEl) {
        eventEl.style.backgroundColor = roleColor.bg;
        eventEl.style.borderColor = roleColor.border;
        eventEl.style.color = roleColor.text;
    }
    
    showNotification(`Changed to ${roleName}`, 'success');
    checkForOverlaps();
}

function copyEvent(event) {
    copiedEvent = {
        title: event.title,
        extendedProps: { ...event.extendedProps },
        duration: event.end - event.start
    };
    showNotification('Event copied! Select a date to paste.', 'info');
}

function deleteEvent(event) {
    if (confirm('Delete this schedule assignment?')) {
        event.remove();
        showNotification('Assignment deleted', 'info');
        checkForOverlaps();
    }
}

function createNewEvent(resourceId, startDate, role) {
    const roleColor = ROLE_COLORS[role] || ROLE_COLORS['X'];
    const roleName = ROLE_NAMES[role] || role;
    const endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000); // 1 day duration
    
    const newEvent = {
        id: `${resourceId}-${Date.now()}`,
        resourceId: resourceId,
        title: roleName,
        start: startDate,
        end: endDate,
        allDay: true,
        extendedProps: {
            role: role,
            pilotId: resourceId,
            duration: 1
        },
        className: `role-${role}`
    };
    
    calendar.addEvent(newEvent);
    showNotification(`Created ${roleName} assignment`, 'success');
    checkForOverlaps();
}

// Overlap detection
function checkForOverlaps() {
    if (!calendar) return;
    
    const events = calendar.getEvents();
    const overlaps = [];
    
    // Group events by resource
    const eventsByResource = {};
    events.forEach(event => {
        const resources = event.getResources();
        const resourceId = resources.length > 0 ? resources[0].id : null;
        if (resourceId) {
            if (!eventsByResource[resourceId]) {
                eventsByResource[resourceId] = [];
            }
            eventsByResource[resourceId].push(event);
        }
    });
    
    // Check for overlaps within each resource
    Object.keys(eventsByResource).forEach(resourceId => {
        const resourceEvents = eventsByResource[resourceId];
        for (let i = 0; i < resourceEvents.length; i++) {
            for (let j = i + 1; j < resourceEvents.length; j++) {
                const event1 = resourceEvents[i];
                const event2 = resourceEvents[j];
                
                // Check if they overlap
                if (event1.start < event2.end && event2.start < event1.end) {
                    overlaps.push({ event1, event2, resourceId });
                }
            }
        }
    });
    
    // Highlight overlapping events
    events.forEach(event => {
        const isOverlapping = overlaps.some(overlap => 
            overlap.event1.id === event.id || overlap.event2.id === event.id
        );
        
        const eventEl = event.getElement();
        if (eventEl) {
            if (isOverlapping) {
                eventEl.style.border = '3px solid #ef4444';
                eventEl.style.boxShadow = '0 0 10px rgba(239, 68, 68, 0.5)';
            } else {
                // Remove overlap styling
                const role = event.extendedProps.role;
                const roleColor = ROLE_COLORS[role] || ROLE_COLORS['X'];
                eventEl.style.border = `2px solid ${roleColor.border}`;
                eventEl.style.boxShadow = 'none';
            }
        }
    });
    
    if (overlaps.length > 0) {
        showNotification(`Found ${overlaps.length} schedule overlap${overlaps.length > 1 ? 's' : ''}!`, 'warning');
    }
}

// View control functions
function setMonthlyView() {
    if (calendar) {
        calendar.changeView('resourceTimelineMonth');
        calendar.gotoDate(new Date()); // Go to current month
    }
}

function setView(viewType) {
    if (!calendar) return;
    
    console.log(`Setting view to ${viewType}`);
    
    const today = new Date();
    let startDate = new Date(today.getFullYear(), today.getMonth(), 1); // Start of current month
    let endDate;
    let viewName = 'resourceTimelineMonth';
    
    switch (viewType) {
        case '1month':
            // Show current month only
            startDate = new Date(today.getFullYear(), today.getMonth(), 1);
            endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            viewName = 'resourceTimelineMonth';
            break;
            
        case '2months':
            // Show current month + next month
            startDate = new Date(today.getFullYear(), today.getMonth(), 1);
            endDate = new Date(today.getFullYear(), today.getMonth() + 2, 0);
            // Create custom view for 2 months
            if (!calendar.getOption('views')['resourceTimeline2Months']) {
                calendar.setOption('views', {
                    ...calendar.getOption('views'),
                    resourceTimeline2Months: {
                        type: 'resourceTimeline',
                        duration: { months: 2 },
                        slotDuration: { days: 1 },
                        slotLabelFormat: { day: 'numeric', month: 'short' }
                    }
                });
            }
            viewName = 'resourceTimeline2Months';
            break;
            
        case 'quarter':
            // Show current quarter (3 months)
            const quarterStartMonth = Math.floor(today.getMonth() / 3) * 3;
            startDate = new Date(today.getFullYear(), quarterStartMonth, 1);
            endDate = new Date(today.getFullYear(), quarterStartMonth + 3, 0);
            // Create custom view for quarter
            if (!calendar.getOption('views')['resourceTimelineQuarter']) {
                calendar.setOption('views', {
                    ...calendar.getOption('views'),
                    resourceTimelineQuarter: {
                        type: 'resourceTimeline',
                        duration: { months: 3 },
                        slotDuration: { days: 1 },
                        slotLabelFormat: { day: 'numeric', month: 'short' }
                    }
                });
            }
            viewName = 'resourceTimelineQuarter';
            break;
            
        case 'year':
            // Show full year
            startDate = new Date(today.getFullYear(), 0, 1);
            endDate = new Date(today.getFullYear(), 11, 31);
            // Create custom view for year
            if (!calendar.getOption('views')['resourceTimelineYear']) {
                calendar.setOption('views', {
                    ...calendar.getOption('views'),
                    resourceTimelineYear: {
                        type: 'resourceTimeline',
                        duration: { years: 1 },
                        slotDuration: { weeks: 1 },
                        slotLabelFormat: { month: 'short', day: 'numeric' }
                    }
                });
            }
            viewName = 'resourceTimelineYear';
            break;
            
        case 'week':
            viewName = 'resourceTimelineWeek';
            break;
            
        case 'day':
            viewName = 'resourceTimelineDay';
            break;
            
        default:
            viewName = 'resourceTimelineMonth';
    }
    
    // Change to the view
    calendar.changeView(viewName);
    
    // Set the date range for multi-month views
    if (['2months', 'quarter', 'year'].includes(viewType)) {
        calendar.gotoDate(startDate);
    } else if (viewType === '1month') {
        calendar.gotoDate(today);
    }
    
    // Update active button
    document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
    const button = document.getElementById(`view-${viewType}`);
    if (button) button.classList.add('active');
    
    console.log(`View set to ${viewType} (${viewName}), showing ${startDate.toDateString()} to ${endDate ? endDate.toDateString() : 'end of period'}`);
    
    // Adjust slot width for better visibility
    setTimeout(() => {
        adjustSlotWidth(viewType);
        // Apply month grouping after view change
        addMonthGrouping(viewName);
    }, 200);
}

// Adjust slot width based on view type for optimal visibility
function adjustSlotWidth(viewType) {
    if (!calendar) return;
    
    let slotMinWidth;
    
    switch (viewType) {
        case '1month':
            slotMinWidth = 50; // Larger slots for single month
            break;
        case '2months':
            slotMinWidth = 25; // Medium slots for 2 months
            break;
        case 'quarter':
            slotMinWidth = 18; // Smaller slots for quarter view
            break;
        case 'year':
            slotMinWidth = 8; // Very small slots for year view
            break;
        case 'week':
            slotMinWidth = 100; // Large slots for week view
            break;
        case 'day':
            slotMinWidth = 60; // Medium slots for day view (hourly)
            break;
        default:
            slotMinWidth = 50;
    }
    
    calendar.setOption('slotMinWidth', slotMinWidth);
    console.log(`Adjusted slot width to ${slotMinWidth}px for ${viewType} view`);
}

// Add month grouping visual indicators with alternating backgrounds
function addMonthGrouping(viewType) {
    if (!calendar) return;
    
    // Apply to all timeline views for better month visualization
    if (!viewType.includes('Timeline')) {
        return;
    }
    
    console.log('Adding month grouping for view:', viewType);
    
    // Remove existing month indicators
    const existingIndicators = document.querySelectorAll('.month-group-indicator, .month-header-label');
    existingIndicators.forEach(el => el.remove());
    
    // Wait for DOM to be ready
    setTimeout(() => {
        // Get all timeline slot cells (not just headers)
        const timelineSlots = document.querySelectorAll('.fc-timeline-slot[data-date]');
        if (!timelineSlots.length) return;
        
        let currentMonth = null;
        let monthGroups = [];
        let monthStartIndex = 0;
        
        // Define alternating colors - dark and light
        const alternatingColors = [
            'rgba(30, 41, 59, 0.4)',     // Dark slate
            'rgba(71, 85, 105, 0.25)',   // Lighter slate
            'rgba(30, 41, 59, 0.4)',     // Dark slate
            'rgba(71, 85, 105, 0.25)',   // Lighter slate
            'rgba(30, 41, 59, 0.4)',     // Dark slate
            'rgba(71, 85, 105, 0.25)',   // Lighter slate
            'rgba(30, 41, 59, 0.4)',     // Dark slate
            'rgba(71, 85, 105, 0.25)',   // Lighter slate
            'rgba(30, 41, 59, 0.4)',     // Dark slate
            'rgba(71, 85, 105, 0.25)',   // Lighter slate
            'rgba(30, 41, 59, 0.4)',     // Dark slate
            'rgba(71, 85, 105, 0.25)'    // Lighter slate
        ];
        
        // First pass: identify month groups
        timelineSlots.forEach((slot, index) => {
            const dateStr = slot.getAttribute('data-date');
            if (!dateStr) return;
            
            const date = new Date(dateStr);
            const month = date.getMonth();
            const year = date.getFullYear();
            
            if (currentMonth !== month || currentMonth === null) {
                // New month started
                if (currentMonth !== null) {
                    monthGroups.push({
                        month: currentMonth,
                        year: year,
                        startIndex: monthStartIndex,
                        endIndex: index - 1,
                        slots: Array.from(timelineSlots).slice(monthStartIndex, index)
                    });
                }
                currentMonth = month;
                monthStartIndex = index;
            }
        });
        
        // Handle the last month
        if (currentMonth !== null && monthStartIndex < timelineSlots.length) {
            const lastDate = new Date(timelineSlots[timelineSlots.length - 1].getAttribute('data-date'));
            monthGroups.push({
                month: currentMonth,
                year: lastDate.getFullYear(),
                startIndex: monthStartIndex,
                endIndex: timelineSlots.length - 1,
                slots: Array.from(timelineSlots).slice(monthStartIndex)
            });
        }
        
        // Second pass: apply alternating backgrounds
        monthGroups.forEach((group, groupIndex) => {
            const color = alternatingColors[groupIndex % alternatingColors.length];
            
            // Apply background color to all slots in this month (entire column)
            group.slots.forEach(slot => {
                // Apply to the entire column including all rows
                const colIndex = Array.from(timelineSlots).indexOf(slot);
                const allColumSlots = document.querySelectorAll(`[data-date="${slot.getAttribute('data-date')}"]`);
                allColumSlots.forEach(columnSlot => {
                    columnSlot.style.backgroundColor = color;
                });
            });
        });
        
        console.log('Month grouping applied successfully with', monthGroups.length, 'months');
    }, 100);
}

// Override FullCalendar's slot label format to show only day numbers
function customizeSlotLabels() {
    // Add CSS to customize FullCalendar headers and slots
    const style = document.createElement('style');
    style.textContent = `
        /* Month grouping enhancements */
        .fc-timeline-slots {
            position: relative;
        }
        
        .month-group-indicator {
            pointer-events: none;
        }
        
        /* Enhanced slot styling */
        .fc-timeline-slot {
            transition: background-color 0.2s ease;
        }
        
        .fc-timeline-slot:hover {
            background-color: rgba(255, 255, 255, 0.1) !important;
        }
        
        /* Clean month-based header styling */
        .fc-timeline .fc-col-header-cell {
            font-size: 12px !important;
            font-weight: 600 !important;
            color: #1f2937 !important;
            border: 1px solid rgba(255, 255, 255, 0.2) !important;
            position: relative;
        }
        
        /* Timeline slot labels */
        .fc-timeline-slot-label {
            font-size: 12px !important;
            font-weight: 600 !important;
            text-align: center;
            position: relative;
        }
        
        /* Clean day number styling */
        .fc-timeline-slot-cushion {
            color: #1f2937 !important;
            font-weight: 600 !important;
            padding: 4px 2px !important;
        }
        
        /* Column header styling */
        .fc-col-header-cell .fc-col-header-cell-cushion {
            color: #1f2937 !important;
            font-weight: 600 !important;
            padding: 4px 2px !important;
        }
        
        /* Month start indicator styling */
        .month-start {
            border-left: 3px solid #3b82f6 !important;
            background: linear-gradient(90deg, rgba(59, 130, 246, 0.2), transparent) !important;
        }
        
        /* Multi-row header styling for timeline views */
        .fc-timeline-header .fc-scrollgrid-section-header {
            background: rgba(0, 0, 0, 0.05);
        }
        
        /* Month name row styling */
        .fc-timeline-header .fc-col-header-cell {
            font-weight: 700;
            color: #1f2937;
            border-bottom: 2px solid #e5e7eb;
        }
        
        /* Day/weekday row styling */
        .fc-timeline-header .fc-col-header-cell:last-child {
            font-weight: 600;
            font-size: 11px;
            color: #6b7280;
        }
        
        /* Single letter weekday styling */
        .fc-col-header-cell .fc-col-header-cell-cushion {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            font-size: 11px;
            font-weight: 600;
            letter-spacing: 0.5px;
        }
    `;
    document.head.appendChild(style);
    
    // Use MutationObserver to watch for DOM changes and update labels
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.type === 'childList') {
                // Update slot labels when DOM changes
                updateSlotLabels();
            }
        });
    });
    
    // Start observing
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
}

// Function to update slot labels to show only day numbers
function updateSlotLabels() {
    // Update timeline slot labels (the column headers)
    const slotLabels = document.querySelectorAll('.fc-timeline-slot-label');
    slotLabels.forEach(label => {
        const cushion = label.querySelector('.fc-timeline-slot-cushion');
        if (cushion) {
            const text = cushion.textContent;
            // Extract just the day number from the text
            const dayMatch = text.match(/\b(\d{1,2})\b/);
            if (dayMatch) {
                cushion.textContent = dayMatch[1];
            }
        }
    });
    
    // Also update regular column headers
    const colHeaders = document.querySelectorAll('.fc-col-header-cell .fc-col-header-cell-cushion');
    colHeaders.forEach(header => {
        const text = header.textContent;
        const dayMatch = text.match(/\b(\d{1,2})\b/);
        if (dayMatch) {
            header.textContent = dayMatch[1];
        }
    });
}

// View mode switching between timeline and standard calendar
function setViewMode(mode) {
    currentViewMode = mode;
    
    const timelineBtn = document.getElementById('timeline-mode-btn');
    const calendarBtn = document.getElementById('calendar-mode-btn');
    const timelineView = document.getElementById('timeline');
    const calendarView = document.getElementById('calendar-view');
    const timelineControls = document.getElementById('timeline-controls');
    
    if (mode === 'timeline') {
        timelineBtn?.classList.add('active');
        calendarBtn?.classList.remove('active');
        if (timelineView) timelineView.style.display = 'block';
        if (calendarView) calendarView.style.display = 'none';
        if (timelineControls) timelineControls.style.display = 'block';
        
        // Reinitialize FullCalendar if needed
        if (!calendar) {
            initializeFullCalendar();
        }
    } else {
        calendarBtn?.classList.add('active');
        timelineBtn?.classList.remove('active');
        if (timelineView) timelineView.style.display = 'none';
        if (calendarView) calendarView.style.display = 'block';
        if (timelineControls) timelineControls.style.display = 'none';
        
        // Initialize standard calendar with pilot data
        if (pilotsData.length > 0) {
            initializeStandardCalendar();
        } else {
            // Load pilot data first if not available
            console.log('Loading pilot data for standard calendar...');
            loadPilotsData().then(() => {
                initializeStandardCalendar();
            }).catch(error => {
                console.error('Error loading pilot data for standard calendar:', error);
                showNotification('Error loading crew data for calendar view', 'error');
            });
        }
    }
}

// Standard calendar implementation (fallback)
function initializeStandardCalendar() {
    const calendarContainer = document.getElementById('standard-calendar');
    if (!calendarContainer) {
        console.error('Standard calendar container not found');
        return;
    }
    
    console.log('Initializing standard calendar view...');
    
    calendarContainer.innerHTML = `
        <div style="background: var(--glass-bg); border-radius: 16px; padding: 1.5rem; border: 1px solid var(--glass-border);">
            <h4 style="color: #e2e8f0; text-align: center; margin-bottom: 1rem;">
                <i class="fas fa-calendar-alt me-2"></i>Standard Calendar View
                <small style="display: block; font-size: 14px; opacity: 0.7; margin-top: 0.5rem;">
                    Traditional month calendar with crew schedules
                </small>
            </h4>
            <div id="calendar-grid" style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 1px; background: rgba(255,255,255,0.1); border-radius: 8px; overflow: hidden;">
                <!-- Calendar will be populated here -->
            </div>
        </div>
    `;
    
    // Generate calendar grid
    generateCalendarGrid();
}

// Generate calendar grid function
function generateCalendarGrid() {
    const calendarGrid = document.getElementById('calendar-grid');
    if (!calendarGrid) {
        console.error('Calendar grid element not found');
        return;
    }
    
    console.log('Generating calendar grid with pilot data:', pilotsData.length, 'pilots');
    
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    // Day headers
    const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayHeaders.forEach(day => {
        const dayHeader = document.createElement('div');
        dayHeader.style.cssText = 'padding: 0.75rem; background: rgba(255,255,255,0.1); color: #e2e8f0; font-weight: 600; text-align: center; font-size: 12px;';
        dayHeader.textContent = day;
        calendarGrid.appendChild(dayHeader);
    });
    
    // Empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.style.cssText = 'padding: 0.75rem; background: rgba(255,255,255,0.02); min-height: 80px;';
        calendarGrid.appendChild(emptyCell);
    }
    
    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const dayCell = document.createElement('div');
        dayCell.style.cssText = 'padding: 0.5rem; background: rgba(255,255,255,0.05); min-height: 80px; border: 1px solid rgba(255,255,255,0.1); position: relative;';
        
        // Day number
        const dayNumber = document.createElement('div');
        dayNumber.style.cssText = 'color: #e2e8f0; font-weight: 500; margin-bottom: 0.25rem; font-size: 12px;';
        dayNumber.textContent = day;
        dayCell.appendChild(dayNumber);
        
        // Add crew assignments for this day
        const currentDate = new Date(currentYear, currentMonth, day);
        const dayOfYear = Math.floor((currentDate - new Date(currentYear, 0, 1)) / (24 * 60 * 60 * 1000));
        
        pilotsData.forEach(pilot => {
            const scheduleCode = pilot.schedule[dayOfYear];
            if (scheduleCode && scheduleCode !== '') {
                const roleColor = ROLE_COLORS[scheduleCode] || ROLE_COLORS['X'];
                const roleName = ROLE_NAMES[scheduleCode] || scheduleCode;
                
                const assignmentDiv = document.createElement('div');
                assignmentDiv.style.cssText = `
                    background: ${roleColor.bg};
                    color: ${roleColor.text};
                    font-size: 9px;
                    padding: 2px 4px;
                    border-radius: 3px;
                    margin-bottom: 1px;
                    text-overflow: ellipsis;
                    overflow: hidden;
                    white-space: nowrap;
                `;
                assignmentDiv.textContent = `${pilot.name.split(' ')[0]}: ${roleName}`;
                assignmentDiv.title = `${pilot.name}: ${roleName}`;
                dayCell.appendChild(assignmentDiv);
            }
        });
        
        calendarGrid.appendChild(dayCell);
    }
    
    console.log('Calendar grid generated successfully');
}

// Utility functions
function removeContextMenu() {
    const menu = document.getElementById('context-menu');
    if (menu) {
        menu.remove();
    }
}

function showNotification(message, type = 'info') {
    // Remove existing notification
    const existing = document.querySelector('.notification');
    if (existing) {
        existing.remove();
    }
    
    const colors = {
        success: '#059669',
        warning: '#d97706', 
        error: '#ef4444',
        info: '#0891b2'
    };
    
    // Create notification
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${colors[type] || colors.info};
        color: white;
        padding: 1rem;
        border-radius: 8px;
        z-index: 10000;
        max-width: 300px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        backdrop-filter: blur(10px);
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 3000);
}

// CSV Export function
function exportToCSV() {
    if (!calendar || !pilotsData.length) {
        showNotification('No data to export', 'warning');
        return;
    }
    
    const events = calendar.getEvents();
    let csvContent = 'Pilot,Start Date,End Date,Role,Duration (Days)\n';
    
    events.forEach(event => {
        const pilotName = event.extendedProps.pilotName || 'Unknown';
        const startDate = event.start ? event.start.toLocaleDateString() : 'N/A';
        const endDate = event.end ? event.end.toLocaleDateString() : startDate;
        const duration = event.extendedProps.duration || 1;
        
        csvContent += `"${pilotName}","${startDate}","${endDate}","${event.title}",${duration}\n`;
    });
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `crew_schedule_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification('Schedule exported successfully!', 'success');
}

// Global functions for button clicks
window.setViewMode = setViewMode;
window.setView = setView;
window.setMonthlyView = setMonthlyView;
window.exportToCSV = exportToCSV;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('Page loaded, initializing FullCalendar Premium Timeline...');
    
    // Add custom slot label styling
    customizeSlotLabels();
    
    // Wait for FullCalendar libraries to load
    if (typeof FullCalendar !== 'undefined') {
        console.log('FullCalendar object found:', Object.keys(FullCalendar));
        initializeFullCalendar();
    } else {
        console.log('FullCalendar not loaded yet, waiting...');
        // Retry after a short delay if libraries aren't loaded yet
        setTimeout(() => {
            if (typeof FullCalendar !== 'undefined') {
                console.log('FullCalendar object found on retry:', Object.keys(FullCalendar));
                initializeFullCalendar();
            } else {
                console.error('FullCalendar libraries not loaded. Please check CDN connections.');
                console.log('Window objects:', Object.keys(window).filter(key => key.includes('FullCalendar')));
                showNotification('FullCalendar libraries failed to load', 'error');
            }
        }, 2000);
    }
});