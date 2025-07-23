// FLAPS - FullCalendar Premium Timeline Implementation (Global Version)
// Professional aviation scheduling with daily granularity and resource management
// Uses global FullCalendar objects loaded via CDN

let calendar;
let fullcalendarPilotsData = [];
let copiedEvent = null;
let fullcalendarCurrentViewMode = 'timeline'; // 'timeline' or 'calendar'

// Smooth 7-day increment zoom system
let currentZoomDays = 28; // Start with 4 weeks (28 days)
const MIN_ZOOM_DAYS = 1;
const MAX_ZOOM_DAYS = 365;
const ZOOM_INCREMENT = 7;

// Calculate responsive slot width based on container width and number of slots
function calculateResponsiveSlotWidth(days, isHourlyView = false) {
    // Get timeline container width
    const timelineEl = document.getElementById('fullcalendar-timeline');
    if (!timelineEl) return 40; // Fallback if element not found
    
    // Calculate available width (subtract resource area and padding)
    const resourceAreaWidth = 200; // Standard resource area width
    const padding = 40; // Account for scrollbars and padding
    const availableWidth = timelineEl.offsetWidth - resourceAreaWidth - padding;
    
    // Calculate number of slots based on view type
    let totalSlots;
    if (isHourlyView) {
        // For hourly view (1-2 days): 2-hour slots = 12 slots per day
        totalSlots = days * 12;
    } else {
        // For daily view: 1 slot per day
        totalSlots = days;
    }
    
    // Calculate slot width to fit all slots in viewport
    let slotWidth = Math.floor(availableWidth / totalSlots);
    
    // Set reasonable min/max constraints
    const minSlotWidth = 8;  // Minimum readable width
    const maxSlotWidth = isHourlyView ? 80 : 120; // Smaller max for hourly slots
    
    slotWidth = Math.max(minSlotWidth, Math.min(maxSlotWidth, slotWidth));
    
    console.log(`Responsive slot calculation: ${days} days, ${totalSlots} slots, ${availableWidth}px available, ${slotWidth}px per slot`);
    return slotWidth;
}

// Generate dynamic zoom config based on current days with responsive width
function getZoomConfig(days) {
    let slotDuration, slotLabelFormat;
    let isHourlyView = false;
    
    if (days >= 180) {
        // 6+ months: Weekly slots with month grouping (FullCalendar may limit this)
        slotDuration = { weeks: 1 };
        slotLabelFormat = [
            { month: 'short', year: 'numeric' },
            { day: 'numeric' }
        ];
    } else if (days >= 90) {
        // 3+ months: Use weekly slots to work around FullCalendar limits
        slotDuration = { weeks: 1 };
        slotLabelFormat = [
            { month: 'short', year: 'numeric' },
            { day: 'numeric' }
        ];
    } else if (days >= 60) {
        // 2-6 months: Daily slots, smaller width
        slotDuration = { days: 1 };
        slotLabelFormat = [
            { month: 'short', year: 'numeric' },
            { day: 'numeric' },
            { weekday: 'narrow' }
        ];
    } else if (days >= 14) {
        // 2-8 weeks: Daily slots, medium width
        slotDuration = { days: 1 };
        slotLabelFormat = [
            { month: 'long', year: 'numeric' },
            { day: 'numeric' },
            { weekday: 'narrow' }
        ];
    } else if (days >= 3) {
        // 3-13 days: Daily slots, large width
        slotDuration = { days: 1 };
        slotLabelFormat = [
            { month: 'long', year: 'numeric' },
            { day: 'numeric' },
            { weekday: 'narrow' }
        ];
    } else {
        // 1-2 days: Hourly slots
        slotDuration = { hours: 2 };
        isHourlyView = true;
        slotLabelFormat = [
            { weekday: 'long', day: 'numeric', month: 'short' },
            { hour: 'numeric', minute: '2-digit' }
        ];
    }
    
    // Calculate responsive slot width that fits in viewport
    const slotMinWidth = calculateResponsiveSlotWidth(days, isHourlyView);
    
    return {
        duration: { days: days },
        slotDuration: slotDuration,
        slotMinWidth: Math.round(slotMinWidth),
        slotLabelFormat: slotLabelFormat,
        label: formatZoomLabel(days)
    };
}

