// FLAPS - Flight Line Assignment & Pairing System
// vis-timeline implementation with full business logic integration

const YEAR = 2025;
const scheduleStartDate = new Date(YEAR, 0, 1);
let timeline = null;
let pilots = [];
let groups = null;
let items = null;
let copiedBlock = null;
let contextTargetItem = null;

// Role display name mapping
function getRoleDisplayName(role) {
    const roleMap = {
        'P': 'PIC',     // Pilot in Command
        'S': 'SIC',     // Second in Command  
        'H': 'CS',      // Cabin Server
        'V': 'VAC',     // Vacation
        'X': 'OFF',     // Off Duty
        'R': 'REC',     // Recurrent Training
        'T': 'TRN',     // Training
        'I': 'INS'      // Instructor
    };
    return roleMap[role] || role;
}

// Timeline event handlers
const handlers = {
    itemmove: onItemMove,
    itemresize: onItemResize,
    itemover: showTooltip,
    itemout: hideTooltip,
    itemcontextmenu: onItemContextMenu
};

// Initialize the schedule system
async function init() {
    console.log('Initializing vis-timeline schedule system...');
    
    try {
        // Fetch data from API
        const resp = await fetch('/api/timeline');
        console.log('API /api/timeline status:', resp.status);
        if (!resp.ok) {
            throw new Error(`HTTP ${resp.status}: ${resp.statusText}`);
        }
        
        const data = await resp.json();
        console.log('Timeline payload:', data);
        
        // Transform data into pilots array
        pilots = data.map(p => ({
            id: p.id,
            name: p.name,
            crew_role: p.crew_role,
            role: p.crew_role,
            schedule: p.schedule,
            blocks: convertScheduleToBlocks(p.schedule)
        }));
        
        console.log(`Loaded ${pilots.length} pilots with schedule data`);
        console.log('Pilots data:', pilots);
        
        // Build vis-timeline data structures  
        console.log('Creating groups from pilots:', pilots.length);
        groups = new vis.DataSet(
            pilots.map((p, i) => ({ 
                id: i, 
                content: p.name 
            }))
        );
        console.log('Groups created:', groups.length);
        
        const blocks = pilots.flatMap((p, i) =>
            p.blocks.map((b, j) => {
                // Create true Date objects at midnight for daily granularity
                const startDate = new Date(scheduleStartDate.getFullYear(), 0, 1 + b.start);
                const endDate = new Date(scheduleStartDate.getFullYear(), 0, 1 + b.start + b.length);
                startDate.setHours(0,0,0,0);
                endDate.setHours(0,0,0,0);
                
                return {
                    id: `${p.id}-${j}`,
                    group: i,
                    start: startDate,
                    end: endDate,
                    content: getRoleDisplayName(b.role),
                    className: `role-${b.role}`,
                    pilotId: p.id,
                    blockIndex: j,
                    role: b.role
                };
            })
        );
        
        items = new vis.DataSet(blocks);
        console.log('Vis items count:', items.length);
        
        // Initialize or update timeline
        initializeTimeline();
        setupControls();
        renderPerformanceTables();
        
        console.log('Schedule system initialized successfully');
    } catch (error) {
        console.error('Failed to initialize schedule:', error);
        showError('Failed to load schedule data. Please try refreshing the page.');
    }
}

