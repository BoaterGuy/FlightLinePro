/**
 * Professional Timeline Gantt Chart for Pilot Scheduling
 * Using vis-timeline library (free, no licensing issues)
 */

// Global variables
let timeline = null;
let scheduleData = [];
let filteredCodes = new Set();
let activeFilters = new Set(); // Fix for dropdown filters
let currentView = 'month';
let pilotsData = [];
let crewMetricsVisible = false;

// Duty type configurations
const DUTY_TYPES = {
    'P': { name: 'Pilot in Command', color: '#1e40af', textColor: 'white' },
    'S': { name: 'Second in Command', color: '#3b82f6', textColor: 'white' },
    'H': { name: 'Cabin Server', color: '#ea580c', textColor: 'white' },
    'I': { name: 'Incentive', color: '#059669', textColor: 'white' },
    'T': { name: 'Travel to Training', color: '#7c2d12', textColor: 'white' },
    'R': { name: 'Recurrent', color: '#7c3aed', textColor: 'white' },
    'X': { name: 'Requested Off', color: '#dc2626', textColor: 'white' },
    'V': { name: 'Vacation', color: '#eab308', textColor: 'black' }
};

/**
 * Get training status badge for crew member name display
 */
function getTrainingStatusBadge(member) {
    if (!member) return '';
    
    const trainings = ['135299', '135297', '135293'];
    let worstStatus = null;
    let worstPriority = 0;
    
    // Priority: expired=5, grace-late=4, base-month=3, early-warning=2, grace-early=1, current=0
    const statusPriority = {
        'expired': 5,
        'grace-late': 4,
        'base-month': 3,
        'early-warning': 2,
        'grace-early': 1,
        'current': 0
    };
    
    trainings.forEach(trainingType => {
        const dateField = `training_${trainingType}`;
        if (member[dateField]) {
            const status = calculateTrainingStatus(member[dateField], trainingType);
            const priority = statusPriority[status.status] || 0;
            
            if (priority > worstPriority) {
                worstPriority = priority;
                worstStatus = status;
            }
        }
    });
    
    if (!worstStatus || worstStatus.status === 'current') {
        return '';
    }
    
    const badgeColors = {
        'early-warning': 'bg-info',
        'grace-early': 'bg-success',
        'base-month': 'bg-warning text-dark',
        'grace-late': 'bg-danger',
        'expired': 'bg-dark'
    };
    
    const badgeText = {
        'early-warning': '39d',
        'grace-early': 'GE',
        'base-month': 'BM',
        'grace-late': 'GL',
        'expired': 'EXP'
    };
    
    return `<span class="badge ${badgeColors[worstStatus.status]} ms-2" style="font-size: 0.6rem; padding: 0.2rem 0.4rem;" title="${worstStatus.statusText}">${badgeText[worstStatus.status]}</span>`;
}

/**
 * Calculate training status and next due date (for timeline badges)
 */
function calculateTrainingStatus(completedDate, trainingType) {
    if (!completedDate) {
        return { status: 'not-completed' };
    }
    
    const completed = new Date(completedDate);
    const today = new Date();
    
    const validityMonths = { '135299': 12, '135297': 6, '135293': 12 };
    const validity = validityMonths[trainingType] || 12;
    
    const baseExpiration = new Date(completed.getFullYear(), completed.getMonth() + validity + 1, 0);
    const graceEarly = new Date(baseExpiration.getFullYear(), baseExpiration.getMonth() - 1, 1);
    const graceLate = new Date(baseExpiration.getFullYear(), baseExpiration.getMonth() + 2, 0);
    const earlyWarning = new Date(baseExpiration);
    earlyWarning.setDate(earlyWarning.getDate() - 39);
    
    if (today < earlyWarning) {
        return { status: 'current' };
    } else if (today >= earlyWarning && today < graceEarly) {
        return { status: 'early-warning' };
    } else if (today >= graceEarly && today < baseExpiration) {
        return { status: 'grace-early' };
    } else if (today.getFullYear() === baseExpiration.getFullYear() && today.getMonth() === baseExpiration.getMonth()) {
        return { status: 'base-month' };
    } else if (today > baseExpiration && today <= graceLate) {
        return { status: 'grace-late' };
    } else {
        return { status: 'expired' };
    }
}

/**
 * Initialize the timeline gantt chart
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing Timeline Gantt Chart...');
    
    // Initialize filter badges
    initializeFilters();
    
    // Load data and initialize chart
    loadScheduleData();
});

/**
 * Initialize dropdown filters based on actual HTML structure
 */
function initializeFilters() {
    try {
        const filterDropdownMenu = document.getElementById('filterDropdownMenu');
        
        if (!filterDropdownMenu) {
            console.warn('Filter dropdown menu not found');
            return;
        }
        
        if (!DUTY_TYPES || typeof DUTY_TYPES !== 'object') {
            console.error('DUTY_TYPES not defined or invalid');
            return;
        }
        
        // Clear existing items
        filterDropdownMenu.innerHTML = '';
        
        // Create dropdown items for each duty type
        Object.entries(DUTY_TYPES).forEach(([code, config]) => {
            if (!config) return;
            
            const listItem = document.createElement('li');
            const link = document.createElement('a');
            link.className = 'dropdown-item d-flex align-items-center';
            link.href = '#';
            link.innerHTML = `
                <span class="duty-indicator duty-${code} me-2" style="background-color: ${config.color}; color: ${config.textColor}; padding: 2px 6px; border-radius: 3px; font-size: 0.7rem;">${code}</span>
                ${config.name}
            `;
            
            link.addEventListener('click', (e) => {
                e.preventDefault();
                toggleFilter(code, link);
            });
            
            listItem.appendChild(link);
            filterDropdownMenu.appendChild(listItem);
        });
        
        console.log('Filters initialized successfully');
    } catch (error) {
        console.error('Error initializing filters:', error);
    }
}

/**
 * Toggle code filter for dropdown system
 */
function toggleFilter(code, element) {
    try {
        if (activeFilters.has(code)) {
            activeFilters.delete(code);
            element.classList.remove('active');
        } else {
            activeFilters.add(code);
            element.classList.add('active');
        }
        
        updateActiveFiltersDisplay();
        applyFilters();
    } catch (error) {
        console.error('Error toggling filter:', error);
    }
}

/**
 * Clear all active filters
 */
function clearAllFilters() {
    try {
        activeFilters.clear();
        
        // Remove active class from all dropdown items
        const dropdownItems = document.querySelectorAll('#filterDropdownMenu .dropdown-item');
        dropdownItems.forEach(item => item.classList.remove('active'));
        
        updateActiveFiltersDisplay();
        applyFilters();
    } catch (error) {
        console.error('Error clearing filters:', error);
    }
}
        
        if (shouldShow) {
            filteredItems.push(item);
        }
    });
    
    // Update timeline with filtered items
    const filteredDataset = new vis.DataSet(filteredItems);
    timeline.setItems(filteredDataset);
    
    showToast(`Showing ${filteredItems.length} assignments`, 'info');
}

/**
 * Load schedule data from API
 */
async function loadScheduleData() {
    showLoading(true);
    
    try {
        console.log('📊 Loading schedule data...');
        
        // Load pilots and schedule data in parallel
        const [pilotsResponse, scheduleResponse] = await Promise.all([
            fetch('/api/pilots'),
            fetch('/api/gantt-schedule')
        ]);
        
        pilotsData = await pilotsResponse.json();
        scheduleData = await scheduleResponse.json();
        
        console.log(`✅ Loaded ${pilotsData.length} pilots and ${scheduleData.length} assignments`);
        
        // Initialize timeline
        initializeTimeline();
        
        // Update crew metrics overview
        updateCrewMetricsOverview();
        
        // Populate pilot dropdown
        populatePilotDropdown();
        
    } catch (error) {
        console.error('❌ Error loading data:', error);
        showToast('Error loading schedule data', 'error');
    } finally {
        showLoading(false);
    }
}

/**
 * Initialize timeline chart
 */