function formatZoomLabel(days) {
    if (days >= 365) return `${Math.round(days / 365 * 10) / 10} Year${days >= 730 ? 's' : ''}`;
    if (days >= 30) return `${Math.round(days / 30 * 10) / 10} Month${days >= 60 ? 's' : ''}`;
    if (days >= 7) return `${Math.round(days / 7)} Week${days >= 14 ? 's' : ''}`;
    return `${days} Day${days > 1 ? 's' : ''}`;
}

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
        const calendarEl = document.getElementById('fullcalendar-timeline');
        
        if (!calendarEl) {
            console.error('FullCalendar container element not found!');
            showNotification('Calendar container not found', 'error');
            return;
        }
        calendar = new FullCalendar.Calendar(calendarEl, {
            // Premium license key - valid commercial license
            schedulerLicenseKey: '0132331602-fcs-1753288521',
            
            // All plugins are included in fullcalendar-scheduler bundle - no need to specify
            
            // Theme
            themeSystem: 'bootstrap5',
            
            // Initial view with daily granularity
            initialView: 'resourceTimelineCustom',
            
            // Header toolbar with zoom controls
            headerToolbar: {
                left: 'prev,next today zoomOut,zoomIn',
                center: 'title',
                right: 'resourceTimelineDay,resourceTimelineWeek,resourceTimelineMonth'
            },
            
            // Custom zoom buttons
            customButtons: {
                zoomOut: {
                    text: '−',
                    hint: 'Zoom out (Ctrl+Scroll)',
                    click: function() {
                        zoomOut();
                    }
                },
                zoomIn: {
                    text: '+',
                    hint: 'Zoom in (Ctrl+Scroll)',
                    click: function() {
                        zoomIn();
                    }
                }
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
                    slotLabelFormat: [
                        { month: 'long', year: 'numeric' }, // Top row: July 2025 (spans month)
                        { day: 'numeric' },                 // Middle row: 1, 2, 3
                        { weekday: 'narrow' }               // Bottom row: M, T, W
                    ],
                    slotLabelClassNames: function(arg) {
                        const classes = [];
                        const day = arg.date.getDay();
                        const date = arg.date.getDate();
                        
                        // Weekend detection
                        if (day === 0 || day === 6) {
                            classes.push('fc-weekend');
                        }
                        
                        // Month start detection
                        if (date === 1) {
                            classes.push('month-start');
                        }
                        
                        return classes;
                    },
                    dayHeaders: true
                },
                resourceTimelineMonth: {
                    type: 'resourceTimeline',
                    duration: { months: 1 },
                    slotDuration: { days: 1 },
                    slotLabelFormat: [
                        { month: 'long', year: 'numeric' }, // Top row: July 2025 (spans month)
                        { day: 'numeric' },                 // Middle row: 1, 2, 3
                        { weekday: 'narrow' }               // Bottom row: M, T, W
                    ],
                    slotLabelClassNames: function(arg) {
                        const classes = [];
                        const day = arg.date.getDay();
                        const date = arg.date.getDate();
                        
                        // Weekend detection
                        if (day === 0 || day === 6) {
                            classes.push('fc-weekend');
                        }
                        
                        // Month start detection
                        if (date === 1) {
                            classes.push('month-start');
                        }
                        
                        return classes;
                    },
                    dayHeaders: true,
                    slotMinWidth: 50
                },
                resourceTimeline2Months: {
                    type: 'resourceTimeline',
                    duration: { months: 2 },
                    slotDuration: { days: 1 },
                    slotMinWidth: 5,
                    slotLabelFormat: [
                        { month: 'short', year: 'numeric' }, // Top row: Jul 2025 (spans month)
                        { day: 'numeric' },                  // Middle row: 1, 2, 3
                        { weekday: 'narrow' }                // Bottom row: M, T, W
                    ],
                    slotLabelClassNames: function(arg) {
                        const classes = [];
                        const day = arg.date.getDay();
                        const date = arg.date.getDate();
                        
                        // Weekend detection
                        if (day === 0 || day === 6) {
                            classes.push('fc-weekend');
                        }
                        
                        // Month start detection
                        if (date === 1) {
                            classes.push('month-start');
                        }
                        
                        return classes;
                    },
                    dayHeaders: true
                },
                resourceTimelineQuarter: {
                    type: 'resourceTimeline',
                    duration: { months: 3 },
                    slotDuration: { days: 1 },
                    slotLabelFormat: [
                        { month: 'short', year: 'numeric' }, // Top row: Jul 2025 (spans month)
                        { day: 'numeric' },                  // Middle row: 1, 2, 3
                        { weekday: 'narrow' }                // Bottom row: M, T, W
                    ],
                    slotLabelClassNames: function(arg) {
                        const classes = [];
                        const day = arg.date.getDay();
                        const date = arg.date.getDate();
                        
                        // Weekend detection
                        if (day === 0 || day === 6) {
                            classes.push('fc-weekend');
                        }
                        
                        // Month start detection
                        if (date === 1) {
                            classes.push('month-start');
                        }
                        
                        return classes;
                    },
                    dayHeaders: true,
                    slotMinWidth: 18
                },
                resourceTimelineYear: {
                    type: 'resourceTimeline',
                    duration: { months: 12 },
                    slotDuration: { days: 1 },
                    slotLabelFormat: [
                        { month: 'short', year: 'numeric' }, // Top row: Jul 2025 (spans month)
                        { day: 'numeric' },                  // Middle row: 1, 2, 3
                        { weekday: 'narrow' }                // Bottom row: M, T, W
                    ],
                    slotLabelClassNames: function(arg) {
                        const classes = [];
                        const day = arg.date.getDay();
                        const date = arg.date.getDate();
                        
                        // Weekend detection
                        if (day === 0 || day === 6) {
                            classes.push('fc-weekend');
                        }
                        
                        // Month start detection
                        if (date === 1) {
                            classes.push('month-start');
                        }
                        
                        return classes;
                    },
                    dayHeaders: true,
                    slotMinWidth: 8
                },
                // Dynamic custom view for smooth zoom
                resourceTimelineCustom: {
                    type: 'resourceTimeline',
                    duration: { days: 28 },
                    slotDuration: { days: 1 },
                    slotMinWidth: 45,
                    slotLabelFormat: [
                        { month: 'long', year: 'numeric' },
                        { day: 'numeric' },
                        { weekday: 'narrow' }
                    ],
                    slotLabelClassNames: function(arg) {
                        const classes = [];
                        const day = arg.date.getDay();
                        const date = arg.date.getDate();
                        
                        // Weekend detection
                        if (day === 0 || day === 6) {
                            classes.push('fc-weekend');
                        }
                        
                        // Month start detection
                        if (date === 1) {
                            classes.push('month-start');
                        }
                        
                        return classes;
                    },
                    dayHeaders: true
                }
            },
            
            // Resources (pilots)
            resources: resources,
            
            // Header formatting handled by slotLabelFormat in each view
            
            // Events (schedule assignments + background month indicators)
            events: function(info, successCallback, failureCallback) {
                // Combine regular events with background month events
                const regularEvents = events;
                const backgroundEvents = generateMonthBackgroundEvents(info.start, info.end);
                const allEvents = [...regularEvents, ...backgroundEvents];
                successCallback(allEvents);
            },
            
            // Interaction settings
            editable: true,
            selectable: true,
            selectMirror: true,
            dayMaxEvents: true,
            weekends: true,
            
            // Enable drag and drop
            eventStartEditable: true,
            eventDurationEditable: true,
            eventResourceEditable: true,
            
            // Drag settings
            dragRevertDuration: 300,
            dragScroll: true,
            eventOverlap: true,
            
            // Scrolling settings
            scrollTime: '06:00:00',
            scrollTimeReset: false,
            
            // Layout settings for fit-to-screen
            expandRows: true,
            contentHeight: 'auto',
            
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
        
        // Initialize zoom controls and set initial view
        setTimeout(() => {
            initializeZoomControls();
            // Timeline scrolling disabled for fit-to-screen compression mode
            // initializeTimelineScrolling();
            initializeZoomSystem();
            // Start with custom view instead of monthly
            calendar.changeView('resourceTimelineCustom');
            // Ensure month grouping is applied after initial render
            setTimeout(() => {
                addMonthGrouping('resourceTimelineCustom');
            }, 300);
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
        fullcalendarPilotsData = await response.json();
        console.log('Loaded pilots data:', fullcalendarPilotsData.length, 'pilots');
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
    fullcalendarPilotsData.forEach(pilot => {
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
    
    fullcalendarPilotsData.forEach(pilot => {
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

// Add month grouping visual indicators (now handled by background events)
function addMonthGrouping(viewType) {
    // Month backgrounds are now handled by background events
    // This function is kept for compatibility but no longer needed
    console.log('Month grouping handled by background events for view:', viewType);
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
        
        /* Month background events styling */
        .month-background {
            opacity: 0.3 !important;
            z-index: -1 !important;
        }
        
        /* Ensure schedule events appear above month backgrounds */
        .fc-timeline-event {
            z-index: 5 !important;
        }
        
        /* Bold weekend header styling - entire column */
        .fc .fc-col-header-cell.fc-weekend {
            background: linear-gradient(180deg, rgba(255, 200, 100, 0.25), rgba(255, 200, 100, 0.15)) !important;
            border-left: 2px solid rgba(255, 180, 80, 0.6) !important;
            border-right: 2px solid rgba(255, 180, 80, 0.6) !important;
            box-shadow: inset 0 0 10px rgba(255, 200, 100, 0.1) !important;
        }
        
        /* Bold weekend grid slots - entire column shading */
        .fc .fc-timeline-slot.fc-weekend {
            background: linear-gradient(180deg, rgba(255, 200, 100, 0.15), rgba(255, 200, 100, 0.10)) !important;
            border-left: 2px solid rgba(255, 180, 80, 0.4) !important;
            border-right: 2px solid rgba(255, 180, 80, 0.4) !important;
            box-shadow: inset 0 0 8px rgba(255, 200, 100, 0.08) !important;
        }
        
        /* Weekend column - resource area shading enhanced */
        .fc .fc-resource-timeline .fc-timeline-slot.fc-weekend {
            background: linear-gradient(180deg, rgba(255, 200, 100, 0.15), rgba(255, 200, 100, 0.10)) !important;
            border-left: 2px solid rgba(255, 180, 80, 0.5) !important;
            border-right: 2px solid rgba(255, 180, 80, 0.5) !important;
            box-shadow: inset 0 0 6px rgba(255, 200, 100, 0.08) !important;
        }
        
        /* Weekend vertical stripe effect - enhanced visibility */
        .fc .fc-timeline-slot.fc-weekend::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: repeating-linear-gradient(
                90deg,
                transparent,
                transparent 3px,
                rgba(255, 200, 100, 0.05) 3px,
                rgba(255, 200, 100, 0.05) 6px
            );
            pointer-events: none;
            z-index: 1;
        }
        
        /* Bold month boundary styling - first day of each month */
        .fc .fc-col-header-cell.month-start {
            border-left: 5px solid rgba(59, 130, 246, 1) !important;
            background: linear-gradient(90deg, rgba(59, 130, 246, 0.3), rgba(59, 130, 246, 0.1) 70%, transparent) !important;
            box-shadow: inset 5px 0 15px rgba(59, 130, 246, 0.2) !important;
        }
        
        /* Month boundary in timeline grid - bold column shading */
        .fc .fc-timeline-slot.month-start {
            border-left: 5px solid rgba(59, 130, 246, 1) !important;
            background: linear-gradient(90deg, rgba(59, 130, 246, 0.2), rgba(59, 130, 246, 0.08) 70%, transparent) !important;
            box-shadow: inset 5px 0 12px rgba(59, 130, 246, 0.15) !important;
        }
        
        /* Month boundary - resource timeline area enhanced */
        .fc .fc-resource-timeline .fc-timeline-slot.month-start {
            border-left: 5px solid rgba(59, 130, 246, 1) !important;
            background: linear-gradient(90deg, rgba(59, 130, 246, 0.22), rgba(59, 130, 246, 0.08) 70%, transparent) !important;
            box-shadow: inset 5px 0 12px rgba(59, 130, 246, 0.15) !important;
        }
        
        /* Month boundary full column effect */
        .fc .fc-timeline-slot.month-start::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: linear-gradient(90deg, rgba(59, 130, 246, 0.1), transparent 80%);
            pointer-events: none;
            z-index: 1;
        }
        
        /* Month header styling - top row spans */
        .fc .fc-col-header-cell:first-child {
            font-weight: bold;
            color: #e5e7eb !important;
            background-color: rgba(100, 150, 200, 0.15) !important;
            border-bottom: 2px solid rgba(100, 150, 200, 0.4) !important;
        }
        
        /* Three-row header structure */
        .fc .fc-col-header-cell {
            border: 1px solid rgba(255, 255, 255, 0.1);
            color: #d1d5db !important;
        }
        
        /* Weekend + Month start combination - enhanced */
        .fc .fc-col-header-cell.fc-weekend.month-start {
            background: linear-gradient(135deg, rgba(59, 130, 246, 0.4), rgba(255, 200, 100, 0.25)) !important;
            border-left: 4px solid rgba(59, 130, 246, 1) !important;
            box-shadow: inset 0 0 15px rgba(255, 200, 100, 0.2), inset 4px 0 10px rgba(59, 130, 246, 0.2) !important;
        }
        
        .fc .fc-timeline-slot.fc-weekend.month-start {
            background: linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(255, 200, 100, 0.15)) !important;
            border-left: 4px solid rgba(59, 130, 246, 1) !important;
            box-shadow: inset 0 0 10px rgba(255, 200, 100, 0.1), inset 4px 0 8px rgba(59, 130, 246, 0.15) !important;
        }
        
        /* Enhanced weekend column visibility - full height coverage */
        .fc .fc-scrollgrid-section .fc-timeline-slot.fc-weekend {
            position: relative;
        }
        
        .fc .fc-scrollgrid-section .fc-timeline-slot.fc-weekend::after {
            content: '';
            position: absolute;
            top: 0;
            bottom: 0;
            left: 0;
            right: 0;
            background: rgba(255, 200, 100, 0.06);
            pointer-events: none;
            z-index: 0;
        }
        
        /* Enhanced month start column visibility - full height coverage */
        .fc .fc-scrollgrid-section .fc-timeline-slot.month-start {
            position: relative;
        }
        
        .fc .fc-scrollgrid-section .fc-timeline-slot.month-start::after {
            content: '';
            position: absolute;
            top: 0;
            bottom: 0;
            left: 0;
            right: 0;
            background: linear-gradient(90deg, rgba(59, 130, 246, 0.08), transparent 70%);
            pointer-events: none;
            z-index: 0;
        }
        
        /* Enhanced timeline body styling to match amazing header */
        .fc .fc-timeline-body .fc-timeline-slot.fc-weekend {
            background: linear-gradient(180deg, rgba(255, 200, 100, 0.18), rgba(255, 200, 100, 0.12)) !important;
            border-left: 2px solid rgba(255, 180, 80, 0.5) !important;
            border-right: 2px solid rgba(255, 180, 80, 0.5) !important;
            box-shadow: inset 0 0 8px rgba(255, 200, 100, 0.1) !important;
            position: relative;
        }
        
        .fc .fc-timeline-body .fc-timeline-slot.fc-weekend::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: repeating-linear-gradient(
                90deg,
                transparent,
                transparent 4px,
                rgba(255, 200, 100, 0.06) 4px,
                rgba(255, 200, 100, 0.06) 8px
            );
            pointer-events: none;
            z-index: 1;
        }
        
        .fc .fc-timeline-body .fc-timeline-slot.month-start {
            border-left: 5px solid rgba(59, 130, 246, 1) !important;
            background: linear-gradient(90deg, rgba(59, 130, 246, 0.25), rgba(59, 130, 246, 0.08) 60%, transparent) !important;
            box-shadow: inset 5px 0 12px rgba(59, 130, 246, 0.15) !important;
            position: relative;
        }
        
        .fc .fc-timeline-body .fc-timeline-slot.month-start::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: linear-gradient(90deg, rgba(59, 130, 246, 0.12), rgba(59, 130, 246, 0.03) 70%, transparent);
            pointer-events: none;
            z-index: 1;
        }
        
        /* Combined weekend + month start in timeline body */
        .fc .fc-timeline-body .fc-timeline-slot.fc-weekend.month-start {
            background: linear-gradient(135deg, rgba(59, 130, 246, 0.3), rgba(255, 200, 100, 0.18)) !important;
            border-left: 5px solid rgba(59, 130, 246, 1) !important;
            border-right: 2px solid rgba(255, 180, 80, 0.5) !important;
            box-shadow: inset 5px 0 15px rgba(59, 130, 246, 0.2), inset 0 0 10px rgba(255, 200, 100, 0.15) !important;
        }
        
        /* Resource rows get full column coverage */
        .fc .fc-timeline-body .fc-resource-timeline-divider + .fc-timeline-slot.fc-weekend {
            background: linear-gradient(180deg, rgba(255, 200, 100, 0.15), rgba(255, 200, 100, 0.1)) !important;
        }
        
        .fc .fc-timeline-body .fc-resource-timeline-divider + .fc-timeline-slot.month-start {
            background: linear-gradient(90deg, rgba(59, 130, 246, 0.2), rgba(59, 130, 246, 0.06) 60%, transparent) !important;
        }
        
        /* Zoom button styling */
        .fc-toolbar .fc-button-group .fc-zoomOut-button,
        .fc-toolbar .fc-button-group .fc-zoomIn-button {
            min-width: 32px !important;
            font-size: 18px !important;
            font-weight: bold !important;
            padding: 4px 8px !important;
            margin: 0 2px !important;
            background: rgba(100, 150, 200, 0.2) !important;
            border: 1px solid rgba(100, 150, 200, 0.4) !important;
            color: #ccc !important;
            transition: all 0.2s ease !important;
        }
        
        .fc-toolbar .fc-button-group .fc-zoomOut-button:hover,
        .fc-toolbar .fc-button-group .fc-zoomIn-button:hover {
            background: rgba(100, 150, 200, 0.4) !important;
            border-color: rgba(100, 150, 200, 0.6) !important;
            color: white !important;
            transform: scale(1.05);
        }
        
        .fc-toolbar .fc-button-group .fc-zoomOut-button:active,
        .fc-toolbar .fc-button-group .fc-zoomIn-button:active {
            background: rgba(100, 150, 200, 0.6) !important;
            transform: scale(0.95);
        }
    `;
    document.head.appendChild(style);
    
    // REMOVED: MutationObserver for slot label updates - now using native FullCalendar formatting
}

// Generate background events for alternating month colors
function generateMonthBackgroundEvents(startDate, endDate) {
    const backgroundEvents = [];
    const currentDate = new Date(startDate);
    currentDate.setDate(1); // Start from first day of month
    
    // Alternating background colors - darker and lighter
    const monthColors = ['#1e1e2f', '#262638']; // Dark slate alternating
    
    let colorIndex = 0;
    
    while (currentDate < endDate) {
        const monthStart = new Date(currentDate);
        const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
        
        backgroundEvents.push({
            start: monthStart.toISOString().split('T')[0],
            end: monthEnd.toISOString().split('T')[0],
            display: 'background',
            backgroundColor: monthColors[colorIndex % monthColors.length],
            classNames: ['month-background'],
            allDay: true
        });
        
        colorIndex++;
        currentDate.setMonth(currentDate.getMonth() + 1);
    }
    
    return backgroundEvents;
}

// Function to update slot labels to show only day numbers
// REMOVED: updateSlotLabels function - now using native FullCalendar slotLabelFormat

// Zoom Control System
function initializeZoomControls() {
    const timelineContainer = document.getElementById('timeline');
    if (!timelineContainer) return;
    
    // Add mouse wheel zoom support
    timelineContainer.addEventListener('wheel', function(e) {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            
            if (e.deltaY < 0) {
                zoomIn();
            } else {
                zoomOut();
            }
        }
    }, { passive: false });
    
    // Add touch zoom support for mobile/trackpad
    let initialDistance = 0;
    let isZooming = false;
    
    timelineContainer.addEventListener('touchstart', function(e) {
        if (e.touches.length === 2) {
            e.preventDefault();
            isZooming = true;
            const touch1 = e.touches[0];
            const touch2 = e.touches[1];
            initialDistance = Math.hypot(
                touch1.clientX - touch2.clientX,
                touch1.clientY - touch2.clientY
            );
        }
    }, { passive: false });
    
    timelineContainer.addEventListener('touchmove', function(e) {
        if (isZooming && e.touches.length === 2) {
            e.preventDefault();
            const touch1 = e.touches[0];
            const touch2 = e.touches[1];
            const currentDistance = Math.hypot(
                touch1.clientX - touch2.clientX,
                touch1.clientY - touch2.clientY
            );
            
            const deltaDistance = currentDistance - initialDistance;
            if (Math.abs(deltaDistance) > 20) { // Threshold for zoom action
                if (deltaDistance > 0) {
                    zoomIn();
                } else {
                    zoomOut();
                }
                initialDistance = currentDistance;
            }
        }
    }, { passive: false });
    
    timelineContainer.addEventListener('touchend', function(e) {
        if (e.touches.length < 2) {
            isZooming = false;
        }
    });
    
    console.log('Zoom controls initialized');
}

// Initialize timeline horizontal scrolling and drag functionality
function initializeTimelineScrolling() {
    console.log('Initializing timeline scrolling...');
    
    // Wait for calendar to be fully rendered
    setTimeout(() => {
        const timelineBody = document.querySelector('.fc-timeline-body');
        const scroller = document.querySelector('.fc-scroller');
        
        if (!timelineBody || !scroller) {
            console.warn('Timeline elements not found for scrolling initialization');
            return;
        }
        
        // Enable smooth scrolling
        scroller.style.scrollBehavior = 'smooth';
        
        // Add mouse wheel horizontal scrolling (Shift+Scroll)
        scroller.addEventListener('wheel', function(e) {
            if (e.shiftKey && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                scroller.scrollLeft += e.deltaY;
            }
        }, { passive: false });
        
        // Add timeline drag scrolling functionality
        let isDragging = false;
        let startX, scrollLeft;
        
        scroller.addEventListener('mousedown', function(e) {
            // Only enable drag on timeline area, not on events
            if (e.target.closest('.fc-event')) return;
            
            isDragging = true;
            startX = e.pageX - scroller.offsetLeft;
            scrollLeft = scroller.scrollLeft;
            scroller.style.cursor = 'grabbing';
            e.preventDefault();
        });
        
        scroller.addEventListener('mouseleave', function() {
            isDragging = false;
            scroller.style.cursor = 'default';
        });
        
        scroller.addEventListener('mouseup', function() {
            isDragging = false;
            scroller.style.cursor = 'default';
        });
        
        scroller.addEventListener('mousemove', function(e) {
            if (!isDragging) return;
            e.preventDefault();
            const x = e.pageX - scroller.offsetLeft;
            const walk = (x - startX) * 2; // Adjust scroll speed
            scroller.scrollLeft = scrollLeft - walk;
        });
        
        // Add arrow key navigation
        document.addEventListener('keydown', function(e) {
            if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                const scrollAmount = 100; // Adjust scroll distance
                
                switch(e.code) {
                    case 'ArrowLeft':
                        if (document.activeElement === document.body) {
                            e.preventDefault();
                            scroller.scrollLeft -= scrollAmount;
                        }
                        break;
                    case 'ArrowRight':
                        if (document.activeElement === document.body) {
                            e.preventDefault();
                            scroller.scrollLeft += scrollAmount;
                        }
                        break;
                    case 'Home':
                        if (document.activeElement === document.body) {
                            e.preventDefault();
                            scroller.scrollLeft = 0;
                        }
                        break;
                    case 'End':
                        if (document.activeElement === document.body) {
                            e.preventDefault();
                            scroller.scrollLeft = scroller.scrollWidth;
                        }
                        break;
                }
            }
        });
        
        // Add touch scrolling for mobile
        let touchStartX = 0;
        let touchScrollLeft = 0;
        
        scroller.addEventListener('touchstart', function(e) {
            if (e.touches.length === 1) {
                touchStartX = e.touches[0].clientX;
                touchScrollLeft = scroller.scrollLeft;
            }
        }, { passive: true });
        
        scroller.addEventListener('touchmove', function(e) {
            if (e.touches.length === 1) {
                const touchX = e.touches[0].clientX;
                const deltaX = touchStartX - touchX;
                scroller.scrollLeft = touchScrollLeft + deltaX;
            }
        }, { passive: true });
        
        console.log('Timeline scrolling initialized with drag, keyboard, and wheel support');
        
    }, 500);
}

function zoomIn() {
    const newZoomDays = Math.max(MIN_ZOOM_DAYS, currentZoomDays - ZOOM_INCREMENT);
    if (newZoomDays !== currentZoomDays) {
        currentZoomDays = newZoomDays;
        const config = getZoomConfig(currentZoomDays);
        console.log(`Zooming IN to ${currentZoomDays} days: ${config.label}`);
        applyZoomLevel();
        updateZoomButtonStates();
        showNotification(`Zoomed in to ${config.label} (${currentZoomDays} days)`, 'success');
    } else {
        showNotification('Maximum zoom reached (1 day)', 'info');
    }
}

function zoomOut() {
    const newZoomDays = Math.min(MAX_ZOOM_DAYS, currentZoomDays + ZOOM_INCREMENT);
    if (newZoomDays !== currentZoomDays) {
        currentZoomDays = newZoomDays;
        const config = getZoomConfig(currentZoomDays);
        console.log(`Zooming OUT to ${currentZoomDays} days: ${config.label}`);
        applyZoomLevel();
        updateZoomButtonStates();
        showNotification(`Zoomed out to ${config.label} (${currentZoomDays} days)`, 'success');
    } else {
        showNotification('Minimum zoom reached (1 year)', 'info');
    }
}

function applyZoomLevel() {
    if (!calendar) {
        console.error('Calendar not initialized');
        return;
    }
    
    const zoomConfig = getZoomConfig(currentZoomDays);
    console.log('Applying responsive zoom:', currentZoomDays, 'days ->', zoomConfig);
    
    try {
        // Store current date and scroll position
        const currentDate = calendar.getDate();
        const currentView = calendar.view;
        
        // Debug: Show what date range will actually be displayed
        const viewStart = new Date(currentDate);
        const viewEnd = new Date(currentDate);
        viewEnd.setDate(viewEnd.getDate() + currentZoomDays);
        console.log(`Date range will be: ${viewStart.toDateString()} to ${viewEnd.toDateString()} (${currentZoomDays} days)`);
        
        // Smoothly update the view configuration without view switching
        calendar.setOption('views', {
            ...calendar.getOption('views'),
            resourceTimelineCustom: {
                type: 'resourceTimeline',
                duration: zoomConfig.duration,
                slotDuration: zoomConfig.slotDuration,
                slotMinWidth: zoomConfig.slotMinWidth,
                slotLabelFormat: zoomConfig.slotLabelFormat,
                slotLabelClassNames: function(arg) {
                    const classes = [];
                    const day = arg.date.getDay();
                    const date = arg.date.getDate();
                    
                    // Weekend detection
                    if (day === 0 || day === 6) {
                        classes.push('fc-weekend');
                    }
                    
                    // Month start detection
                    if (date === 1) {
                        classes.push('month-start');
                    }
                    
                    return classes;
                },
                dayHeaders: true
            }
        });
        
        // Only change view if not already on resourceTimelineCustom
        if (currentView.type !== 'resourceTimelineCustom') {
            calendar.changeView('resourceTimelineCustom', currentDate);
        } else {
            // Just update options for current view to trigger re-render
            calendar.setOption('slotDuration', zoomConfig.slotDuration);
            calendar.setOption('slotMinWidth', zoomConfig.slotMinWidth);
            
            // Trigger a smooth re-render without full view change
            calendar.updateSize();
        }
        
        // Debug: Check what FullCalendar actually set for the view
        setTimeout(() => {
            const actualView = calendar.view;
            const actualStart = actualView.activeStart;
            const actualEnd = actualView.activeEnd;
            const actualDays = Math.ceil((actualEnd - actualStart) / (1000 * 60 * 60 * 24));
            console.log(`FullCalendar actual view: ${actualStart.toDateString()} to ${actualEnd.toDateString()} (${actualDays} days)`);
            console.log(`Requested: ${currentZoomDays} days, Actual: ${actualDays} days`);
            
            if (actualDays !== currentZoomDays) {
                console.warn(`FullCalendar modified duration! Requested ${currentZoomDays} days but got ${actualDays} days`);
            }
            
            addMonthGrouping('resourceTimelineCustom');
        }, 100);
        
        console.log('Responsive zoom applied - timeline fits viewport without horizontal scroll');
    } catch (error) {
        console.error('Error applying zoom:', error);
        showNotification('Error changing zoom level', 'error');
    }
}

// Initialize zoom system after calendar is created
function initializeZoomSystem() {
    if (!calendar) {
        console.error('Cannot initialize zoom - calendar not ready');
        return;
    }
    
    // Set initial zoom level
    const initialConfig = getZoomConfig(currentZoomDays);
    console.log('Initializing responsive zoom system with:', initialConfig);
    
    // Apply initial zoom configuration smoothly
    applyZoomLevel();
    
    // Update zoom button states
    updateZoomButtonStates();
    
    // Add window resize handler for responsive slot width recalculation
    let resizeTimeout;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            if (calendar && calendar.view.type === 'resourceTimelineCustom') {
                console.log('Window resized - recalculating responsive slot widths');
                applyZoomLevel(); // Recalculate with new container width
            }
        }, 250); // Debounce resize events
    });
    
    console.log('Responsive zoom system initialized - auto-fits viewport without horizontal scroll');
}

// Update zoom button states to reflect current zoom level
function updateZoomButtonStates() {
    const zoomInBtn = document.querySelector('[data-fc-button="zoomIn"]');
    const zoomOutBtn = document.querySelector('[data-fc-button="zoomOut"]');
    
    if (zoomInBtn) {
        zoomInBtn.disabled = currentZoomDays <= MIN_ZOOM_DAYS;
        zoomInBtn.style.opacity = currentZoomDays <= MIN_ZOOM_DAYS ? '0.5' : '1';
    }
    
    if (zoomOutBtn) {
        zoomOutBtn.disabled = currentZoomDays >= MAX_ZOOM_DAYS;
        zoomOutBtn.style.opacity = currentZoomDays >= MAX_ZOOM_DAYS ? '0.5' : '1';
    }
}

// Keyboard shortcuts for zoom
document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === '=') {
        e.preventDefault();
        zoomIn();
    } else if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault();
        zoomOut();
    }
});

// View mode switching between timeline and standard calendar
function setViewMode(mode) {
    fullcalendarCurrentViewMode = mode;
    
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
        if (fullcalendarPilotsData.length > 0) {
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

// Standard calendar implementation 
let standardCalendarDate = new Date();
let currentCalendarView = 'month'; // 'month', 'quarter', 'year'

function initializeStandardCalendar() {
    const calendarContainer = document.getElementById('standard-calendar');
    if (!calendarContainer) {
        console.error('Standard calendar container not found');
        return;
    }
    
    console.log('Initializing standard calendar view...');
    
    standardCalendarDate = new Date(); // Reset to current month
    currentCalendarView = 'month';
    
    calendarContainer.innerHTML = `
        <div style="background: var(--glass-bg); border-radius: 16px; padding: 1.5rem; border: 1px solid var(--glass-border);">
            <!-- Calendar View Controls -->
            <div style="display: flex; justify-content: center; gap: 0.5rem; margin-bottom: 1rem; flex-wrap: wrap;">
                <button id="cal-month-btn" class="view-btn active" style="padding: 0.5rem 1rem; font-size: 12px;" onclick="setCalendarView('month')">
                    <i class="fas fa-calendar me-1"></i>Month
                </button>
                <button id="cal-quarter-btn" class="view-btn" style="padding: 0.5rem 1rem; font-size: 12px;" onclick="setCalendarView('quarter')">
                    <i class="fas fa-calendar-week me-1"></i>Quarter
                </button>
                <button id="cal-year-btn" class="view-btn" style="padding: 0.5rem 1rem; font-size: 12px;" onclick="setCalendarView('year')">
                    <i class="fas fa-calendar-alt me-1"></i>Year
                </button>
            </div>
            
            <!-- Navigation Controls -->
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <button id="cal-prev-btn" class="view-btn" style="padding: 0.5rem 1rem;" onclick="navigateCalendar(-1)">
                    <i class="fas fa-chevron-left"></i>
                </button>
                <h4 style="color: #e2e8f0; text-align: center; margin: 0;">
                    <i class="fas fa-calendar-alt me-2"></i><span id="calendar-period-display"></span>
                </h4>
                <button id="cal-next-btn" class="view-btn" style="padding: 0.5rem 1rem;" onclick="navigateCalendar(1)">
                    <i class="fas fa-chevron-right"></i>
                </button>
            </div>
            
            <!-- Today Button -->
            <div style="text-align: center; margin-bottom: 1rem;">
                <button class="view-btn" style="padding: 0.25rem 0.75rem; font-size: 12px;" onclick="goToToday()">
                    <i class="fas fa-calendar-day me-1"></i>Today
                </button>
            </div>
            
            <!-- Calendar Content -->
            <div id="calendar-content">
                <!-- Calendar will be populated here -->
            </div>
            
            <!-- Role Legend -->
            <div style="margin-top: 1rem; font-size: 12px; color: #94a3b8; text-align: center;">
                <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: center;">
                    ${Object.entries(ROLE_NAMES).map(([code, name]) => {
                        const color = ROLE_COLORS[code];
                        return `<span style="background: ${color.bg}; color: ${color.text}; padding: 2px 6px; border-radius: 3px; font-size: 10px;">${name}</span>`;
                    }).join('')}
                </div>
            </div>
        </div>
    `;
    
    // Generate calendar grid
    generateCalendarView();
}

// Set calendar view type
function setCalendarView(viewType) {
    currentCalendarView = viewType;
    
    // Update active button
    document.querySelectorAll('#standard-calendar .view-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(`cal-${viewType}-btn`)?.classList.add('active');
    
    // Reset to appropriate date
    standardCalendarDate = new Date();
    generateCalendarView();
}

// Navigation functions for standard calendar
function navigateCalendar(direction) {
    if (currentCalendarView === 'month') {
        standardCalendarDate.setMonth(standardCalendarDate.getMonth() + direction);
    } else if (currentCalendarView === 'quarter') {
        standardCalendarDate.setMonth(standardCalendarDate.getMonth() + (direction * 3));
    } else if (currentCalendarView === 'year') {
        standardCalendarDate.setFullYear(standardCalendarDate.getFullYear() + direction);
    }
    generateCalendarView();
}

function goToToday() {
    standardCalendarDate = new Date();
    generateCalendarView();
}

// Generate calendar view based on current view type
function generateCalendarView() {
    const calendarContent = document.getElementById('calendar-content');
    const periodDisplay = document.getElementById('calendar-period-display');
    
    if (!calendarContent) {
        console.error('Calendar content element not found');
        return;
    }
    
    console.log(`Generating ${currentCalendarView} calendar view with pilot data:`, fullcalendarPilotsData.length, 'pilots');
    
    if (currentCalendarView === 'month') {
        generateMonthView(calendarContent, periodDisplay);
    } else if (currentCalendarView === 'quarter') {
        generateQuarterView(calendarContent, periodDisplay);
    } else if (currentCalendarView === 'year') {
        generateYearView(calendarContent, periodDisplay);
    }
}

// Generate month view
function generateMonthView(container, periodDisplay) {
    const currentMonth = standardCalendarDate.getMonth();
    const currentYear = standardCalendarDate.getFullYear();
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    // Update period display
    if (periodDisplay) {
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                           'July', 'August', 'September', 'October', 'November', 'December'];
        periodDisplay.textContent = `${monthNames[currentMonth]} ${currentYear}`;
    }
    
    // Create month grid
    container.innerHTML = `
        <div id="calendar-grid" style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 1px; background: rgba(255,255,255,0.1); border-radius: 8px; overflow: hidden;">
        </div>
    `;
    
    const calendarGrid = document.getElementById('calendar-grid');
    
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
    
    generateDaysForMonth(calendarGrid, currentYear, currentMonth, daysInMonth);
}

// Generate quarter view (3 months side by side)
function generateQuarterView(container, periodDisplay) {
    const currentYear = standardCalendarDate.getFullYear();
    const currentQuarter = Math.floor(standardCalendarDate.getMonth() / 3);
    const startMonth = currentQuarter * 3;
    
    // Update period display
    if (periodDisplay) {
        const quarterNames = ['Q1', 'Q2', 'Q3', 'Q4'];
        periodDisplay.textContent = `${quarterNames[currentQuarter]} ${currentYear}`;
    }
    
    container.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem;">
            ${[0, 1, 2].map(offset => {
                const monthIndex = startMonth + offset;
                const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                return `
                    <div style="background: rgba(255,255,255,0.05); border-radius: 8px; padding: 0.75rem;">
                        <h5 style="color: #e2e8f0; text-align: center; margin-bottom: 0.5rem; font-size: 14px;">${monthNames[monthIndex]}</h5>
                        <div id="quarter-month-${offset}" style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 1px; background: rgba(255,255,255,0.1); border-radius: 4px; overflow: hidden;">
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
    
    // Generate each month in the quarter
    for (let i = 0; i < 3; i++) {
        const monthIndex = startMonth + i;
        const monthGrid = document.getElementById(`quarter-month-${i}`);
        if (monthGrid) {
            generateMiniMonth(monthGrid, currentYear, monthIndex);
        }
    }
}

// Generate year view (12 months in a grid)
function generateYearView(container, periodDisplay) {
    const currentYear = standardCalendarDate.getFullYear();
    
    // Update period display
    if (periodDisplay) {
        periodDisplay.textContent = `${currentYear}`;
    }
    
    container.innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem;">
            ${[...Array(12)].map((_, monthIndex) => {
                const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                return `
                    <div style="background: rgba(255,255,255,0.05); border-radius: 8px; padding: 0.5rem;">
                        <h6 style="color: #e2e8f0; text-align: center; margin-bottom: 0.5rem; font-size: 12px;">${monthNames[monthIndex]}</h6>
                        <div id="year-month-${monthIndex}" style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 1px; background: rgba(255,255,255,0.1); border-radius: 4px; overflow: hidden;">
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
    
    // Generate each month in the year
    for (let i = 0; i < 12; i++) {
        const monthGrid = document.getElementById(`year-month-${i}`);
        if (monthGrid) {
            generateMiniMonth(monthGrid, currentYear, i);
        }
    }
}

// Generate mini month for quarter/year views
function generateMiniMonth(container, year, month) {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    // Day headers (abbreviated)
    const dayHeaders = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    dayHeaders.forEach(day => {
        const dayHeader = document.createElement('div');
        dayHeader.style.cssText = 'padding: 2px; background: rgba(255,255,255,0.1); color: #94a3b8; font-weight: 500; text-align: center; font-size: 8px;';
        dayHeader.textContent = day;
        container.appendChild(dayHeader);
    });
    
    // Empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.style.cssText = 'padding: 2px; background: rgba(255,255,255,0.02); min-height: 20px;';
        container.appendChild(emptyCell);
    }
    
    generateDaysForMonth(container, year, month, daysInMonth, true);
}

// Generate days for a month (shared by all views)
function generateDaysForMonth(container, year, month, daysInMonth, isMini = false) {
    const today = new Date();
    const isCurrentMonth = (month === today.getMonth() && year === today.getFullYear());
    const todayDate = today.getDate();
    
    for (let day = 1; day <= daysInMonth; day++) {
        const dayCell = document.createElement('div');
        
        // Highlight today
        const isToday = isCurrentMonth && day === todayDate;
        const bgColor = isToday ? 'rgba(96, 165, 250, 0.2)' : 'rgba(255,255,255,0.05)';
        const borderColor = isToday ? 'rgba(96, 165, 250, 0.5)' : 'rgba(255,255,255,0.1)';
        
        if (isMini) {
            // Mini calendar styling
            const miniBgColor = isToday ? 'rgba(96, 165, 250, 0.3)' : 'rgba(255,255,255,0.05)';
            dayCell.style.cssText = `
                padding: 2px; 
                background: ${miniBgColor}; 
                min-height: 20px; 
                border: 1px solid ${borderColor}; 
                display: flex; 
                align-items: center; 
                justify-content: center;
                font-size: 8px;
                color: ${isToday ? '#60a5fa' : '#e2e8f0'};
                font-weight: ${isToday ? '700' : '400'};
                cursor: pointer;
                position: relative;
            `;
            dayCell.textContent = day;
            
            // Add small indicator dots for crew assignments
            const currentDate = new Date(year, month, day);
            const dayOfYear = Math.floor((currentDate - new Date(year, 0, 1)) / (24 * 60 * 60 * 1000));
            
            let hasAssignments = false;
            fullcalendarPilotsData.forEach(pilot => {
                const scheduleCode = pilot.schedule[dayOfYear];
                if (scheduleCode && scheduleCode !== '') {
                    hasAssignments = true;
                }
            });
            
            if (hasAssignments) {
                const indicator = document.createElement('div');
                indicator.style.cssText = `
                    position: absolute;
                    bottom: 1px;
                    right: 1px;
                    width: 3px;
                    height: 3px;
                    background: #60a5fa;
                    border-radius: 50%;
                `;
                dayCell.appendChild(indicator);
            }
        } else {
            // Full calendar styling
            dayCell.style.cssText = `
                padding: 0.5rem; 
                background: ${bgColor}; 
                min-height: 80px; 
                border: 1px solid ${borderColor}; 
                position: relative; 
                cursor: pointer; 
                transition: all 0.2s ease;
            `;
            
            // Day number
            const dayNumber = document.createElement('div');
            const dayNumberColor = isToday ? '#60a5fa' : '#e2e8f0';
            dayNumber.style.cssText = `
                color: ${dayNumberColor}; 
                font-weight: ${isToday ? '700' : '500'}; 
                margin-bottom: 0.25rem; 
                font-size: 12px;
            `;
            dayNumber.textContent = day;
            dayCell.appendChild(dayNumber);
            
            // Add crew assignments for this day
            const currentDate = new Date(year, month, day);
            const dayOfYear = Math.floor((currentDate - new Date(year, 0, 1)) / (24 * 60 * 60 * 1000));
            
            fullcalendarPilotsData.forEach(pilot => {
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
                        cursor: pointer;
                    `;
                    assignmentDiv.textContent = `${pilot.name.split(' ')[0]}: ${roleName}`;
                    assignmentDiv.title = `${pilot.name}: ${roleName}`;
                    dayCell.appendChild(assignmentDiv);
                }
            });
            
            // Add hover effect for full view
            dayCell.addEventListener('mouseenter', function() {
                if (!isToday) {
                    this.style.background = 'rgba(255,255,255,0.1)';
                }
            });
            
            dayCell.addEventListener('mouseleave', function() {
                if (!isToday) {
                    this.style.background = 'rgba(255,255,255,0.05)';
                }
            });
        }
        
        container.appendChild(dayCell);
    }
    
    console.log(`Calendar ${isMini ? 'mini month' : 'grid'} generated successfully`);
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
    if (!calendar || !fullcalendarPilotsData.length) {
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