// Initialize or update timeline
function initializeTimeline() {
    const container = document.getElementById('timeline');
    if (!container) {
        console.error('Timeline container not found!');
        return;
    }

    // Check if vis library is loaded
    if (typeof vis === 'undefined') {
        console.error('vis-timeline library not loaded!');
        return;
    }

   const options = {
    editable: {
        add: false,
        updateTime: true,
        updateGroup: false,
        remove: false,
        overrideItems: false
    },
    snap: function(date, scale, step) {
        const snapped = new Date(date);
        snapped.setHours(0, 0, 0, 0);
        if (date.getHours() >= 12) {
            snapped.setDate(snapped.getDate() + 1);
        }
        return snapped;
    },
    margin: { item: 6, axis: 2 },
    orientation: 'top',
    timeAxis: {
        scale: 'day',
        step: 1
    },
    zoomMin: 1000 * 60 * 60 * 24,        // 1 day minimum
    zoomMax: 1000 * 60 * 60 * 24 * 365,  // 1 year maximum
    format: {
        minorLabels: {
            day: 'D'
        },
        majorLabels: {
            month: 'MMMM YYYY'
        }
    },
    start: new Date(YEAR, 0, 1),
    end: new Date(YEAR, 1, 28), // Reduce scope to test performance
    showCurrentTime: true,
    selectable: true,
    multiselect: false,
    stack: false,
    moveable: true,
    zoomable: true,
    horizontalScroll: true,
    verticalScroll: false,
    rtl: false,
    rollingMode: {
        follow: false,
        offset: 0
    },
    dataAttributes: ['id'],
    // Enhanced tooltip and animation settings
    tooltip: {
        followMouse: false,
        overflowMethod: 'cap'
    },
    animation: false,
    throttleRedraw: 100
};
    
    // Ensure we have valid data before creating timeline
    if (!groups || !items) {
        console.error('Groups or items not ready for timeline initialization');
        return;
    }
    
    if (!timeline) {
        // Create new timeline instance
        timeline = new vis.Timeline(container, items, groups, options);
        window.timeline = timeline;
        
        // Setup debounced event handlers for smooth interactions
        let hoverTimeout;
        timeline.on('itemover', function(properties) {
            clearTimeout(hoverTimeout);
            hoverTimeout = setTimeout(() => {
                showTooltip(properties);
            }, 50);
        });
        
        timeline.on('itemout', function() {
            clearTimeout(hoverTimeout);
            hideTooltip();
        });
        
        // Real-time move/resize handlers
        timeline.on('itemmove', onItemMove);
        timeline.on('itemresize', onItemResize);
        
        // Context menu handler
        timeline.on('itemcontextmenu', onItemContextMenu);
        
        // Selection handler
        timeline.on('select', onItemSelect);
        
        console.log('vis-timeline initialized with', items.length, 'items and', groups.length, 'groups');
        console.log('Performance check - item count per group:', items.length / groups.length);
    } else {
        // Update existing timeline
        if (timeline && typeof timeline.setGroups === 'function') {
            timeline.setGroups(groups);
            timeline.setItems(items);
            console.log('vis-timeline updated with new data');
        } else {
            console.error('Timeline object exists but setGroups method not available');
        }
    }
}

// Handle item context menu
function onItemContextMenu(properties) {
    console.log('Item context menu:', properties);
    showContextMenu(properties.event.clientX, properties.event.clientY, properties.item);
    properties.event.preventDefault();
}

// Convert schedule array to blocks format
function convertScheduleToBlocks(schedule) {
    const blocks = [];
    let currentBlock = null;
    
    for (let day = 0; day < schedule.length; day++) {
        const duty = schedule[day];
        
        if (!duty || duty === '') {
            // End current block if it exists
            if (currentBlock) {
                blocks.push(currentBlock);
                currentBlock = null;
            }
        } else {
            // Start new block or continue existing one
            if (currentBlock && currentBlock.role === duty) {
                // Continue current block
                currentBlock.length++;
            } else {
                // End previous block and start new one
                if (currentBlock) {
                    blocks.push(currentBlock);
                }
                currentBlock = {
                    start: day,
                    length: 1,
                    role: duty
                };
            }
        }
    }
    
    // Don't forget the last block
    if (currentBlock) {
        blocks.push(currentBlock);
    }
    
    return blocks;
}

// Get role CSS class for styling
function getRoleClass(role) {
    const roleClasses = {
        'P': 'role-P',
        'S': 'role-S', 
        'H': 'role-H',
        'V': 'role-V',
        'X': 'role-X',
        'R': 'role-R',
        'T': 'role-T',
        'I': 'role-I'
    };
    return roleClasses[role] || 'role-default';
}

// Get role display name for UI
function getRoleDisplayName(role) {
    const roleNames = {
        'P': 'PIC',
        'S': 'SIC',
        'H': 'Cabin Server',
        'V': 'Vacation',
        'X': 'Off Duty',
        'R': 'Recurrent',
        'T': 'Training',
        'I': 'Incentive'
    };
    return roleNames[role] || role;
}