function initializeTimeline() {
    const container = document.getElementById('timelineContainer');
    
    // Filter to only ACTIVE pilots who have schedule assignments AND are set to view in schedule
    const pilotsWithSchedules = Array.isArray(pilotsData) ? pilotsData.filter(pilot => {
        if (!pilot || !pilot.id) return false;
        
        // Check if pilot is active
        if (pilot.status !== 'active') return false;
        
        // Check if pilot is set to view in schedule (default to true if not set)
        if (pilot.view_in_schedule === false) return false;
        
        // Check if pilot has any schedule assignments
        if (!Array.isArray(scheduleData)) return false;
        const hasAssignments = scheduleData.some(assignment => 
            assignment && assignment.pilotId === pilot.id
        );
        return hasAssignments;
    }) : [];
    
    // Create groups (only active pilots with schedules) with error handling
    let groups;
    try {
        const groupsData = pilotsWithSchedules.map(pilot => {
            if (!pilot || !pilot.id) return null;
            
            const displayName = pilot.first_name && pilot.last_name ? 
                `${pilot.first_name} ${pilot.last_name}` : 
                pilot.username || `Pilot ${pilot.id}`;
                
            return {
                id: pilot.id,
                content: `<div style="font-weight: 500; color: #e2e8f0;">${displayName}</div>`,
                title: `${displayName} - ${pilot.email || 'No email'} (${pilot.pilot_position || 'Pilot'})`
            };
        }).filter(group => group !== null);
        
        groups = new vis.DataSet(groupsData);
    } catch (error) {
        console.error('Error creating timeline groups:', error);
        groups = new vis.DataSet([]);
    }
    
    // Create items (assignments) with error handling - adjust for database field names
    let items;
    try {
        const validScheduleData = Array.isArray(scheduleData) ? scheduleData.filter(assignment => 
            assignment && (assignment.blockId || assignment.block_id) && assignment.pilotId
        ) : [];
        
        const itemsData = validScheduleData.map(assignment => {
            const dutyCode = assignment.code || assignment.duty_code || 'P';
            const dutyType = DUTY_TYPES[dutyCode] || { color: '#6b7280', textColor: 'white' };
            
            // Ensure dates are properly formatted with fallback
            let startDate, endDate;
            try {
                startDate = new Date(assignment.startDate || assignment.start_date || Date.now());
                endDate = new Date(assignment.endDate || assignment.end_date || Date.now());
            } catch (dateError) {
                console.warn('Invalid date in assignment:', assignment);
                startDate = new Date();
                endDate = new Date();
            }
            
            // Add one day to end date to make it inclusive (vis-timeline uses exclusive end dates)
            const inclusiveEndDate = new Date(endDate);
            inclusiveEndDate.setDate(inclusiveEndDate.getDate() + 1);
            
            return {
                id: assignment.blockId || assignment.block_id || `temp_${Math.random()}`,
                group: assignment.pilotId,
                start: startDate,
                end: inclusiveEndDate,
                content: `<span style="font-weight: 500;">${dutyCode}</span>`,
                title: typeof createTooltipContent === 'function' ? 
                    createTooltipContent(assignment, dutyCode) : 
                    `${dutyCode}: ${startDate.toDateString()} - ${endDate.toDateString()}`,
                style: `background-color: ${dutyType.color}; color: ${dutyType.textColor}; border: 1px solid ${dutyType.color};`,
                duty_code: dutyCode,
                block_id: assignment.blockId || assignment.block_id,
                pilotId: assignment.pilotId,
                flight_number: assignment.flightNumber || assignment.flight_number,
                aircraft_tail: assignment.aircraftTail || assignment.aircraft_tail,
                notes: assignment.notes || ''
            };
        });
        
        items = new vis.DataSet(itemsData);
    } catch (error) {
        console.error('Error creating timeline items:', error);
        items = new vis.DataSet([]);
    }
    
    // Timeline options with enhanced header formatting and selective overlap prevention
    const options = {
        groupOrder: 'id',
        editable: {
            add: true,
            updateTime: true,
            updateGroup: true,
            remove: true
        },
        groupEditable: true,
        selectable: true,
        multiselect: false,
        stack: false,
        showCurrentTime: true,
        zoomMin: 1000 * 60 * 60 * 24,     // 1 day
        zoomMax: 1000 * 60 * 60 * 24 * 365, // 1 year
        orientation: 'top',
        margin: {
            item: 10,
            axis: 5
        },
        timeAxis: {
            scale: 'day',
            step: 1
        },
        format: {
            minorLabels: {
                millisecond: 'SSS',
                second: 's',
                minute: 'HH:mm',
                hour: 'HH:mm',
                weekday: 'ddd D',
                day: 'D',
                week: 'w',
                month: 'MMM',
                year: 'YYYY'
            },
            majorLabels: {
                millisecond: 'HH:mm:ss',
                second: 'D MMMM HH:mm',
                minute: 'ddd D MMMM',
                hour: 'ddd D MMMM',
                weekday: 'MMMM YYYY',
                day: 'MMMM YYYY',
                week: 'MMMM YYYY',
                month: 'YYYY',
                year: ''
            }
        },
        // Selective overlap prevention for critical duty codes - consolidated approach
        onMoving: function(item, callback) {
            const overlappingItem = checkCriticalCodeOverlap(item, items.get());
            if (overlappingItem) {
                // Only show warning on first violation in a drag sequence
                showOverlapWarning(item, overlappingItem);
                callback(null); // Prevent the move
            } else {
                callback(item); // Allow the move
            }
        },
        onUpdate: function(item, callback) {
            const overlappingItem = checkCriticalCodeOverlap(item, items.get());
            if (overlappingItem) {
                // Suppress warnings on update events - user already saw warning during move
                callback(null); // Prevent the update
            } else {
                callback(item); // Allow the update
            }
        },
        onAdd: function(item, callback) {
            const overlappingItem = checkCriticalCodeOverlap(item, items.get());
            if (overlappingItem) {
                showOverlapWarning(item, overlappingItem);
                callback(null); // Prevent the add
            } else {
                callback(item); // Allow the add
            }
        }
    };
    
    // Create timeline instance with error handling
    try {
        if (!container) {
            throw new Error('Timeline container not found');
        }
        timeline = new vis.Timeline(container, items, groups, options);
        console.log('Timeline initialized successfully');
    } catch (error) {
        console.error('Error creating timeline:', error);
        // Show error message to user
        if (container) {
            container.innerHTML = `
                <div class="alert alert-danger">
                    <h5>Timeline Loading Error</h5>
                    <p>Unable to load the timeline chart. Please refresh the page or contact support.</p>
                    <small>Error: ${error.message}</small>
                </div>
            `;
        }
        return;
    }
    
    // Set dynamic height based on number of active pilots with schedules
    adjustTimelineHeight(pilotsWithSchedules);
    
    // Set initial view
    setTimelineView(currentView);
    
    // Event handlers
    setupEventHandlers();
    
    // Create debounced customization function to prevent excessive updates
    let customizationTimeout = null;
    const debouncedCustomization = () => {
        if (customizationTimeout) clearTimeout(customizationTimeout);
        customizationTimeout = setTimeout(() => {
            customizeTimelineHeaders();
            addWeekendStyling();
            addWeekendColumnIndicators();
        }, 1000);
    };

    // Add only essential timeline event listeners for dynamic updates
    timeline.on('rangechange', debouncedCustomization);
    
    // Add weekend styling and custom headers after timeline is rendered
    setTimeout(() => {
        customizeTimelineHeaders();
        addWeekendStyling();
        addWeekendColumnIndicators();
    }, 1000);
    
    console.log('✅ Timeline initialized successfully with selective overlap prevention');
}

/**
 * Adjust timeline container height based on number of active pilots with schedules
 */
function adjustTimelineHeight(activePilots = null) {
    const timelineContainer = document.getElementById('dynamicTimelineContainer');
    if (!timelineContainer) return;
    
    // Use filtered active pilots if provided, otherwise fall back to all pilots data
    const pilotsToCount = activePilots || pilotsData || [];
    
    // Calculate height: base height + (number of pilots * row height) + header space
    const baseHeight = 120; // Header and controls (reduced)
    const rowHeight = 50;   // Height per pilot row (reduced)
    const headerHeight = 70; // Timeline header height (reduced)
    const padding = 30;     // Extra padding (reduced)
    
    const calculatedHeight = baseHeight + (pilotsToCount.length * rowHeight) + headerHeight + padding;
    const minHeight = 350;  // Minimum height (reduced)
    const maxHeight = 650;  // Maximum height (reduced)
    
    const finalHeight = Math.max(minHeight, Math.min(maxHeight, calculatedHeight));
    
    timelineContainer.style.height = `${finalHeight}px`;
    
    console.log(`📏 Timeline height adjusted: ${pilotsToCount.length} active pilots with schedules → ${finalHeight}px`);
}

/**
 * Check for overlaps with specific rules:
 * - P can only overlap with V, X, T, R, I (NOT with P, S, H)
 * - S can only overlap with V, X, T, R, I (NOT with P, S, H) 
 * - H can only overlap with V, X, T, R, I (NOT with P, S, H)
 * - V, X, T, R, I can overlap with anything
 */
function checkCriticalCodeOverlap(movingItem, allItems) {
    // Get the duty code of the moving item
    const movingCode = movingItem.duty_code || movingItem.content?.replace(/<[^>]*>/g, '').trim();
    
    // Define overlap rules: what each code CANNOT overlap with
    const OVERLAP_RESTRICTIONS = {
        'P': ['P', 'S', 'H'],  // P cannot overlap with P, S, H
        'S': ['P', 'S', 'H'],  // S cannot overlap with P, S, H
        'H': ['P', 'S', 'H']   // H cannot overlap with P, S, H
        // V, X, T, R, I have no restrictions (can overlap with anything)
    };
    
    // If moving code has no restrictions, allow all overlaps
    const restrictedCodes = OVERLAP_RESTRICTIONS[movingCode];
    if (!restrictedCodes) {
        return null; // No restrictions, allow overlap
    }
    
    // Check for overlaps with restricted codes
    for (const existingItem of allItems) {
        // Skip checking against itself
        if (existingItem.id === movingItem.id) continue;
        
        // Skip if not in the same group (pilot)
        if (existingItem.group !== movingItem.group) continue;
        
        const existingCode = existingItem.duty_code || existingItem.content?.replace(/<[^>]*>/g, '').trim();
        
        // Check if this existing code is restricted for the moving code
        if (!restrictedCodes.includes(existingCode)) {
            continue; // This overlap is allowed
        }
        
        // Check for time overlap
        const movingStart = new Date(movingItem.start);
        const movingEnd = new Date(movingItem.end);
        const existingStart = new Date(existingItem.start);
        const existingEnd = new Date(existingItem.end);
        
        // Check if time ranges overlap
        if (movingStart < existingEnd && movingEnd > existingStart) {
            return existingItem; // Return the overlapping item
        }
    }
    
    return null; // No restricted overlap found
}

// Global overlap warning throttling
let lastOverlapWarning = 0;
let isOverlapWarningActive = false;

/**
 * Show overlap warning message with aggressive throttling
 */
function showOverlapWarning(movingItem, overlappingItem) {
    const now = Date.now();
    
    // Extremely aggressive throttling for overlap warnings
    if (isOverlapWarningActive || (now - lastOverlapWarning) < 2000) {
        return; // Ignore duplicate warnings within 2 seconds
    }
    
    isOverlapWarningActive = true;
    lastOverlapWarning = now;
    
    const movingCode = movingItem.duty_code || movingItem.content?.replace(/<[^>]*>/g, '').trim();
    const overlappingCode = overlappingItem.duty_code || overlappingItem.content?.replace(/<[^>]*>/g, '').trim();
    
    const movingDuty = DUTY_TYPES[movingCode]?.name || movingCode;
    const overlappingDuty = DUTY_TYPES[overlappingCode]?.name || overlappingCode;
    
    showToast(
        `Cannot overlap critical duty codes! ${movingDuty} (${movingCode}) cannot overlap with ${overlappingDuty} (${overlappingCode}).`,
        'error'
    );
    
    // Reset warning state after 2.5 seconds
    setTimeout(() => {
        isOverlapWarningActive = false;
    }, 2500);
}

// State tracking for editing
let isEditing = false;
let currentlyEditingItem = null;
let customTooltip = null;

/**
 * Setup timeline event handlers
 */