// Handle item move events - only snap AFTER move is complete
async function onItemMove(properties) {
    console.log('Item moved:', properties);
    
    // Get the moved item
    if (properties.items && properties.items.length > 0) {
        const itemId = properties.items[0];
        const item = items.get(itemId);
        
        if (item) {
            // Only snap to day boundaries AFTER the move is complete
            const startDate = new Date(item.start);
            const endDate = new Date(item.end);
            
            // Calculate original duration in days
            const durationMs = endDate.getTime() - startDate.getTime();
            const durationDays = Math.max(1, Math.round(durationMs / (1000 * 60 * 60 * 24)));
            
            // Snap start to nearest midnight
            const dayStart = new Date(startDate);
            dayStart.setHours(0, 0, 0, 0);
            
            // If closer to next day, snap to next day
            if (startDate.getHours() >= 12) {
                dayStart.setDate(dayStart.getDate() + 1);
            }
            
            // Set end date based on duration
            const dayEnd = new Date(dayStart);
            dayEnd.setDate(dayEnd.getDate() + durationDays);
            
            // Update with snapped values
            const updatedItem = {
                ...item,
                start: dayStart,
                end: dayEnd
            };
            
            // Update timeline immediately
            items.update([updatedItem]);
            
            // Update backend
            try {
                await updateScheduleBlock(properties, 'move');
                updateInMemoryData(properties);
                renderPerformanceTables();
            } catch (err) {
                console.error('Move update failed:', err);
            }
        }
    }
}

// Handle item resize events - only snap AFTER resize is complete  
async function onItemResize(properties) {
    console.log('Item resized:', properties);
    
    // Get the resized item
    if (properties.items && properties.items.length > 0) {
        const itemId = properties.items[0];
        const item = items.get(itemId);
        
        if (item) {
            // Only snap to day boundaries AFTER resize is complete
            const startDate = new Date(item.start);
            const endDate = new Date(item.end);
            
            // Snap start to nearest midnight
            const dayStart = new Date(startDate);
            dayStart.setHours(0, 0, 0, 0);
            if (startDate.getHours() >= 12) {
                dayStart.setDate(dayStart.getDate() + 1);
            }
            
            // Snap end to nearest midnight
            const dayEnd = new Date(endDate);
            dayEnd.setHours(0, 0, 0, 0);
            if (endDate.getHours() >= 12) {
                dayEnd.setDate(dayEnd.getDate() + 1);
            }
            
            // Ensure minimum 1-day duration
            if (dayEnd <= dayStart) {
                dayEnd.setDate(dayStart.getDate() + 1);
            }
            
            // Update with snapped values
            const updatedItem = {
                ...item,
                start: dayStart,
                end: dayEnd
            };
            
            // Update timeline immediately
            items.update([updatedItem]);
            
            // Update backend
            try {
                await updateScheduleBlock(properties, 'resize');
                updateInMemoryData(properties);
                renderPerformanceTables();
            } catch (err) {
                console.error('Resize update failed:', err);
            }
        }
    }
}

// Handle item selection
function onItemSelect(properties) {
    if (properties.items && properties.items.length > 0) {
        const itemId = properties.items[0];
        const item = items.get(itemId);
        console.log('Selected item:', item);
    }
}

// Update schedule block after drag/resize
async function updateScheduleBlock(properties, action = 'update') {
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
        
        console.log(`Updating schedule block (${action}):`, updateData);
        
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

// Update in-memory pilots data after timeline changes
function updateInMemoryData(properties) {
    const item = items.get(properties.id);
    if (!item) return;
    
    // Find the pilot and block in memory
    const pilot = pilots.find(p => p.id === item.pilotId);
    if (!pilot || !pilot.blocks) return;
    
    const block = pilot.blocks[item.blockIndex];
    if (!block) return;
    
    // Calculate new values
    const startOfYear = new Date(YEAR, 0, 1);
    const newStartDay = Math.floor((item.start - startOfYear) / (1000 * 60 * 60 * 24));
    const newLength = Math.floor((item.end - item.start) / (1000 * 60 * 60 * 24));
    
    // Update the block
    block.start = newStartDay;
    block.length = newLength;
    
    // Update the schedule array
    if (pilot.schedule) {
        // Clear old positions
        for (let i = 0; i < pilot.schedule.length; i++) {
            if (pilot.schedule[i] === block.role) {
                pilot.schedule[i] = '';
            }
        }
        
        // Set new positions
        for (let i = newStartDay; i < newStartDay + newLength && i < pilot.schedule.length; i++) {
            if (i >= 0) {
                pilot.schedule[i] = block.role;
            }
        }
    }
    
    console.log('Updated in-memory data for pilot:', pilot.id);
}

// Setup control buttons
function setupControls() {
    ['1month', '2months', 'quarter', 'year'].forEach(mode => {
        const btn = document.getElementById(`view-${mode}`);
        if (btn) {
            btn.addEventListener('click', () => {
                console.log(`${mode} button clicked`);
                setViewMode(mode);
            });
        }
    });
    
    // Export CSV button
    const exportBtn = document.getElementById('btn-export');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportTimelineToCSV);
    }
    
    // Set initial active button
    setActiveButton('view-1month');
}