function setupEventHandlers() {
    // Track editing states first
    timeline.on('itemMoving', function(properties) {
        if (properties && properties.item) {
            isEditing = true;
            currentlyEditingItem = properties.item;
            hideTooltipForItem(properties.item); // Hide only for this specific item
            
            // Highlight the active row
            try {
                const item = timeline.itemsData.get(properties.item);
                if (item && item.group) {
                    highlightActiveRow(item.group);
                }
            } catch (error) {
                console.warn('Error highlighting row during item move:', error);
            }
        }
    });
    
    timeline.on('itemResizing', function(properties) {
        if (properties && properties.item) {
            isEditing = true;
            currentlyEditingItem = properties.item;
            hideTooltipForItem(properties.item); // Hide only for this specific item
            
            // Highlight the active row
            try {
                const item = timeline.itemsData.get(properties.item);
                if (item && item.group) {
                    highlightActiveRow(item.group);
                }
            } catch (error) {
                console.warn('Error highlighting row during item resize:', error);
            }
        }
    });
    
    // Handle cross-row drag and drop
    timeline.on('itemMoving', function(properties) {
        if (properties && properties.item) {
            const item = timeline.itemsData.get(properties.item);
            const originalGroup = item.group;
            const newGroup = properties.group;
            
            // Check if item is being moved to a different row
            if (originalGroup !== newGroup && newGroup !== undefined) {
                // Show visual feedback for cross-row move
                highlightTargetRow(newGroup);
                
                // Store drag info for confirmation
                draggedItem = {
                    id: properties.item,
                    originalGroup: originalGroup,
                    targetGroup: newGroup,
                    item: item
                };
            }
        }
    });

    // End editing state and handle cross-row moves
    timeline.on('changed', function(properties) {
        if (properties && properties.items && Array.isArray(properties.items) && properties.items.length > 0) {
            // Check if this was a cross-row move
            if (draggedItem && properties.items.includes(draggedItem.id)) {
                const currentItem = timeline.itemsData.get(draggedItem.id);
                
                // If group actually changed, show confirmation
                if (currentItem.group !== draggedItem.originalGroup) {
                    showCrossRowMoveConfirmation(draggedItem);
                    return; // Don't update database yet, wait for confirmation
                }
                
                draggedItem = null; // Reset if no actual group change
            }
            
            // Update database for normal moves
            properties.items.forEach(itemId => {
                if (itemId && (!draggedItem || itemId !== draggedItem.id)) {
                    updateAssignmentInDatabase(itemId);
                }
            });
            
            // Reset editing state after a short delay
            setTimeout(() => {
                isEditing = false;
                currentlyEditingItem = null;
                clearRowHighlight();
                clearTargetRowHighlight();
                
                // Re-enable tooltips for all items
                const timelineContainer = document.getElementById('timelineContainer');
                if (timelineContainer) {
                    timelineContainer.style.removeProperty('--tooltip-display');
                    timelineContainer.removeAttribute('data-hide-tooltip-for');
                }
                
                // Remove temp-hidden and force-hidden classes from tooltips
                const nativeTooltips = document.querySelectorAll('.vis-tooltip.force-hidden, .vis-tooltip.temp-hidden');
                nativeTooltips.forEach(tooltip => {
                    tooltip.classList.remove('force-hidden', 'temp-hidden');
                    tooltip.style.removeProperty('display');
                    tooltip.style.removeProperty('visibility');
                    tooltip.style.removeProperty('opacity');
                });
            }, 300);
        }
    });
    
    // Hide tooltip only for the specific item being clicked
    timeline.on('mouseDown', function(properties) {
        if (properties && properties.item) {
            hideTooltipForItem(properties.item);
        }
    });
    
    // Hide tooltip only for selected item
    timeline.on('select', function(properties) {
        if (properties && properties.items && Array.isArray(properties.items) && properties.items.length > 0) {
            properties.items.forEach(itemId => {
                hideTooltipForItem(itemId);
            });
        }
    });
    
    // Smart hover handling - hide only for the item being edited
    timeline.on('itemover', function(properties) {
        if (isEditing && properties.item === currentlyEditingItem) {
            // Hide tooltip only for the item currently being edited
            hideTooltipForItem(properties.item);
            return;
        }
        // Allow tooltips for all other items, even during editing
    });
    
    timeline.on('itemout', function(properties) {
        if (!isEditing) {
            clearRowHighlight();
        }
    });
    
    // Item double-click for editing
    timeline.on('doubleClick', function(properties) {
        if (properties.item) {
            editAssignment(properties.item);
        } else if (properties.group !== undefined) {
            showAddAssignmentModal(properties.group, properties.time);
        }
    });
    
    // Context menu
    timeline.on('contextmenu', function(properties) {
        properties.event.preventDefault();
        showEnhancedContextMenu(properties.event, properties);
    });
}

// Enhanced toast debouncing system to prevent spam
let lastToastMessage = '';
let lastToastTime = 0;
let toastTimeoutId = null;
let isToastActive = false;

/**
 * Show toast notification with aggressive debouncing for overlaps
 */
function showToast(message, type = 'info') {
    const now = Date.now();
    
    // For overlap error messages, use aggressive debouncing
    if (type === 'error' && message.includes('overlap')) {
        // If same overlap message within 3 seconds, ignore completely
        if (message === lastToastMessage && (now - lastToastTime) < 3000) {
            return;
        }
        
        // If any toast is currently active for overlaps, ignore new ones
        if (isToastActive && (now - lastToastTime) < 1500) {
            return;
        }
    } else {
        // For other messages, use standard debouncing
        if (message === lastToastMessage && (now - lastToastTime) < 2000) {
            return;
        }
    }
    
    // Clear any existing timeout
    if (toastTimeoutId) {
        clearTimeout(toastTimeoutId);
    }
    
    lastToastMessage = message;
    lastToastTime = now;
    isToastActive = true;
    
    // Remove existing toasts immediately
    const existingToasts = document.querySelectorAll('.toast-notification');
    existingToasts.forEach(toast => {
        toast.remove();
    });
    
    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <span class="toast-icon">${type === 'error' ? '⚠️' : type === 'success' ? '✅' : 'ℹ️'}</span>
            <span class="toast-message">${message}</span>
        </div>
    `;
    
    // Add styles
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'error' ? '#dc2626' : type === 'success' ? '#16a34a' : '#2563eb'};
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
        z-index: 10000;
        max-width: 400px;
        font-size: 14px;
        animation: slideIn 0.3s ease-out;
    `;
    
    // Add animation styles if not already present
    if (!document.querySelector('#toast-styles')) {
        const style = document.createElement('style');
        style.id = 'toast-styles';
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
            .toast-content {
                display: flex;
                align-items: center;
                gap: 8px;
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(toast);
    
    // Auto-remove with longer delay for error messages
    const displayTime = type === 'error' ? 3000 : 2500;
    toastTimeoutId = setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => {
            toast.remove();
            isToastActive = false; // Reset active state when toast is removed
        }, 300);
    }, displayTime);
}

/**
 * Show context menu with assignment options
 */
function showContextMenu(event, properties) {
    // Remove any existing context menu
    removeContextMenu();
    
    if (!properties.item) {
        return; // Only show context menu for items
    }
    
    const item = timeline.itemsData.get(properties.item);
    if (!item) return;
    
    const menu = document.createElement('div');
    menu.id = 'timeline-context-menu';
    menu.style.cssText = `
        position: fixed;
        left: ${event.clientX}px;
        top: ${event.clientY}px;
        background: rgba(30, 30, 30, 0.95);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 8px;
        padding: 8px 0;
        z-index: 10000;
        min-width: 200px;
        backdrop-filter: blur(10px);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        font-family: 'Inter', sans-serif;
    `;
    
    const menuItems = [
        { text: 'Change to P - PIC', role: 'P', icon: '👨‍✈️', color: '#3b82f6' },
        { text: 'Change to S - SIC', role: 'S', icon: '👨‍💼', color: '#06b6d4' },
        { text: 'Change to H - Cabin Server', role: 'H', icon: '👨‍🍳', color: '#f97316' },
        { text: 'Change to V - Vacation', role: 'V', icon: '🏖️', color: '#eab308' },
        { text: 'Change to X - Requested Off', role: 'X', icon: '🏠', color: '#dc2626' },
        { text: 'Change to R - Recurrent', role: 'R', icon: '🎓', color: '#7c3aed' },
        { text: 'Change to T - Training', role: 'T', icon: '📚', color: '#059669' },
        { text: 'Change to I - Incentive', role: 'I', icon: '💰', color: '#059669' },
        { text: '---' },
        { text: 'Delete Assignment', action: 'delete', icon: '🗑️', color: '#dc2626' }
    ];
    
    menuItems.forEach(menuItem => {
        if (menuItem.text === '---') {
            const separator = document.createElement('div');
            separator.style.cssText = 'height: 1px; background: rgba(255, 255, 255, 0.1); margin: 4px 0;';
            menu.appendChild(separator);
        } else {
            const menuElement = document.createElement('div');
            menuElement.style.cssText = `
                padding: 10px 16px;
                cursor: pointer;
                color: #e2e8f0;
                font-size: 14px;
                display: flex;
                align-items: center;
                gap: 10px;
                transition: background 0.2s;
            `;
            menuElement.innerHTML = `<span style="font-size: 16px;">${menuItem.icon}</span><span>${menuItem.text}</span>`;
            
            menuElement.addEventListener('mouseenter', () => {
                menuElement.style.background = 'rgba(255, 255, 255, 0.1)';
            });
            menuElement.addEventListener('mouseleave', () => {
                menuElement.style.background = 'transparent';
            });
            
            menuElement.addEventListener('click', () => {
                if (menuItem.role) {
                    changeAssignmentCode(properties.item, menuItem.role);
                } else if (menuItem.action === 'delete') {
                    deleteAssignment(properties.item);
                }
                removeContextMenu();
            });
            
            menu.appendChild(menuElement);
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

/**
 * Remove context menu
 */
function removeContextMenu() {
    const existingMenu = document.getElementById('timeline-context-menu');
    if (existingMenu) {
        existingMenu.remove();
    }
}

/**
 * Change assignment code/role
 */
function changeAssignmentCode(itemId, newCode) {
    const item = timeline.itemsData.get(itemId);
    if (!item) return;
    
    const dutyType = DUTY_TYPES[newCode];
    if (!dutyType) return;
    
    // Update the item visually
    const updatedItem = {
        ...item,
        content: `<span style="font-weight: 500;">${newCode}</span>`,
        style: `background-color: ${dutyType.color}; color: ${dutyType.textColor}; border: 1px solid ${dutyType.color};`,
        duty_code: newCode,
        title: createTooltipContent({
            ...item,
            duty_code: newCode,
            code: newCode
        }, newCode)
    };
    
    timeline.itemsData.update(updatedItem);
    
    // Update database
    updateAssignmentInDatabase(itemId, {
        duty_code: newCode
    });
    
    showToast(`Assignment changed to ${dutyType.name} (${newCode})`, 'success');
}

/**
 * Delete assignment
 */
function deleteAssignment(itemId) {
    if (confirm('Are you sure you want to delete this assignment?')) {
        timeline.itemsData.remove(itemId);
        
        // Update database
        fetch(`/api/schedule-blocks/${itemId}`, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showToast('Assignment deleted successfully', 'success');
            } else {
                showToast('Error deleting assignment', 'error');
            }
        })
        .catch(error => {
            console.error('Error:', error);
            showToast('Error deleting assignment', 'error');
        });
    }
}

/**
 * Update assignment in database
 */
function updateAssignmentInDatabase(itemId, updates) {
    // Use the existing schedule-blocks endpoint for updates
    fetch(`/api/schedule-blocks/${itemId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(updates)
    })
    .then(response => response.json())
    .then(data => {
        if (!data.success) {
            showToast('Error updating assignment in database', 'error');
            console.error('Database update failed:', data);
        }
    })
    .catch(error => {
        console.error('Error updating database:', error);
        showToast('Error updating assignment', 'error');
    });
}

// Global clipboard for copy/paste operations
let clipboard = null;
let draggedItem = null;

/**
 * Create new assignment/dataline
 */
function createNewAssignment(groupId, startDate, dutyCode = 'P') {
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1); // Default 1-day assignment
    
    const newItem = {
        id: 'temp_' + Date.now(),
        content: `<span style="font-weight: 500;">${dutyCode}</span>`,
        start: startDate,
        end: endDate,
        group: groupId,
        duty_code: dutyCode,
        editable: true,
        style: `background-color: ${DUTY_TYPES[dutyCode].color}; color: ${DUTY_TYPES[dutyCode].textColor}; border: 1px solid ${DUTY_TYPES[dutyCode].color};`,
        title: `${DUTY_TYPES[dutyCode].name}<br>${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`
    };
    
    // Check for overlaps before adding
    const overlappingItem = checkCriticalCodeOverlap(newItem, timeline.itemsData.get());
    if (overlappingItem) {
        showOverlapWarning(newItem, overlappingItem);
        return;
    }
    
    // Add to timeline
    timeline.itemsData.add(newItem);
    
    // Save to database
    saveNewAssignmentToDatabase(newItem, groupId);
    
    showToast(`New ${DUTY_TYPES[dutyCode].name} assignment created`, 'success');
}

/**
 * Copy assignment to clipboard
 */
function copyAssignment(itemId) {
    const item = timeline.itemsData.get(itemId);
    if (!item) return;
    
    clipboard = {
        content: item.content,
        duty_code: item.duty_code,
        duration: new Date(item.end) - new Date(item.start),
        style: item.style,
        title: item.title
    };
    
    showToast('Assignment copied to clipboard', 'success');
}

/**
 * Paste assignment from clipboard
 */
function pasteAssignment(groupId, startDate) {
    if (!clipboard) {
        showToast('No assignment in clipboard', 'error');
        return;
    }
    
    const endDate = new Date(startDate.getTime() + clipboard.duration);
    
    const newItem = {
        id: 'paste_' + Date.now(),
        content: clipboard.content,
        start: startDate,
        end: endDate,
        group: groupId,
        duty_code: clipboard.duty_code,
        editable: true,
        style: clipboard.style,
        title: clipboard.title
    };
    
    // Check for overlaps before pasting
    const overlappingItem = checkCriticalCodeOverlap(newItem, timeline.itemsData.get());
    if (overlappingItem) {
        showOverlapWarning(newItem, overlappingItem);
        return;
    }
    
    // Add to timeline
    timeline.itemsData.add(newItem);
    
    // Save to database
    saveNewAssignmentToDatabase(newItem, groupId);
    
    showToast('Assignment pasted successfully', 'success');
}

/**
 * Move assignment to different row
 */
function moveAssignmentToRow(itemId, targetGroupId) {
    const item = timeline.itemsData.get(itemId);
    if (!item) return;
    
    const updatedItem = {
        ...item,
        group: targetGroupId
    };
    
    // Check for overlaps in target row
    const overlappingItem = checkCriticalCodeOverlap(updatedItem, timeline.itemsData.get());
    if (overlappingItem) {
        showOverlapWarning(updatedItem, overlappingItem);
        return;
    }
    
    // Update timeline
    timeline.itemsData.update(updatedItem);
    
    // Update database
    updateAssignmentInDatabase(itemId, { pilot_id: targetGroupId });
    
    const pilotName = timeline.groupsData.get(targetGroupId)?.content || `Pilot ${targetGroupId}`;
    showToast(`Assignment moved to ${pilotName}`, 'success');
}

/**
 * Swap assignments between two rows
 */
function swapAssignments(itemId1, itemId2) {
    const item1 = timeline.itemsData.get(itemId1);
    const item2 = timeline.itemsData.get(itemId2);
    
    if (!item1 || !item2) {
        showToast('Cannot find assignments to swap', 'error');
        return;
    }
    
    // Store original groups
    const originalGroup1 = item1.group;
    const originalGroup2 = item2.group;
    
    // Create swapped items
    const swappedItem1 = { ...item1, group: originalGroup2 };
    const swappedItem2 = { ...item2, group: originalGroup1 };
    
    // Check for overlaps in both target positions
    const overlap1 = checkCriticalCodeOverlap(swappedItem1, timeline.itemsData.get().filter(i => i.id !== itemId1 && i.id !== itemId2));
    const overlap2 = checkCriticalCodeOverlap(swappedItem2, timeline.itemsData.get().filter(i => i.id !== itemId1 && i.id !== itemId2));
    
    if (overlap1) {
        showOverlapWarning(swappedItem1, overlap1);
        return;
    }
    
    if (overlap2) {
        showOverlapWarning(swappedItem2, overlap2);
        return;
    }
    
    // Update timeline
    timeline.itemsData.update([swappedItem1, swappedItem2]);
    
    // Update database
    updateAssignmentInDatabase(itemId1, { pilot_id: originalGroup2 });
    updateAssignmentInDatabase(itemId2, { pilot_id: originalGroup1 });
    
    showToast('Assignments swapped successfully', 'success');
}

/**
 * Save new assignment to database
 */
function saveNewAssignmentToDatabase(item, pilotId) {
    const assignmentData = {
        pilot_id: pilotId,
        start_date: item.start.toISOString().split('T')[0],
        end_date: item.end.toISOString().split('T')[0],
        duty_code: item.duty_code,
        flight_number: item.flight_number || null,
        aircraft_tail: item.aircraft_tail || null,
        notes: item.notes || null
    };
    
    fetch('/api/schedule', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(assignmentData)
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Update the item with the database ID
            const updatedItem = { ...item, id: data.id };
            timeline.itemsData.update(updatedItem);
        } else {
            showToast('Error saving assignment to database', 'error');
            console.error('Database save failed:', data);
        }
    })
    .catch(error => {
        console.error('Error saving to database:', error);
        showToast('Error saving assignment', 'error');
    });
}

/**
 * Enhanced context menu with new features
 */
function showEnhancedContextMenu(event, properties) {
    // Remove any existing context menu
    removeContextMenu();
    
    const menu = document.createElement('div');
    menu.id = 'timeline-context-menu';
    menu.style.cssText = `
        position: fixed;
        left: ${event.clientX}px;
        top: ${event.clientY}px;
        background: rgba(30, 30, 30, 0.95);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 8px;
        padding: 8px 0;
        z-index: 10000;
        min-width: 220px;
        backdrop-filter: blur(10px);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        font-family: 'Inter', sans-serif;
    `;
    
    let menuItems = [];
    
    if (properties.item) {
        // Context menu for existing item
        menuItems = [
            { text: 'Change to P - PIC', role: 'P', icon: '👨‍✈️' },
            { text: 'Change to S - SIC', role: 'S', icon: '👨‍💼' },
            { text: 'Change to H - Cabin Server', role: 'H', icon: '👨‍🍳' },
            { text: 'Change to V - Vacation', role: 'V', icon: '🏖️' },
            { text: 'Change to X - Requested Off', role: 'X', icon: '🏠' },
            { text: 'Change to R - Recurrent', role: 'R', icon: '🎓' },
            { text: 'Change to T - Training', role: 'T', icon: '📚' },
            { text: 'Change to I - Incentive', role: 'I', icon: '💰' },
            { text: '---' },
            { text: 'Copy Assignment', action: 'copy', icon: '📋' },
            { text: 'Move to Row...', action: 'move', icon: '↗️' },
            { text: '---' },
            { text: 'Delete Assignment', action: 'delete', icon: '🗑️' }
        ];
    } else if (properties.group !== undefined) {
        // Context menu for group area (empty space in row)
        menuItems = [
            { text: 'Create New P - PIC', role: 'P', icon: '👨‍✈️', action: 'create' },
            { text: 'Create New S - SIC', role: 'S', icon: '👨‍💼', action: 'create' },
            { text: 'Create New H - Cabin Server', role: 'H', icon: '👨‍🍳', action: 'create' },
            { text: 'Create New V - Vacation', role: 'V', icon: '🏖️', action: 'create' },
            { text: '---' },
            { text: 'Paste Assignment', action: 'paste', icon: '📄', disabled: !clipboard }
        ];
    }
    
    menuItems.forEach(menuItem => {
        if (menuItem.text === '---') {
            const separator = document.createElement('div');
            separator.style.cssText = 'height: 1px; background: rgba(255, 255, 255, 0.1); margin: 4px 0;';
            menu.appendChild(separator);
        } else {
            const menuElement = document.createElement('div');
            const opacity = menuItem.disabled ? '0.5' : '1';
            const cursor = menuItem.disabled ? 'not-allowed' : 'pointer';
            
            menuElement.style.cssText = `
                padding: 10px 16px;
                cursor: ${cursor};
                color: #e2e8f0;
                font-size: 14px;
                display: flex;
                align-items: center;
                gap: 10px;
                transition: background 0.2s;
                opacity: ${opacity};
            `;
            menuElement.innerHTML = `<span style="font-size: 16px;">${menuItem.icon}</span><span>${menuItem.text}</span>`;
            
            if (!menuItem.disabled) {
                menuElement.addEventListener('mouseenter', () => {
                    menuElement.style.background = 'rgba(255, 255, 255, 0.1)';
                });
                menuElement.addEventListener('mouseleave', () => {
                    menuElement.style.background = 'transparent';
                });
                
                menuElement.addEventListener('click', () => {
                    handleMenuAction(menuItem, properties);
                    removeContextMenu();
                });
            }
            
            menu.appendChild(menuElement);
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

/**
 * Handle context menu actions
 */
function handleMenuAction(menuItem, properties) {
    switch (menuItem.action) {
        case 'create':
            createNewAssignment(properties.group, new Date(properties.time), menuItem.role);
            break;
        case 'copy':
            copyAssignment(properties.item);
            break;
        case 'paste':
            pasteAssignment(properties.group, new Date(properties.time));
            break;
        case 'move':
            showMoveToRowDialog(properties.item);
            break;
        case 'delete':
            deleteAssignment(properties.item);
            break;
        default:
            if (menuItem.role) {
                changeAssignmentCode(properties.item, menuItem.role);
            }
    }
}

/**
 * Show dialog to select target row for moving
 */
function showMoveToRowDialog(itemId) {
    const pilots = timeline.groupsData.get();
    const currentItem = timeline.itemsData.get(itemId);
    
    const dialog = document.createElement('div');
    dialog.id = 'move-dialog';
    dialog.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(30, 30, 30, 0.95);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 12px;
        padding: 20px;
        z-index: 10001;
        min-width: 300px;
        backdrop-filter: blur(15px);
        box-shadow: 0 12px 48px rgba(0, 0, 0, 0.4);
        font-family: 'Inter', sans-serif;
        color: #e2e8f0;
    `;
    
    dialog.innerHTML = `
        <h3 style="margin: 0 0 15px 0; color: #3b82f6;">Move Assignment</h3>
        <p style="margin: 0 0 15px 0; opacity: 0.8;">Select target pilot row:</p>
        <div id="pilot-list" style="max-height: 200px; overflow-y: auto;">
            ${pilots.map(pilot => {
                if (pilot.id === currentItem.group) return ''; // Skip current row
                return `
                    <div class="pilot-option" data-pilot-id="${pilot.id}" style="
                        padding: 10px;
                        margin: 5px 0;
                        border: 1px solid rgba(255, 255, 255, 0.1);
                        border-radius: 6px;
                        cursor: pointer;
                        transition: background 0.2s;
                    ">${pilot.content}</div>
                `;
            }).join('')}
        </div>
        <div style="margin-top: 15px; text-align: right;">
            <button id="cancel-move" style="
                background: transparent;
                border: 1px solid rgba(255, 255, 255, 0.3);
                color: #e2e8f0;
                padding: 8px 16px;
                border-radius: 6px;
                cursor: pointer;
                margin-right: 10px;
            ">Cancel</button>
        </div>
    `;
    
    document.body.appendChild(dialog);
    
    // Add event listeners
    dialog.querySelectorAll('.pilot-option').forEach(option => {
        option.addEventListener('mouseenter', () => {
            option.style.background = 'rgba(59, 130, 246, 0.2)';
        });
        option.addEventListener('mouseleave', () => {
            option.style.background = 'transparent';
        });
        option.addEventListener('click', () => {
            const targetPilotId = parseInt(option.dataset.pilotId);
            moveAssignmentToRow(itemId, targetPilotId);
            dialog.remove();
        });
    });
    
    dialog.querySelector('#cancel-move').addEventListener('click', () => {
        dialog.remove();
    });
    
    // Close on outside click
    setTimeout(() => {
        document.addEventListener('click', (e) => {
            if (!dialog.contains(e.target)) {
                dialog.remove();
            }
        }, { once: true });
    }, 100);
}

/**
 * Initialize code filters as dropdown
 */
function initializeCodeFilters() {
    const filterDropdown = document.getElementById('filterDropdownMenu');
    if (!filterDropdown) return;
    
    const codes = ['P', 'S', 'H', 'I', 'T', 'R', 'X', 'V'];
    const codeNames = {
        'P': 'Pilot in Command',
        'S': 'Second in Command', 
        'H': 'Cabin Server',
        'I': 'Incentive',
        'T': 'Training',
        'R': 'Recurrent',
        'X': 'Requested Off',
        'V': 'Vacation'
    };
    
    filterDropdown.innerHTML = '';
    codes.forEach(code => {
        const listItem = document.createElement('li');
        const link = document.createElement('a');
        link.className = 'dropdown-item';
        link.href = '#';
        link.innerHTML = `<span class="duty-${code}" style="display: inline-block; width: 20px; height: 16px; border-radius: 4px; margin-right: 8px; text-align: center; font-size: 0.7rem; line-height: 16px;">${code}</span>${codeNames[code]}`;
        link.addEventListener('click', (e) => {
            e.preventDefault();
            // Simple toggle filter logic
            if (activeFilters.has(code)) {
                activeFilters.delete(code);
            } else {
                activeFilters.add(code);
            }
            link.classList.toggle('active');
            updateActiveFiltersDisplay();
            applyFilters();
        });
        listItem.appendChild(link);
        filterDropdown.appendChild(listItem);
    });
}

/**
 * Update active filters display
 */
function updateActiveFiltersDisplay() {
    const display = document.getElementById('activeFiltersDisplay');
    if (!display) return;
    
    if (!activeFilters || activeFilters.size === 0) {
        display.innerHTML = '';
        return;
    }
    
    const filterText = Array.from(activeFilters).join(', ');
    display.innerHTML = `<i class="fas fa-filter me-1"></i>Active: ${filterText}`;
}

/**
 * Apply active filters to timeline
 */
function applyFilters() {
    if (!timeline || !scheduleData || !Array.isArray(scheduleData)) return;
    
    let filteredData = scheduleData;
    
    // Apply code filters if any are active
    if (activeFilters && activeFilters.size > 0) {
        filteredData = scheduleData.filter(assignment => 
            assignment && assignment.duty_code && activeFilters.has(assignment.duty_code)
        );
    }
    
    try {
        const itemsData = filteredData.map(assignment => {
            if (!assignment || !assignment.id || !assignment.pilotId) {
                console.warn('Invalid assignment data:', assignment);
                return null;
            }
            
            return {
                id: assignment.id,
                group: assignment.pilotId,
                content: `<span class="duty-${assignment.duty_code || 'unknown'}">${assignment.duty_code || '?'}</span>`,
                start: new Date(assignment.start_date || Date.now()),
                end: new Date(assignment.end_date || Date.now()),
                duty_code: assignment.duty_code || 'unknown',
                className: `duty-${assignment.duty_code || 'unknown'}`,
                title: `${assignment.first_name || 'Unknown'} ${assignment.last_name || 'Pilot'}: ${assignment.duty_code || '?'} (${assignment.start_date || 'Unknown'} - ${assignment.end_date || 'Unknown'})`
            };
        }).filter(item => item !== null);
        
        const items = new vis.DataSet(itemsData);
        timeline.setItems(items);
    } catch (error) {
        console.error('Error applying filters:', error);
    }
}

/**
 * Clear all active filters
 */
function clearAllFilters() {
    // Remove active class from all dropdown items
    document.querySelectorAll('.dropdown-item.active').forEach(item => {
        item.classList.remove('active');
    });
    
    // Reset active filters
    if (activeFilters) {
        activeFilters.clear();
    }
    
    // Update display
    updateActiveFiltersDisplay();
    
    // Show all items in timeline
    applyFilters();
    
    console.log('🔄 All filters cleared');
}

/**
 * Placeholder functions for compatibility
 */
function viewAllAssignments(pilotId) {
    showToast('View all assignments feature coming soon', 'info');
}

function editAssignment(itemId) {
    showToast('Edit assignment feature coming soon', 'info');
}

function showAddAssignmentModal(groupId, time) {
    createNewAssignment(groupId, new Date(time));
}

/**
 * Create tooltip content for assignment
 */
function createTooltipContent(assignment, dutyCode) {
    const code = dutyCode || assignment.code || assignment.duty_code;
    const dutyType = DUTY_TYPES[code] || { name: 'Unknown' };
    const startDate = new Date(assignment.startDate).toLocaleDateString();
    const endDate = new Date(assignment.endDate).toLocaleDateString();
    
    let tooltip = `<b>${dutyType.name}</b><br>`;
    tooltip += `${startDate} - ${endDate}<br>`;
    
    const flightNumber = assignment.flightNumber || assignment.flight_number;
    const aircraftTail = assignment.aircraftTail || assignment.aircraft_tail;
    
    if (flightNumber) {
        tooltip += `Flight: ${flightNumber}<br>`;
    }
    
    if (aircraftTail) {
        tooltip += `Aircraft: ${aircraftTail}<br>`;
    }
    
    if (assignment.notes) {
        tooltip += `Notes: ${assignment.notes}`;
    }
    
    return tooltip;
}

/**
 * Set timeline view (month, quarter, year)
 */
function setTimelineView(view) {
    if (!timeline) return;
    
    currentView = view;
    const now = new Date();
    let start, end;
    
    // Update button states
    document.querySelectorAll('.btn-group .btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`view-${view}`).classList.add('active');
    
    switch (view) {
        case 'month':
            start = new Date(now.getFullYear(), now.getMonth(), 1);
            end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
            break;
        case 'quarter':
            const quarter = Math.floor(now.getMonth() / 3);
            start = new Date(now.getFullYear(), quarter * 3, 1);
            end = new Date(now.getFullYear(), quarter * 3 + 3, 0);
            break;
        case 'year':
            start = new Date(now.getFullYear(), 0, 1);
            end = new Date(now.getFullYear(), 11, 31);
            break;
    }
    
    timeline.setWindow(start, end);
    
    // Reapply custom headers and weekend styling after view change
    setTimeout(() => {
        customizeTimelineHeaders();
        addWeekendStyling();
        addWeekendColumnIndicators();
    }, 500);
    
    showToast(`Switched to ${view} view`, 'success');
}

// Old context menu function removed - using the new dynamic one above

/**
 * Hide context menu
 */
function hideContextMenu() {
    document.getElementById('contextMenu').style.display = 'none';
}

/**
 * Show add assignment modal
 */
function showAddAssignmentModal(pilotId = null, date = null) {
    hideContextMenu();
    
    if (pilotId) {
        document.getElementById('assignmentPilot').value = pilotId;
    }
    
    if (date) {
        const dateStr = date.toISOString().split('T')[0];
        document.getElementById('assignmentStartDate').value = dateStr;
        document.getElementById('assignmentEndDate').value = dateStr;
    }
    
    const modal = new bootstrap.Modal(document.getElementById('addAssignmentModal'));
    modal.show();
}

/**
 * Show add pilot modal
 */
function showAddPilotModal() {
    hideContextMenu();
    const modal = new bootstrap.Modal(document.getElementById('addPilotModal'));
    modal.show();
}

/**
 * Save new assignment
 */
async function saveAssignment() {
    const formData = {
        user_id: parseInt(document.getElementById('assignmentPilot').value),
        duty_type: document.getElementById('assignmentCode').value,
        start_date: document.getElementById('assignmentStartDate').value,
        end_date: document.getElementById('assignmentEndDate').value,
        flight_number: document.getElementById('assignmentFlightNumber').value,
        aircraft_tail: document.getElementById('assignmentAircraft').value,
        notes: document.getElementById('assignmentNotes').value
    };
    
    try {
        const response = await fetch('/api/schedule-blocks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToast('Assignment created successfully', 'success');
            bootstrap.Modal.getInstance(document.getElementById('addAssignmentModal')).hide();
            refreshData();
        } else {
            showToast('Failed to create assignment: ' + (result.error || 'Unknown error'), 'error');
        }
        
    } catch (error) {
        console.error('Error creating assignment:', error);
        showToast('Error creating assignment', 'error');
    }
}

/**
 * Save new pilot
 */
async function savePilot() {
    const fullName = document.getElementById('pilotName').value;
    const nameParts = fullName.split(' ');
    
    const formData = {
        username: fullName.replace(/\s+/g, '').toLowerCase(),
        email: document.getElementById('pilotEmail').value,
        first_name: nameParts[0],
        last_name: nameParts.slice(1).join(' '),
        employee_id: document.getElementById('pilotEmployeeId').value,
        pilot_position: document.getElementById('pilotPosition').value,
        base_location: document.getElementById('pilotBaseLocation').value,
        pto_balance: parseInt(document.getElementById('pilotPtoBalance').value) || 30
    };
    
    try {
        const response = await fetch('/api/pilots', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToast('Pilot created successfully', 'success');
            bootstrap.Modal.getInstance(document.getElementById('addPilotModal')).hide();
            refreshData();
        } else {
            showToast('Failed to create pilot: ' + (result.error || 'Unknown error'), 'error');
        }
        
    } catch (error) {
        console.error('Error creating pilot:', error);
        showToast('Error creating pilot', 'error');
    }
}

/**
 * Delete assignment
 */
async function deleteAssignment(itemId) {
    if (!confirm('Are you sure you want to delete this assignment?')) {
        return;
    }
    
    hideContextMenu();
    
    try {
        const response = await fetch(`/api/schedule-blocks/${itemId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast('Assignment deleted successfully', 'success');
            refreshData();
        } else {
            showToast('Failed to delete assignment: ' + (result.error || 'Unknown error'), 'error');
        }
        
    } catch (error) {
        console.error('Error deleting assignment:', error);
        showToast('Error deleting assignment', 'error');
    }
}

/**
 * Update assignment in database after drag/resize
 */
async function updateAssignmentInDatabase(itemId) {
    const item = timeline.itemsData.get(itemId);
    if (!item) return;
    
    const updateData = {
        start_date: item.start.toISOString().split('T')[0],
        end_date: item.end.toISOString().split('T')[0]
    };
    
    try {
        const response = await fetch(`/api/schedule-blocks/${itemId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updateData)
        });
        
        if (response.ok) {
            console.log(`✅ Updated assignment ${itemId}`);
        } else {
            console.error(`❌ Failed to update assignment ${itemId}`);
            showToast('Failed to update assignment', 'error');
        }
        
    } catch (error) {
        console.error('Error updating assignment:', error);
        showToast('Error updating assignment', 'error');
    }
}

/**
 * Populate pilot dropdown
 */
function populatePilotDropdown() {
    const select = document.getElementById('assignmentPilot');
    select.innerHTML = '';
    
    pilotsData.forEach(pilot => {
        const option = document.createElement('option');
        option.value = pilot.id;
        const displayName = pilot.first_name && pilot.last_name ? 
            `${pilot.first_name} ${pilot.last_name}` : 
            pilot.username;
        option.textContent = `${displayName} (${pilot.email})`;
        select.appendChild(option);
    });
}

/**
 * Refresh data
 */
function refreshData() {
    loadScheduleData();
}

/**
 * Export to CSV
 */
function exportToCSV() {
    if (!scheduleData.length) return;
    
    const csvData = [];
    const headers = ['Pilot', 'Assignment Type', 'Start Date', 'End Date', 'Duration', 'Flight Number', 'Aircraft', 'Notes'];
    csvData.push(headers.join(','));
    
    scheduleData.forEach(assignment => {
        const pilot = pilotsData.find(p => p.id === assignment.pilotId);
        const code = assignment.code || assignment.duty_code;
        const dutyType = DUTY_TYPES[code];
        const startDate = new Date(assignment.startDate).toLocaleDateString();
        const endDate = new Date(assignment.endDate).toLocaleDateString();
        const duration = Math.ceil((new Date(assignment.endDate) - new Date(assignment.startDate)) / (1000 * 60 * 60 * 24)) + 1;
        
        const pilotName = pilot ? 
            (pilot.first_name && pilot.last_name ? `${pilot.first_name} ${pilot.last_name}` : pilot.username) : 
            'Unknown';
        
        const flightNumber = assignment.flightNumber || assignment.flight_number || '';
        const aircraftTail = assignment.aircraftTail || assignment.aircraft_tail || '';
        
        const row = [
            `"${pilotName}"`,
            `"${dutyType ? dutyType.name : code}"`,
            startDate,
            endDate,
            duration,
            `"${flightNumber}"`,
            `"${aircraftTail}"`,
            `"${assignment.notes || ''}"`
        ];
        csvData.push(row.join(','));
    });
    
    const csvContent = csvData.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `pilot_schedule_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    
    window.URL.revokeObjectURL(url);
    showToast('Schedule exported to CSV', 'success');
}

/**
 * Update crew metrics overview table
 */
function updateCrewMetricsOverview() {
    if (!scheduleData || scheduleData.length === 0) {
        console.log('No schedule data available for crew metrics overview');
        return;
    }
    
    console.log(`📊 Crew Metrics using same dataset: ${scheduleData.length} assignments from ${pilotsData.length} pilots`);

    const overviewContainer = document.getElementById('crewMetricsOverview');
    if (!overviewContainer) return;

    // Calculate metrics per pilot
    const pilotMetrics = {};
    
    // Group assignments by pilot - using same scheduleData as timeline
    const pilotAssignments = {};
    scheduleData.forEach(assignment => {
        const pilotId = assignment.pilotId || assignment.pilot_id || assignment.user_id;
        if (!pilotAssignments[pilotId]) {
            pilotAssignments[pilotId] = [];
        }
        pilotAssignments[pilotId].push(assignment);
    });
    
    console.log(`📊 Grouped assignments by pilot:`, Object.keys(pilotAssignments).map(pid => `Pilot ${pid}: ${pilotAssignments[pid].length} assignments`));
    console.log(`📊 Sample assignment data structure:`, scheduleData[0]);

    // Calculate metrics for each pilot
    Object.keys(pilotAssignments).forEach(pilotId => {
        const pilot = pilotsData.find(p => p.id == pilotId);
        const pilotName = pilot ? `${pilot.first_name || ''} ${pilot.last_name || ''}`.trim() || pilot.username : `Pilot ${pilotId}`;
        
        const assignments = pilotAssignments[pilotId];
        
        pilotMetrics[pilotId] = {
            name: pilotName,
            daysAvailable: 0,
            daysWorked: 0,
            incentiveDays: 0,
            requestedOff: 0,
            scheduleChanges: 0
        };
        
        assignments.forEach(assignment => {
            // Handle different field naming conventions from API
            const startDate = assignment.startDate || assignment.start_date;
            const endDate = assignment.endDate || assignment.end_date;
            const code = assignment.code || assignment.duty_code;
            
            const duration = calculateAssignmentDuration(startDate, endDate);
            
            console.log(`📊 Crew Metrics - Pilot ${pilotId}: Code ${code}, Duration ${duration} days (${startDate} to ${endDate})`);
            
            // Days Available: P, S, H, T, R
            if (['P', 'S', 'H', 'T', 'R'].includes(code)) {
                pilotMetrics[pilotId].daysAvailable += duration;
            }
            
            // Days Worked: P, S, H, T, R, V
            if (['P', 'S', 'H', 'T', 'R', 'V'].includes(code)) {
                pilotMetrics[pilotId].daysWorked += duration;
            }
            
            // Incentive Days: I
            if (code === 'I') {
                pilotMetrics[pilotId].incentiveDays += duration;
            }
            
            // Requested Off: X
            if (code === 'X') {
                pilotMetrics[pilotId].requestedOff += duration;
            }
        });
    });

    // Create metrics table
    let tableHTML = `
        <div class="table-responsive">
            <table class="table table-dark table-striped table-hover">
                <thead>
                    <tr>
                        <th class="text-start">Pilot</th>
                        <th class="text-center">Days Available<br><small class="text-muted">P,S,H,T,R</small></th>
                        <th class="text-center">Days Worked<br><small class="text-muted">P,S,H,T,R,V</small></th>
                        <th class="text-center">Incentive Days<br><small class="text-muted">I</small></th>
                        <th class="text-center">Requested Off<br><small class="text-muted">X</small></th>
                        <th class="text-center">Schedule Changes<br><small class="text-muted">Coming Soon</small></th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    Object.values(pilotMetrics).forEach(pilot => {
        tableHTML += `
            <tr>
                <td class="fw-bold text-light text-start">${pilot.name}</td>
                <td class="text-center">
                    <span class="badge ${pilot.daysAvailable === 0 ? 'bg-secondary' : pilot.daysAvailable > 20 ? 'bg-success' : 'bg-primary'} fs-6">
                        ${pilot.daysAvailable}
                    </span>
                </td>
                <td class="text-center">
                    <span class="badge ${pilot.daysWorked === 0 ? 'bg-secondary' : pilot.daysWorked > 20 ? 'bg-info' : 'bg-primary'} fs-6">
                        ${pilot.daysWorked}
                    </span>
                </td>
                <td class="text-center">
                    <span class="badge ${pilot.incentiveDays === 0 ? 'bg-secondary' : pilot.incentiveDays > 5 ? 'bg-warning' : 'bg-primary'} fs-6">
                        ${pilot.incentiveDays}
                    </span>
                </td>
                <td class="text-center">
                    <span class="badge ${pilot.requestedOff === 0 ? 'bg-secondary' : pilot.requestedOff > 10 ? 'bg-danger' : 'bg-warning'} fs-6">
                        ${pilot.requestedOff}
                    </span>
                </td>
                <td class="text-center">
                    <span class="badge bg-secondary fs-6">-</span>
                </td>
            </tr>
        `;
    });
    
    tableHTML += `
                </tbody>
            </table>
        </div>
    `;
    
    overviewContainer.innerHTML = tableHTML;
}

/**
 * Show loading overlay
 */
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    overlay.style.display = show ? 'flex' : 'none';
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
    const toastContainer = document.querySelector('.toast-container');
    
    const toast = document.createElement('div');
    toast.className = `toast show`;
    toast.setAttribute('role', 'alert');
    
    const bgClass = type === 'success' ? 'bg-success' : 
                   type === 'error' ? 'bg-danger' : 
                   type === 'warning' ? 'bg-warning' : 'bg-info';
    
    toast.innerHTML = `
        <div class="toast-header ${bgClass} text-white">
            <strong class="me-auto">FLAPS</strong>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>
        </div>
        <div class="toast-body">
            ${message}
        </div>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        toast.remove();
    }, 5000);
}

// Hide context menu when clicking elsewhere
document.addEventListener('click', function(event) {
    if (!event.target.closest('.context-menu')) {
        hideContextMenu();
    }
});

/**
 * Add weekend styling to timeline columns
 */
function addWeekendStyling() {
    if (!timeline || !timeline.body || !timeline.body.util) {
        console.log('Timeline or body utilities not available for weekend styling');
        return;
    }
    
    try {
        const timelineContainer = document.getElementById('timelineContainer');
        if (!timelineContainer) {
            return;
        }
        
        // Remove existing weekend backgrounds
        timelineContainer.querySelectorAll('.weekend-background').forEach(bg => bg.remove());
        
        // Get the content area where we'll add weekend overlays
        const contentArea = timelineContainer.querySelector('.vis-content');
        if (!contentArea) {
            return;
        }
        
        const range = timeline.getWindow();
        if (!range || !range.start || !range.end) {
            return;
        }
        
        const startDate = new Date(range.start);
        const endDate = new Date(range.end);
        
        // Calculate each day and add weekend styling - align with corrected DOW headers
        let currentDate = new Date(startDate);
        currentDate.setDate(currentDate.getDate() - 1); // Subtract 1 day to align with header correction
        currentDate.setHours(0, 0, 0, 0);
        let weekendCount = 0;
        const maxDays = 100; // Safety limit
        let dayCount = 0;
        
        while (currentDate <= endDate && dayCount < maxDays) {
            const dayOfWeek = currentDate.getDay();
            
            // Only highlight Saturday (6) and Sunday (0)
            if (dayOfWeek === 0 || dayOfWeek === 6) {
                const dayStart = new Date(currentDate);
                const dayEnd = new Date(currentDate);
                dayEnd.setDate(dayEnd.getDate() + 1);
                
                // Convert dates to timeline x coordinates using body.util
                try {
                    const startX = timeline.body.util.toScreen(dayStart);
                    const endX = timeline.body.util.toScreen(dayEnd);
                    
                    if (startX !== null && endX !== null && !isNaN(startX) && !isNaN(endX)) {
                        const width = endX - startX;
                        
                        // Create weekend overlay
                        const weekendOverlay = document.createElement('div');
                        weekendOverlay.className = 'weekend-background';
                        weekendOverlay.style.cssText = `
                            position: absolute;
                            left: ${startX}px;
                            width: ${width}px;
                            top: 0;
                            bottom: 0;
                            background-color: rgba(255, 107, 107, 0.12);
                            border-left: 1px solid rgba(255, 107, 107, 0.2);
                            border-right: 1px solid rgba(255, 107, 107, 0.2);
                            pointer-events: none;
                            z-index: 1;
                        `;
                        
                        contentArea.appendChild(weekendOverlay);
                        weekendCount++;
                    }
                } catch (coordError) {
                    console.warn('Error converting coordinates for weekend styling:', coordError);
                }
            }
            
            currentDate.setDate(currentDate.getDate() + 1);
            dayCount++;
        }
        
        // Reduced logging - only show count if debugging is needed
        if (weekendCount > 0 && window.debugTimeline) {
            console.log('Added', weekendCount, 'weekend overlays');
        }
        
    } catch (error) {
        console.error('Error applying weekend styling:', error);
    }
}

/**
 * Enhanced timeline redraw with weekend styling
 */
function redrawTimeline() {
    if (timeline) {
        timeline.redraw();
        setTimeout(() => {
            customizeTimelineHeaders();
            addWeekendStyling();
            addWeekendColumnIndicators(); // This now just removes old indicators
        }, 100);
    }
}

/**
 * Customize timeline headers with day-of-week and enhanced styling
 */
function customizeTimelineHeaders() {
    if (!timeline) return;
    
    try {
        const timelineContainer = document.getElementById('timelineContainer');
        if (!timelineContainer) return;
        
        // Add DOW indicators directly to date labels
        addDOWToDateLabels();
        
        // Enhance major labels (months)
        const majorLabels = timelineContainer.querySelectorAll('.vis-time-axis .vis-text.vis-major');
        majorLabels.forEach(label => {
            if (label.querySelector('div')) return; // Skip if already customized
            
            const text = label.textContent.trim();
            
            // Check if this looks like a month/year label
            if (text.includes('2025') || text.includes('2024') || text.includes('2026')) {
                label.innerHTML = `
                    <div style="font-weight: 800; color: #3b82f6; font-size: 16px; letter-spacing: 1.5px; text-shadow: 0 1px 2px rgba(0,0,0,0.3); text-transform: uppercase;">
                        ${text}
                    </div>
                `;
            }
        });
        
    } catch (error) {
        console.warn('Error customizing timeline headers:', error);
    }
}

/**
 * Add a separate DOW header row below the date row
 */
/**
 * Add DOW indicators directly to the existing date labels
 */
function addDOWToDateLabels() {
    if (!timeline) return;
    
    const timelineContainer = document.getElementById('timelineContainer');
    if (!timelineContainer) return;
    
    const range = timeline.getWindow();
    const startDate = new Date(range.start);
    const endDate = new Date(range.end);
    
    // Find all minor label elements (day numbers)
    const minorLabels = timelineContainer.querySelectorAll('.vis-time-axis .vis-text.vis-minor');
    let updatedCount = 0;
    
    minorLabels.forEach((label, index) => {
        const text = label.textContent.trim();
        const currentInnerHTML = label.innerHTML;
        
        // Check if this is a day number OR if it already has DOW but needs refresh
        if (/^\d+$/.test(text) || currentInnerHTML.includes('dow-indicator')) {
            let day;
            
            // Extract day number from either text content or existing HTML
            if (/^\d+$/.test(text)) {
                day = parseInt(text);
            } else {
                // Extract from existing HTML structure
                const dayMatch = currentInnerHTML.match(/>(\d+)</);
                if (dayMatch) {
                    day = parseInt(dayMatch[1]);
                } else {
                    return; // Skip if we can't determine the day
                }
            }
            
            // CRITICAL FIX: Timeline DOW headers are 1 day ahead - subtract 1 day to align
            let currentDate = new Date(startDate);
            currentDate.setDate(startDate.getDate() + index - 1);
            
            // Debug info for key dates to verify alignment
            if ((day === 18 || day === 1) && window.debugTimeline) {
                console.log(`Day ${day} at index ${index}:`, currentDate.toDateString(), 
                          'DOW:', ['S', 'M', 'T', 'W', 'T', 'F', 'S'][currentDate.getDay()]);
            }
            
            const dayOfWeek = ['S', 'M', 'T', 'W', 'T', 'F', 'S'][currentDate.getDay()];
            const isWeekend = currentDate.getDay() === 0 || currentDate.getDay() === 6;
            
            const dayColor = isWeekend ? '#ff6b6b' : '#e2e8f0';
            const dowColor = isWeekend ? '#ff8e8e' : '#94a3b8';
            
            // Always replace content to ensure consistency
            const newHTML = `
                <div class="date-with-dow" style="text-align: center; line-height: 1.1; padding: 4px; height: 80px; display: flex; flex-direction: column; justify-content: center;">
                    <div style="font-size: 16px; font-weight: 700; color: ${dayColor}; margin-bottom: 2px;">${day}</div>
                    <div class="dow-indicator" style="font-size: 10px; font-weight: 600; color: ${dowColor}; text-transform: uppercase; background: ${isWeekend ? 'rgba(255, 107, 107, 0.2)' : 'rgba(148, 163, 184, 0.1)'}; border-radius: 3px; padding: 1px 3px;">${dayOfWeek}</div>
                </div>
            `;
            
            // Only update if content has actually changed
            if (label.innerHTML !== newHTML) {
                label.innerHTML = newHTML;
                updatedCount++;
            }
            
            // Add weekend class for additional CSS styling
            if (isWeekend) {
                label.classList.add('weekend-date');
            } else {
                label.classList.remove('weekend-date');
            }
        }
    });
    
    // Reduced logging to prevent console spam
    if (updatedCount > 0 && window.debugTimeline) {
        console.log('Updated DOW indicators for', updatedCount, 'date labels');
    }
}

/**
 * Remove weekend column indicators (no longer needed)
 */
function addWeekendColumnIndicators() {
    const timelineContainer = document.getElementById('timelineContainer');
    if (!timelineContainer) return;
    
    // Remove all existing weekend indicators
    timelineContainer.querySelectorAll('.weekend-column-indicator').forEach(el => el.remove());
    
    // Silently remove indicators - no need for console spam
}

/**
 * Set up DOM observer to detect when vis-timeline redraws headers
 */
function startDOMObserver() {
    // DOM observer disabled to prevent performance issues and console spam
    // Timeline customizations now only applied on initial load and view changes
}

/**
 * Show custom tooltip
 */
function showCustomTooltip(event, item) {
    hideCustomTooltip();
    
    const code = item.content || item.duty_code;
    const dutyType = DUTY_TYPES[code] || { name: 'Unknown' };
    const startDate = item.start.toLocaleDateString();
    const endDate = item.end.toLocaleDateString();
    const duration = Math.ceil((item.end - item.start) / (1000 * 60 * 60 * 24)) + 1;
    
    let tooltipContent = `<div class="custom-tooltip-header"><strong>${dutyType.name}</strong></div>`;
    tooltipContent += `<div class="custom-tooltip-dates">${startDate} - ${endDate}</div>`;
    tooltipContent += `<div class="custom-tooltip-duration">Duration: ${duration} day${duration > 1 ? 's' : ''}</div>`;
    
    if (item.flightNumber || item.flight_number) {
        tooltipContent += `<div class="custom-tooltip-flight">Flight: ${item.flightNumber || item.flight_number}</div>`;
    }
    
    if (item.aircraftTail || item.aircraft_tail) {
        tooltipContent += `<div class="custom-tooltip-aircraft">Aircraft: ${item.aircraftTail || item.aircraft_tail}</div>`;
    }
    
    if (item.notes) {
        tooltipContent += `<div class="custom-tooltip-notes">Notes: ${item.notes}</div>`;
    }
    
    customTooltip = document.createElement('div');
    customTooltip.className = 'custom-timeline-tooltip';
    customTooltip.innerHTML = tooltipContent;
    customTooltip.style.cssText = `
        position: fixed;
        top: ${event.pageY - 10}px;
        left: ${event.pageX + 15}px;
        background: rgba(30, 41, 59, 0.95);
        color: white;
        padding: 12px;
        border-radius: 8px;
        border: 1px solid rgba(100, 116, 139, 0.5);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
        backdrop-filter: blur(10px);
        z-index: 10000;
        font-size: 13px;
        line-height: 1.4;
        max-width: 300px;
        pointer-events: none;
    `;
    
    document.body.appendChild(customTooltip);
}

/**
 * Hide all tooltips (both custom and native)
 */
function hideAllTooltips() {
    // Hide custom tooltips
    if (customTooltip) {
        customTooltip.remove();
        customTooltip = null;
    }
    
    // Hide native vis-timeline tooltips more aggressively
    const nativeTooltips = document.querySelectorAll('.vis-tooltip');
    nativeTooltips.forEach(tooltip => {
        tooltip.style.display = 'none !important';
        tooltip.style.visibility = 'hidden !important';
        tooltip.style.opacity = '0 !important';
        tooltip.style.pointerEvents = 'none !important';
        tooltip.classList.add('force-hidden');
    });
    
    // Also prevent new tooltips from showing
    const timelineContainer = document.getElementById('timelineContainer');
    if (timelineContainer) {
        timelineContainer.style.setProperty('--tooltip-display', 'none', 'important');
    }
}

/**
 * Hide tooltip only for a specific item
 */
function hideTooltipForItem(itemId) {
    // Hide custom tooltips
    if (customTooltip) {
        customTooltip.remove();
        customTooltip = null;
    }
    
    // Hide native tooltips but only temporarily
    const nativeTooltips = document.querySelectorAll('.vis-tooltip');
    nativeTooltips.forEach(tooltip => {
        tooltip.style.display = 'none';
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.classList.add('temp-hidden');
    });
    
    // Mark this specific item as having hidden tooltip
    const timelineContainer = document.getElementById('timelineContainer');
    if (timelineContainer) {
        timelineContainer.setAttribute('data-hide-tooltip-for', itemId);
    }
}

/**
 * Highlight active row during editing
 */
function highlightActiveRow(groupId) {
    clearRowHighlight();
    
    const timelineContainer = document.getElementById('timelineContainer');
    if (!timelineContainer) return;
    
    // Find the group label for this row
    const groupLabels = timelineContainer.querySelectorAll('.vis-labelset .vis-label');
    groupLabels.forEach((label, index) => {
        if (index === groupId) {
            label.style.cssText += `
                background-color: rgba(59, 130, 246, 0.2) !important;
                border-left: 4px solid #3b82f6 !important;
                font-weight: 700 !important;
                color: #3b82f6 !important;
            `;
            label.classList.add('active-editing-row');
        }
    });
    
    // Also highlight the corresponding content row
    const contentRows = timelineContainer.querySelectorAll('.vis-itemset .vis-group');
    contentRows.forEach((row, index) => {
        if (index === groupId) {
            row.style.cssText += `
                background-color: rgba(59, 130, 246, 0.1) !important;
                border: 1px solid rgba(59, 130, 246, 0.3) !important;
            `;
            row.classList.add('active-editing-content-row');
        }
    });
}

/**
 * Highlight target row during cross-row drag
 */
function highlightTargetRow(groupId) {
    clearTargetRowHighlight();
    
    const timelineContainer = document.getElementById('timelineContainer');
    if (!timelineContainer) return;
    
    // Find the group label for the target row
    const groupLabels = timelineContainer.querySelectorAll('.vis-labelset .vis-label');
    groupLabels.forEach((label, index) => {
        if (index === groupId) {
            label.style.cssText += `
                background-color: rgba(34, 197, 94, 0.2) !important;
                border-left: 4px solid #22c55e !important;
                font-weight: 700 !important;
                color: #22c55e !important;
            `;
            label.classList.add('target-drop-row');
        }
    });
    
    // Also highlight the corresponding content row
    const contentRows = timelineContainer.querySelectorAll('.vis-itemset .vis-group');
    contentRows.forEach((row, index) => {
        if (index === groupId) {
            row.style.cssText += `
                background-color: rgba(34, 197, 94, 0.1) !important;
                border: 1px solid rgba(34, 197, 94, 0.3) !important;
            `;
            row.classList.add('target-drop-content-row');
        }
    });
}

/**
 * Clear row highlighting
 */
function clearRowHighlight() {
    const timelineContainer = document.getElementById('timelineContainer');
    if (!timelineContainer) return;
    
    // Clear label highlighting
    const activeLabels = timelineContainer.querySelectorAll('.vis-label.active-editing-row');
    activeLabels.forEach(label => {
        label.classList.remove('active-editing-row');
        label.style.removeProperty('background-color');
        label.style.removeProperty('border-left');
        label.style.removeProperty('font-weight');
        label.style.removeProperty('color');
    });
    
    // Clear content row highlighting  
    const activeContentRows = timelineContainer.querySelectorAll('.vis-group.active-editing-content-row');
    activeContentRows.forEach(row => {
        row.classList.remove('active-editing-content-row');
        row.style.removeProperty('background-color');
        row.style.removeProperty('border');
    });
}

/**
 * Clear target row highlighting
 */
function clearTargetRowHighlight() {
    const timelineContainer = document.getElementById('timelineContainer');
    if (!timelineContainer) return;
    
    // Clear target drop labels
    const targetLabels = timelineContainer.querySelectorAll('.vis-label.target-drop-row');
    targetLabels.forEach(label => {
        label.classList.remove('target-drop-row');
        label.style.removeProperty('background-color');
        label.style.removeProperty('border-left');
        label.style.removeProperty('font-weight');
        label.style.removeProperty('color');
    });
    
    // Clear target drop content rows
    const targetContentRows = timelineContainer.querySelectorAll('.vis-group.target-drop-content-row');
    targetContentRows.forEach(row => {
        row.classList.remove('target-drop-content-row');
        row.style.removeProperty('background-color');
        row.style.removeProperty('border');
    });
}

/**
 * Show confirmation dialog for cross-row moves
 */
function showCrossRowMoveConfirmation(dragInfo) {
    const sourceGroup = timeline.groupsData.get(dragInfo.originalGroup);
    const targetGroup = timeline.groupsData.get(dragInfo.targetGroup);
    
    const dialog = document.createElement('div');
    dialog.id = 'cross-row-confirm';
    dialog.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: rgba(30, 30, 30, 0.95);
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 12px;
        padding: 20px;
        z-index: 10001;
        min-width: 350px;
        backdrop-filter: blur(15px);
        box-shadow: 0 12px 48px rgba(0, 0, 0, 0.4);
        font-family: 'Inter', sans-serif;
        color: #e2e8f0;
    `;
    
    const dutyType = DUTY_TYPES[dragInfo.item.duty_code] || { name: 'Assignment' };
    
    dialog.innerHTML = `
        <h3 style="margin: 0 0 15px 0; color: #22c55e;">Confirm Row Move</h3>
        <p style="margin: 0 0 15px 0; opacity: 0.9;">
            Move <strong>${dutyType.name}</strong> assignment from 
            <strong>${sourceGroup?.content || 'Unknown'}</strong> to 
            <strong>${targetGroup?.content || 'Unknown'}</strong>?
        </p>
        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px;">
            <button id="cancel-cross-move" style="
                background: transparent;
                border: 1px solid rgba(255, 255, 255, 0.3);
                color: #e2e8f0;
                padding: 8px 16px;
                border-radius: 6px;
                cursor: pointer;
            ">Cancel</button>
            <button id="confirm-cross-move" style="
                background: #22c55e;
                border: 1px solid #22c55e;
                color: white;
                padding: 8px 16px;
                border-radius: 6px;
                cursor: pointer;
                font-weight: 500;
            ">Confirm Move</button>
        </div>
    `;
    
    document.body.appendChild(dialog);
    
    // Handle confirmation
    dialog.querySelector('#confirm-cross-move').addEventListener('click', () => {
        // Update database with new pilot assignment
        updateAssignmentInDatabase(dragInfo.id, { 
            pilot_id: dragInfo.targetGroup,
            user_id: dragInfo.targetGroup 
        });
        
        const targetPilotName = targetGroup?.content || `Pilot ${dragInfo.targetGroup}`;
        showToast(`Assignment moved to ${targetPilotName}`, 'success');
        
        draggedItem = null; // Clear drag state
        dialog.remove();
    });
    
    // Handle cancellation
    dialog.querySelector('#cancel-cross-move').addEventListener('click', () => {
        // Revert the item back to its original group
        const revertedItem = { ...dragInfo.item, group: dragInfo.originalGroup };
        timeline.itemsData.update(revertedItem);
        
        draggedItem = null; // Clear drag state
        dialog.remove();
    });
    
    // Close on outside click
    setTimeout(() => {
        document.addEventListener('click', (e) => {
            if (!dialog.contains(e.target)) {
                // Revert on outside click
                const revertedItem = { ...dragInfo.item, group: dragInfo.originalGroup };
                timeline.itemsData.update(revertedItem);
                draggedItem = null;
                dialog.remove();
            }
        }, { once: true });
    }, 100);
}

/**
 * Continuous monitoring disabled for performance
 */
function startContinuousMonitoring() {
    // Continuous monitoring disabled to prevent performance issues
    // DOW indicators and styling only applied on initial load and manual refresh
}

/**
 * Toggle crew metrics panel visibility
 */
function toggleCrewMetrics() {
    const panel = document.getElementById('crewMetricsPanel');
    if (!panel) return;
    
    crewMetricsVisible = !crewMetricsVisible;
    
    if (crewMetricsVisible) {
        panel.style.display = 'block';
        calculateAndDisplayCrewMetrics();
    } else {
        panel.style.display = 'none';
    }
}

/**
 * Calculate comprehensive crew metrics from schedule data
 */
function calculateAndDisplayCrewMetrics() {
    if (!scheduleData || scheduleData.length === 0) {
        console.log('No schedule data available for metrics calculation');
        return;
    }
    
    console.log(`📊 Detailed Crew Metrics using same dataset: ${scheduleData.length} assignments from ${pilotsData.length} pilots`);
    
    const metrics = {};
    const fleetTotals = {
        daysAvailable: 0,
        daysWorked: 0,
        incentiveDays: 0,
        requestedOff: 0,
        scheduleChanges: 0 // Will be implemented later
    };
    
    // Group assignments by pilot
    const pilotAssignments = {};
    scheduleData.forEach(assignment => {
        const pilotId = assignment.pilot_id || assignment.user_id;
        if (!pilotAssignments[pilotId]) {
            pilotAssignments[pilotId] = [];
        }
        pilotAssignments[pilotId].push(assignment);
    });
    
    // Calculate metrics for each pilot
    Object.keys(pilotAssignments).forEach(pilotId => {
        const pilot = pilotsData.find(p => p.id == pilotId);
        const pilotName = pilot ? pilot.name : `Pilot ${pilotId}`;
        
        const assignments = pilotAssignments[pilotId];
        
        metrics[pilotId] = {
            name: pilotName,
            daysAvailable: 0,
            daysWorked: 0,
            incentiveDays: 0,
            requestedOff: 0,
            scheduleChanges: 0
        };
        
        assignments.forEach(assignment => {
            const duration = calculateAssignmentDuration(assignment.start_date, assignment.end_date);
            const code = assignment.duty_code;
            
            // Days Available: P, S, H, T, R
            if (['P', 'S', 'H', 'T', 'R'].includes(code)) {
                metrics[pilotId].daysAvailable += duration;
                fleetTotals.daysAvailable += duration;
            }
            
            // Days Worked: P, S, H, T, R, V
            if (['P', 'S', 'H', 'T', 'R', 'V'].includes(code)) {
                metrics[pilotId].daysWorked += duration;
                fleetTotals.daysWorked += duration;
            }
            
            // Incentive Days: I
            if (code === 'I') {
                metrics[pilotId].incentiveDays += duration;
                fleetTotals.incentiveDays += duration;
            }
            
            // Requested Off: X
            if (code === 'X') {
                metrics[pilotId].requestedOff += duration;
                fleetTotals.requestedOff += duration;
            }
        });
    });
    
    displayMetricsTable(metrics);
    displayFleetSummary(fleetTotals);
}

/**
 * Calculate assignment duration in days
 */
function calculateAssignmentDuration(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = end - start;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end dates
    return diffDays;
}

/**
 * Display metrics table
 */
function displayMetricsTable(metrics) {
    const container = document.getElementById('metricsTableContainer');
    if (!container) return;
    
    let tableHTML = `
        <table class="metrics-table">
            <thead>
                <tr>
                    <th>Pilot</th>
                    <th>Days Available<br><small>P,S,H,T,R</small></th>
                    <th>Days Worked<br><small>P,S,H,T,R,V</small></th>
                    <th>Incentive Days<br><small>I</small></th>
                    <th>Requested Off<br><small>X</small></th>
                    <th>Schedule Changes<br><small>Coming Soon</small></th>
                </tr>
            </thead>
            <tbody>
    `;
    
    Object.values(metrics).forEach(pilot => {
        tableHTML += `
            <tr>
                <td class="pilot-name">
                    <a href="/settings?pilot=${pilot.id}" class="pilot-link text-decoration-none" style="color: inherit;">
                        ${pilot.name}${getTrainingStatusBadge(pilot)}
                    </a>
                </td>
                <td class="metric-value ${pilot.daysAvailable === 0 ? 'zero' : pilot.daysAvailable > 20 ? 'high' : ''}">${pilot.daysAvailable}</td>
                <td class="metric-value ${pilot.daysWorked === 0 ? 'zero' : pilot.daysWorked > 20 ? 'high' : ''}">${pilot.daysWorked}</td>
                <td class="metric-value ${pilot.incentiveDays === 0 ? 'zero' : pilot.incentiveDays > 5 ? 'high' : ''}">${pilot.incentiveDays}</td>
                <td class="metric-value ${pilot.requestedOff === 0 ? 'zero' : pilot.requestedOff > 10 ? 'warning' : ''}">${pilot.requestedOff}</td>
                <td class="metric-value zero">-</td>
            </tr>
        `;
    });
    
    tableHTML += `
            </tbody>
        </table>
    `;
    
    container.innerHTML = tableHTML;
}

/**
 * Display fleet summary
 */
function displayFleetSummary(fleetTotals) {
    const container = document.getElementById('fleetSummary');
    if (!container) return;
    
    container.innerHTML = `
        <div class="summary-stat">
            <span class="summary-stat-value">${fleetTotals.daysAvailable}</span>
            <span class="summary-stat-label">Days Available</span>
        </div>
        <div class="summary-stat">
            <span class="summary-stat-value">${fleetTotals.daysWorked}</span>
            <span class="summary-stat-label">Days Worked</span>
        </div>
        <div class="summary-stat">
            <span class="summary-stat-value">${fleetTotals.incentiveDays}</span>
            <span class="summary-stat-label">Incentive Days</span>
        </div>
        <div class="summary-stat">
            <span class="summary-stat-value">${fleetTotals.requestedOff}</span>
            <span class="summary-stat-label">Requested Off</span>
        </div>
        <div class="summary-stat">
            <span class="summary-stat-value">-</span>
            <span class="summary-stat-label">Schedule Changes</span>
        </div>
    `;
}