// Set view mode based on button clicked
function setViewMode(mode) {
    if (!timeline) return;
    
    const range = calculateDaysForMode(mode);
    const start = new Date(); // Center on today
    const end = new Date(start);
    end.setDate(start.getDate() + range);
    
    timeline.setWindow(start, end);
    
    // Update active button styling
    document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`view-${mode}`).classList.add('active');
    
    console.log(`Set view mode: ${mode} (${range} days)`);
}

// Calculate days for view mode
function calculateDaysForMode(mode) {
    const modeMap = {
        '1month': 31,
        '2months': 62,
        'quarter': 92,
        'year': 365
    };
    return modeMap[mode] || 31;
}

// Legacy zoom function for backward compatibility
function zoomTo(days) {
    if (!timeline) return;
    
    const start = new Date();
    const end = new Date(start);
    end.setDate(start.getDate() + days);
    
    timeline.setWindow(start, end);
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

// Business Logic Functions
function calculatePilotStats() {
    return pilots.map(pilot => {
        const schedule = pilot.schedule || [];
        const stats = {
            name: pilot.name,
            role: pilot.role,
            active: 0,
            off: 0,
            vacation: 0,
            total: schedule.length,
            status: 'Available'
        };
        
        // Count different duty types
        schedule.forEach(day => {
            switch(day) {
                case 'P':
                case 'S':
                case 'H':
                case 'R':
                case 'T':
                    stats.active++;
                    break;
                case 'X':
                    stats.off++;
                    break;
                case 'V':
                    stats.vacation++;
                    break;
            }
        });
        
        // Determine current status
        const today = new Date();
        const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
        const todayDuty = schedule[dayOfYear] || '';
        
        switch(todayDuty) {
            case 'P':
                stats.status = 'PIC';
                break;
            case 'S':
                stats.status = 'SIC';
                break;
            case 'H':
                stats.status = 'Cabin Server';
                break;
            case 'V':
                stats.status = 'Vacation';
                break;
            case 'X':
                stats.status = 'Off Duty';
                break;
            case 'R':
                stats.status = 'Recurrent';
                break;
            case 'T':
                stats.status = 'Training';
                break;
            default:
                stats.status = 'Available';
        }
        
        return stats;
    });
}

function calculatePTOStats() {
    return pilots.map(pilot => {
        const schedule = pilot.schedule || [];
        const allocated = 28; // Standard vacation days
        const used = schedule.filter(day => day === 'V').length;
        const available = allocated - used;
        
        return {
            name: pilot.name,
            allocated,
            used,
            available,
            percentage: Math.round((used / allocated) * 100)
        };
    });
}

function getCrewCountForDay(dayIndex) {
    let pilotCount = 0;
    let cabinCount = 0;
    
    pilots.forEach(pilot => {
        const schedule = pilot.schedule || [];
        const duty = schedule[dayIndex] || '';
        
        if (duty === 'P' || duty === 'S') {
            pilotCount++;
        } else if (duty === 'H') {
            cabinCount++;
        }
    });
    
    return { pilots: pilotCount, cabin: cabinCount };
}

function detectOverlapDays() {
    const overlaps = [];
    
    for (let day = 0; day < 365; day++) {
        const crew = getCrewCountForDay(day);
        
        // Check for pilot overlaps (>2 per aircraft)
        if (crew.pilots > 2) {
            overlaps.push({
                day,
                type: 'pilot',
                count: crew.pilots,
                severity: 'overlap'
            });
        }
        
        // Check for cabin server overlaps (>1 per aircraft)
        if (crew.cabin > 1) {
            overlaps.push({
                day,
                type: 'cabin',
                count: crew.cabin,
                severity: 'overlap'
            });
        }
        
        // Check for shortages
        if (crew.pilots < 2) {
            overlaps.push({
                day,
                type: 'pilot',
                count: crew.pilots,
                severity: 'shortage'
            });
        }
        
        if (crew.cabin < 1) {
            overlaps.push({
                day,
                type: 'cabin',
                count: crew.cabin,
                severity: 'shortage'
            });
        }
    }
    
    return overlaps;
}

function refreshPerformanceTables() {
    updateCrewPerformanceTable();
    updatePTOBalanceTable();
    highlightOverlapDays();
}

function renderPerformanceTables() {
    console.log('Rendering performance tables...');
    populateCrewPerformanceTable();
    populatePTOBalanceTable();
    console.log('Performance tables rendered successfully');
}

// Get status class for badge styling
function getStatusClass(status) {
    const statusMap = {
        'Available': 'success',
        'PIC': 'info',
        'SIC': 'info', 
        'Cabin Server': 'warning',
        'Vacation': 'secondary',
        'Off Duty': 'secondary',
        'Recurrent': 'danger',
        'Training': 'warning'
    };
    return statusMap[status] || 'secondary';
}

function populateCrewPerformanceTable() {
    const stats = calculatePilotStats();
    const tableBody = document.querySelector('#crewPerformanceTable tbody');
    
    if (!tableBody) {
        console.warn('Crew performance table body not found');
        return;
    }
    
    tableBody.innerHTML = '';
    
    stats.forEach(stat => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${stat.name}</td>
            <td>${stat.role}</td>
            <td>${stat.active}</td>
            <td>${stat.off}</td>
            <td>${stat.vacation}</td>
            <td><span class="badge badge-${getStatusClass(stat.status)}">${stat.status}</span></td>
        `;
        tableBody.appendChild(row);
    });
    
    console.log('Populated crew performance table with', stats.length, 'pilots');
}

function populatePTOBalanceTable() {
    const stats = calculatePTOStats();
    const tableBody = document.querySelector('#ptoBalanceTable tbody');
    
    if (!tableBody) {
        console.warn('PTO balance table body not found');
        return;
    }
    
    tableBody.innerHTML = '';
    
    stats.forEach(stat => {
        const row = document.createElement('tr');
        const progressClass = stat.percentage > 80 ? 'danger' : stat.percentage > 60 ? 'warning' : 'success';
        
        row.innerHTML = `
            <td>${stat.name}</td>
            <td>${stat.allocated}</td>
            <td>${stat.used}</td>
            <td>${stat.available}</td>
            <td>
                <div class="progress" style="height: 20px; background: rgba(255,255,255,0.1);">
                    <div class="progress-bar bg-${progressClass}" role="progressbar" 
                         style="width: ${stat.percentage}%" 
                         aria-valuenow="${stat.percentage}" aria-valuemin="0" aria-valuemax="100">
                        ${stat.percentage}%
                    </div>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
    
    console.log('Populated PTO balance table with', stats.length, 'pilots');
}

function updateCrewPerformanceTable() {
    const stats = calculatePilotStats();
    const tableBody = document.querySelector('#crewPerformanceTable tbody');
    
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    stats.forEach(stat => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${stat.name}</td>
            <td>${stat.role}</td>
            <td>${stat.active}</td>
            <td>${stat.off}</td>
            <td>${stat.vacation}</td>
            <td><span class="badge badge-${getStatusClass(stat.status)}">${stat.status}</span></td>
        `;
        tableBody.appendChild(row);
    });
}

function updatePTOBalanceTable() {
    const stats = calculatePTOStats();
    const tableBody = document.querySelector('#ptoBalanceTable tbody');
    
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    stats.forEach(stat => {
        const row = document.createElement('tr');
        const progressClass = stat.percentage > 80 ? 'danger' : stat.percentage > 60 ? 'warning' : 'success';
        
        row.innerHTML = `
            <td>${stat.name}</td>
            <td>${stat.allocated}</td>
            <td>${stat.used}</td>
            <td>${stat.available}</td>
            <td>
                <div class="progress" style="height: 20px;">
                    <div class="progress-bar bg-${progressClass}" role="progressbar" 
                         style="width: ${stat.percentage}%" 
                         aria-valuenow="${stat.percentage}" aria-valuemin="0" aria-valuemax="100">
                        ${stat.percentage}%
                    </div>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

function getStatusClass(status) {
    switch(status) {
        case 'PIC':
        case 'SIC':
        case 'Cabin Server':
            return 'primary';
        case 'Vacation':
            return 'warning';
        case 'Off Duty':
            return 'secondary';
        case 'Recurrent':
        case 'Training':
            return 'info';
        default:
            return 'light';
    }
}

function highlightOverlapDays() {
    const overlaps = detectOverlapDays();
    console.log('Detected overlaps:', overlaps.length);
}

function highlightToday() {
    // This would highlight today in the timeline
    console.log('Highlighting today in timeline');
}

function addMonthSeparators() {
    // Month separators would be handled by timeline styling
    console.log('Month separators handled by timeline');
}

// Tooltip functions with hover delay to prevent unwanted movement
let tooltipTimeout;
let lastHoverTime = 0;
const HOVER_THROTTLE_MS = 50;
let lastHoveredItem = null;
function showTooltip(properties) {
    const now = Date.now();
    if (now - lastHoverTime < HOVER_THROTTLE_MS) return;
    lastHoverTime = now;

    const currentItemId = properties.item;

    // Skip if hovering over the same item again
    if (lastHoveredItem === currentItemId) return;
    lastHoveredItem = currentItemId;

    clearTimeout(tooltipTimeout);
    tooltipTimeout = setTimeout(() => {
        const item = items.get(currentItemId);
        if (!item) return;

        const pilot = pilots.find(p => p.id === item.pilotId);
        if (!pilot) return;

        const startDate = new Date(item.start);
        const endDate = new Date(item.end);
        const duration = Math.floor((endDate - startDate) / (1000 * 60 * 60 * 24));

        let tooltip = document.getElementById('tooltip');
        if (!tooltip) {
            tooltip = document.createElement('div');
            tooltip.id = 'tooltip';
            tooltip.style.cssText = `
                position: absolute;
                background: rgba(0, 0, 0, 0.9);
                color: white;
                padding: 8px 12px;
                border-radius: 6px;
                font-size: 12px;
                z-index: 10000;
                pointer-events: none;
                max-width: 200px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                opacity: 0;
                transition: opacity 0.2s ease;
            `;
            document.body.appendChild(tooltip);
        }

        tooltip.innerHTML = `
            <strong>${pilot.name}</strong><br>
            ${getRoleDisplayName(item.role)}<br>
            ${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}<br>
            Duration: ${duration} day${duration !== 1 ? 's' : ''}
        `;

        tooltip.style.left = properties.event.pageX + 10 + 'px';
        tooltip.style.top = properties.event.pageY - 10 + 'px';
        tooltip.style.opacity = '1';
        tooltip.style.display = 'block';
    }, 100); // Slightly faster than before
}
function hideTooltip() {
    clearTimeout(tooltipTimeout);
    lastHoveredItem = null;

    const tooltip = document.getElementById('tooltip');
    if (tooltip) {
        tooltip.style.opacity = '0';
        setTimeout(() => {
            tooltip.style.display = 'none';
        }, 200);
    }
}

function getRoleDisplayName(role) {
    const roleNames = {
        'P': 'PIC (Pilot in Command)',
        'S': 'SIC (Second in Command)',
        'H': 'Cabin Server',
        'V': 'Vacation',
        'X': 'Off Duty',
        'R': 'Recurrent Training',
        'T': 'Training',
        'I': 'Incentive'
    };
    return roleNames[role] || role;
}

// Context menu functions
function showContextMenu(x, y, itemId) {
    let contextMenu = document.getElementById('contextMenu');
    if (!contextMenu) {
        createContextMenu();
        contextMenu = document.getElementById('contextMenu');
    }
    
    contextTargetItem = itemId;
    contextMenu.style.left = x + 'px';
    contextMenu.style.top = y + 'px';
    contextMenu.style.display = 'block';
    
    // Close menu on outside click
    setTimeout(() => {
        document.addEventListener('click', hideContextMenu, { once: true });
    }, 10);
}

function hideContextMenu() {
    const contextMenu = document.getElementById('contextMenu');
    if (contextMenu) {
        contextMenu.style.display = 'none';
    }
    contextTargetItem = null;
}

function createContextMenu() {
    const menu = document.createElement('div');
    menu.id = 'contextMenu';
    menu.className = 'context-menu';
    menu.style.cssText = `
        position: absolute;
        background: white;
        border: 1px solid #ccc;
        border-radius: 4px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        display: none;
        z-index: 10000;
        min-width: 150px;
    `;
    
    const roles = [
        { code: 'P', name: 'PIC' },
        { code: 'S', name: 'SIC' },
        { code: 'H', name: 'Cabin Server' },
        { code: 'V', name: 'Vacation' },
        { code: 'X', name: 'Off Duty' },
        { code: 'R', name: 'Recurrent' },
        { code: 'T', name: 'Training' }
    ];
    
    menu.innerHTML = `
        <div style="padding: 8px; font-weight: bold; border-bottom: 1px solid #eee;">Change Role</div>
        ${roles.map(role => `
            <div style="padding: 8px; cursor: pointer; hover:background: #f5f5f5;" data-role="${role.code}">
                ${role.name}
            </div>
        `).join('')}
        <div style="border-top: 1px solid #eee; margin: 4px 0;"></div>
        <div style="padding: 8px; cursor: pointer;" data-action="copy">Copy Block</div>
        <div style="padding: 8px; cursor: pointer;" data-action="paste">Paste Block</div>
        <div style="padding: 8px; cursor: pointer;" data-action="delete">Delete Block</div>
    `;
    
    // Add click handlers
    menu.addEventListener('click', handleContextMenuClick);
    
    document.body.appendChild(menu);
}

function handleContextMenuClick(event) {
    const target = event.target;
    const role = target.dataset.role;
    const action = target.dataset.action;
    
    if (role && contextTargetItem) {
        changeItemRole(contextTargetItem, role);
    } else if (action === 'copy' && contextTargetItem) {
        copyBlock(contextTargetItem);
    } else if (action === 'paste' && contextTargetItem && copiedBlock) {
        pasteBlock(contextTargetItem);
    } else if (action === 'delete' && contextTargetItem) {
        deleteBlock(contextTargetItem);
    }
    
    hideContextMenu();
}

function changeItemRole(itemId, newRole) {
    const item = items.get(itemId);
    if (!item) return;
    
    item.role = newRole;
    item.className = getRoleClass(newRole);
    item.content = getRoleDisplayName(newRole);
    
    items.update(item);
    
    // Update in memory and server
    const fakeProperties = { id: itemId };
    updateInMemoryData(fakeProperties);
    updateScheduleBlock(fakeProperties, 'role-change');
    renderPerformanceTables();
}

function copyBlock(itemId) {
    const item = items.get(itemId);
    if (!item) return;
    
    copiedBlock = {
        role: item.role,
        pilotId: item.pilotId,
        duration: Math.floor((item.end - item.start) / (1000 * 60 * 60 * 24))
    };
    
    console.log('Copied block:', copiedBlock);
    showNotification('Block copied to clipboard');
}

function pasteBlock(itemId) {
    if (!copiedBlock) return;
    
    const item = items.get(itemId);
    if (!item) return;
    
    // Update the target block with copied properties
    item.role = copiedBlock.role;
    item.className = getRoleClass(copiedBlock.role);
    item.content = getRoleDisplayName(copiedBlock.role);
    
    // Update the duration if needed
    const currentDuration = Math.floor((item.end - item.start) / (1000 * 60 * 60 * 24));
    if (currentDuration !== copiedBlock.duration) {
        const newEnd = new Date(item.start.getTime() + (copiedBlock.duration * 24 * 60 * 60 * 1000));
        item.end = newEnd;
    }
    
    items.update(item);
    
    // Update in memory and server
    const fakeProperties = { id: itemId };
    updateInMemoryData(fakeProperties);
    updateScheduleBlock(fakeProperties, 'paste');
    renderPerformanceTables();
    
    console.log('Pasted block:', copiedBlock);
    showNotification('Block pasted successfully');
}

function deleteBlock(itemId) {
    if (confirm('Are you sure you want to delete this block?')) {
        items.remove(itemId);
        console.log('Block deleted:', itemId);
        renderPerformanceTables();
    }
}

function showNotification(message) {
    console.log('Notification:', message);
}

// CSV Export function
function exportTimelineToCSV() {
    const rows = [['Pilot', 'Start', 'Length', 'Role', 'Start Date', 'End Date']];
    
    pilots.forEach(pilot => {
        if (pilot.blocks) {
            pilot.blocks.forEach(block => {
                const startDate = new Date(YEAR, 0, 1);
                startDate.setDate(startDate.getDate() + block.start);
                const endDate = new Date(startDate);
                endDate.setDate(endDate.getDate() + block.length - 1);
                
                rows.push([
                    pilot.name,
                    block.start,
                    block.length,
                    block.role,
                    startDate.toLocaleDateString(),
                    endDate.toLocaleDateString()
                ]);
            });
        }
    });
    
    const csvContent = rows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `schedule_export_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

// Initialize when DOM is loaded  
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing FLAPS timeline...');
    init();
});