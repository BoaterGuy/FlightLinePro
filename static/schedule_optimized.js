// FLAPS - Enhanced vis-timeline Implementation
// Full interactive features: drag/drop, copy/paste, right-click, overlap detection

let timeline;
let pilotsData = [];
let timelineData = null;
let copiedItem = null;
let currentViewMode = 'timeline'; // 'timeline' or 'calendar'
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
    'P': 'PIC',
    'S': 'SIC', 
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
        initializeTimeline();
        updatePerformanceTables();
        
    } catch (error) {
        console.error('Error loading schedule data:', error);
        showError('Failed to load schedule data: ' + error.message);
    }
}

// Initialize optimized vis-timeline
function initializeTimeline() {
    const container = document.getElementById('timeline');
    
    if (!container) {
        console.error('Timeline container not found!');
        return;
    }

    if (typeof vis === 'undefined') {
        console.error('vis-timeline library not loaded!');
        showError('Timeline library failed to load');
        return;
    }

    try {
        // Convert data for timeline
        const { items, groups } = convertToTimelineData();
        
        console.log('Initializing timeline with', items.length, 'items and', groups.length, 'groups');
        
        // Optimized timeline options with daily granularity focus
        const options = {
            // Performance optimizations
            animation: false,
            throttleRedraw: 100,
            drawPoints: false,
            
            // Interaction settings
            editable: {
                add: true,
                updateTime: true,
                updateGroup: true,
                remove: true
            },
            
            // Timeline range - start with current month for daily detail
            start: new Date(YEAR, new Date().getMonth(), 1),
            end: new Date(YEAR, new Date().getMonth() + 1, 0),
            
            // Force initial zoom for daily granularity
            zoomKey: 'ctrlKey',
            
            // Visual settings for daily granularity
            showCurrentTime: true,
            zoomMin: 1000 * 60 * 60 * 12, // 12 hours minimum zoom for daily detail
            zoomMax: 1000 * 60 * 60 * 24 * 365, // 1 year maximum zoom
            
            // Force daily scale
            orientation: 'top',
            
            // Time axis configuration for daily view
            timeAxis: { scale: 'day', step: 1 },
            
            // Groups
            groupOrder: 'id',
            
            // Items
            type: 'range',
            align: 'center',
            
            // Snap function for precise day boundaries
            snap: function (date, scale, step) {
                // Always snap to midnight (start of day)
                date.setHours(0, 0, 0, 0);
                return date;
            },
            
            // Format for time axis labels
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
            },
            
            // Tooltip configuration
            tooltip: {
                followMouse: false,
                overflowMethod: 'cap'
            }
        };
        
        // Create timeline
        timeline = new vis.Timeline(container, items, groups, options);
        
        // Event handlers with debouncing
        let moveTimeout = null;
        
        timeline.on('itemover', function(properties) {
            clearTimeout(moveTimeout);
            moveTimeout = setTimeout(() => {
                handleItemHover(properties);
            }, 50);
        });
        
        timeline.on('itemout', function(properties) {
            clearTimeout(moveTimeout);
            moveTimeout = setTimeout(() => {
                hideTooltip();
            }, 50);
        });
        
        timeline.on('move', function(properties) {
            handleItemMove(properties);
        });
        
        timeline.on('moved', function(properties) {
            handleItemMoved(properties);
        });
        
        timeline.on('select', function(properties) {
            handleItemSelect(properties);
        });
        
        // Right-click context menu
        timeline.on('contextmenu', function(properties) {
            handleContextMenu(properties);
        });
        
        // Copy/paste keyboard shortcuts
        document.addEventListener('keydown', function(event) {
            if (event.ctrlKey || event.metaKey) {
                if (event.key === 'c') {
                    copySelectedItem();
                } else if (event.key === 'v') {
                    pasteItem();
                }
            }
        });
        
        console.log('Timeline successfully initialized');
        
        // Set initial zoom to show current month with daily granularity
        setTimeout(() => {
            setMonthlyView();
            // Ensure optimal daily zoom level
            timeline.zoomIn(0.3);
        }, 200);
        
    } catch (error) {
        console.error('Error initializing timeline:', error);
        showError('Failed to initialize timeline: ' + error.message);
    }
}

// Convert schedule data to timeline format
function convertToTimelineData() {
    const items = [];
    const groups = [];
    
    // Create groups for each pilot
    pilotsData.forEach(pilot => {
        groups.push({
            id: pilot.id,
            content: `${pilot.name}<br><small>${pilot.crew_role || 'pilot'}</small>`,
            style: 'background: rgba(255,255,255,0.05); border-radius: 8px; padding: 8px;'
        });
        
        // Convert schedule to timeline items
        const blocks = convertScheduleToBlocks(pilot.schedule);
        
        blocks.forEach((block, index) => {
            const startDate = new Date(YEAR, 0, 1);
            startDate.setDate(startDate.getDate() + block.start);
            
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + block.length);
            
            const roleColor = ROLE_COLORS[block.role] || ROLE_COLORS['X'];
            const roleName = ROLE_NAMES[block.role] || block.role;
            
            items.push({
                id: `${pilot.id}-${index}`,
                group: pilot.id,
                content: roleName,
                start: startDate,
                end: endDate,
                type: 'range',
                className: `role-${block.role}`,
                style: `
                    background-color: ${roleColor.bg};
                    border-color: ${roleColor.border};
                    color: ${roleColor.text};
                    border-radius: 6px;
                    border-width: 2px;
                    font-weight: 500;
                    font-size: 11px;
                `,
                title: `${pilot.name}: ${roleName} (${block.length} day${block.length > 1 ? 's' : ''})`
            });
        });
    });
    
    return { items, groups };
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

// Event handlers
function handleItemHover(properties) {
    const item = timeline.itemsData.get(properties.item);
    if (item) {
        showTooltip(properties.event, item);
    }
}

function handleItemMove(properties) {
    // Provide visual feedback during move
    console.log('Moving item:', properties.item);
}

function handleItemMoved(properties) {
    // Update data after move
    updateScheduleData(properties);
}

function handleItemSelect(properties) {
    console.log('Selected items:', properties.items);
}

function handleContextMenu(properties) {
    properties.event.preventDefault();
    if (properties.item) {
        showContextMenu(properties.event, properties.item);
    } else if (properties.group) {
        showEmptyContextMenu(properties.event, properties.group, properties.time);
    }
}

// Utility functions
function showTooltip(event, item) {
    hideTooltip();
    
    const tooltip = document.createElement('div');
    tooltip.id = 'timeline-tooltip';
    tooltip.style.cssText = `
        position: fixed;
        background: rgba(0,0,0,0.9);
        color: white;
        padding: 8px 12px;
        border-radius: 6px;
        font-size: 12px;
        z-index: 10000;
        pointer-events: none;
        border: 1px solid rgba(255,255,255,0.2);
        backdrop-filter: blur(10px);
    `;
    tooltip.textContent = item.title;
    
    document.body.appendChild(tooltip);
    
    const rect = tooltip.getBoundingClientRect();
    tooltip.style.left = Math.min(event.clientX, window.innerWidth - rect.width - 10) + 'px';
    tooltip.style.top = (event.clientY - rect.height - 10) + 'px';
}

function hideTooltip() {
    const tooltip = document.getElementById('timeline-tooltip');
    if (tooltip) {
        tooltip.remove();
    }
}

function showContextMenu(event, itemId) {
    // Remove existing context menu
    removeContextMenu();
    
    const item = timeline.itemsData.get(itemId);
    if (!item) return;
    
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
                    changeItemRole(itemId, menuItem.role);
                } else if (menuItem.action === 'copy') {
                    copyItem(itemId);
                } else if (menuItem.action === 'delete') {
                    deleteItem(itemId);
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

function showEmptyContextMenu(event, groupId, time) {
    // Context menu for empty space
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
        { text: 'Create PIC Assignment', role: 'P', icon: 'fas fa-user-tie' },
        { text: 'Create SIC Assignment', role: 'S', icon: 'fas fa-user' },
        { text: 'Create Cabin Server', role: 'H', icon: 'fas fa-coffee' },
        { text: 'Create Vacation', role: 'V', icon: 'fas fa-umbrella-beach' },
        { text: '---' },
        { text: 'Paste', action: 'paste', icon: 'fas fa-paste', disabled: !copiedItem }
    ];
    
    menuItems.forEach(menuItem => {
        if (menuItem.text === '---') {
            const separator = document.createElement('div');
            separator.style.cssText = 'height: 1px; background: rgba(255, 255, 255, 0.1); margin: 4px 0;';
            menu.appendChild(separator);
        } else {
            const item = document.createElement('div');
            const disabled = menuItem.disabled ? 'opacity: 0.5; pointer-events: none;' : '';
            item.style.cssText = `
                padding: 8px 16px;
                cursor: pointer;
                color: #e2e8f0;
                font-size: 13px;
                display: flex;
                align-items: center;
                gap: 8px;
                ${disabled}
            `;
            item.innerHTML = `<i class="${menuItem.icon}"></i>${menuItem.text}`;
            
            if (!menuItem.disabled) {
                item.addEventListener('mouseenter', () => {
                    item.style.background = 'rgba(255, 255, 255, 0.1)';
                });
                item.addEventListener('mouseleave', () => {
                    item.style.background = 'transparent';
                });
                
                item.addEventListener('click', () => {
                    if (menuItem.role) {
                        createNewItem(groupId, time, menuItem.role);
                    } else if (menuItem.action === 'paste') {
                        pasteItemAt(groupId, time);
                    }
                    removeContextMenu();
                });
            }
            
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

function removeContextMenu() {
    const menu = document.getElementById('context-menu');
    if (menu) {
        menu.remove();
    }
}

function updateScheduleData(properties) {
    // Update the underlying data structure
    console.log('Updating schedule data:', properties);
}

function updatePerformanceTables() {
    // Update performance and PTO tables
    console.log('Updating performance tables');
}

// Interactive functions
function changeItemRole(itemId, newRole) {
    const item = timeline.itemsData.get(itemId);
    if (!item) return;
    
    const roleColor = ROLE_COLORS[newRole] || ROLE_COLORS['X'];
    const roleName = ROLE_NAMES[newRole] || newRole;
    
    timeline.itemsData.update({
        id: itemId,
        content: roleName,
        style: `
            background-color: ${roleColor.bg};
            border-color: ${roleColor.border};
            color: ${roleColor.text};
            border-radius: 6px;
            border-width: 2px;
            font-weight: 500;
            font-size: 11px;
        `
    });
    
    console.log(`Changed item ${itemId} to role ${newRole}`);
    checkForOverlaps();
}

function copyItem(itemId) {
    const item = timeline.itemsData.get(itemId);
    if (item) {
        copiedItem = { ...item };
        showNotification('Item copied! Use Ctrl+V or right-click to paste.');
    }
}

function copySelectedItem() {
    const selection = timeline.getSelection();
    if (selection.length > 0) {
        copyItem(selection[0]);
    }
}

function pasteItem() {
    if (!copiedItem) {
        showNotification('No item copied!', 'warning');
        return;
    }
    
    const selection = timeline.getSelection();
    if (selection.length > 0) {
        const targetItem = timeline.itemsData.get(selection[0]);
        if (targetItem) {
            pasteItemAt(targetItem.group, targetItem.start);
        }
    }
}

function pasteItemAt(groupId, time) {
    if (!copiedItem) {
        showNotification('No item copied!', 'warning');
        return;
    }
    
    const duration = new Date(copiedItem.end) - new Date(copiedItem.start);
    const newEnd = new Date(time.getTime() + duration);
    
    const newItemId = `${groupId}-${Date.now()}`;
    const newItem = {
        ...copiedItem,
        id: newItemId,
        group: groupId,
        start: time,
        end: newEnd
    };
    
    timeline.itemsData.add(newItem);
    showNotification('Item pasted successfully!', 'success');
    checkForOverlaps();
}

function deleteItem(itemId) {
    if (confirm('Delete this schedule item?')) {
        timeline.itemsData.remove(itemId);
        showNotification('Item deleted', 'info');
        checkForOverlaps();
    }
}

function createNewItem(groupId, time, role) {
    const roleColor = ROLE_COLORS[role] || ROLE_COLORS['X'];
    const roleName = ROLE_NAMES[role] || role;
    const endTime = new Date(time.getTime() + 24 * 60 * 60 * 1000); // 1 day duration
    
    const newItemId = `${groupId}-${Date.now()}`;
    const newItem = {
        id: newItemId,
        group: groupId,
        content: roleName,
        start: time,
        end: endTime,
        type: 'range',
        className: `role-${role}`,
        style: `
            background-color: ${roleColor.bg};
            border-color: ${roleColor.border};
            color: ${roleColor.text};
            border-radius: 6px;
            border-width: 2px;
            font-weight: 500;
            font-size: 11px;
        `,
        title: `${roleName} (1 day)`
    };
    
    timeline.itemsData.add(newItem);
    showNotification(`Created ${roleName} assignment`, 'success');
    checkForOverlaps();
}

function checkForOverlaps() {
    const items = timeline.itemsData.get();
    const overlaps = [];
    
    // Group items by resource/pilot
    const itemsByGroup = {};
    items.forEach(item => {
        if (!itemsByGroup[item.group]) {
            itemsByGroup[item.group] = [];
        }
        itemsByGroup[item.group].push(item);
    });
    
    // Check for overlaps within each group
    Object.keys(itemsByGroup).forEach(groupId => {
        const groupItems = itemsByGroup[groupId];
        for (let i = 0; i < groupItems.length; i++) {
            for (let j = i + 1; j < groupItems.length; j++) {
                const item1 = groupItems[i];
                const item2 = groupItems[j];
                
                const start1 = new Date(item1.start);
                const end1 = new Date(item1.end);
                const start2 = new Date(item2.start);
                const end2 = new Date(item2.end);
                
                // Check if they overlap
                if (start1 < end2 && start2 < end1) {
                    overlaps.push({ item1, item2, group: groupId });
                }
            }
        }
    });
    
    // Highlight overlapping items
    items.forEach(item => {
        const isOverlapping = overlaps.some(overlap => 
            overlap.item1.id === item.id || overlap.item2.id === item.id
        );
        
        if (isOverlapping) {
            // Add red border to overlapping items
            const currentStyle = item.style || '';
            if (!currentStyle.includes('border: 3px solid #ef4444')) {
                timeline.itemsData.update({
                    id: item.id,
                    style: currentStyle + '; border: 3px solid #ef4444 !important;'
                });
            }
        } else {
            // Remove overlap styling
            const currentStyle = item.style || '';
            if (currentStyle.includes('border: 3px solid #ef4444')) {
                timeline.itemsData.update({
                    id: item.id,
                    style: currentStyle.replace('; border: 3px solid #ef4444 !important;', '')
                });
            }
        }
    });
    
    if (overlaps.length > 0) {
        showNotification(`Found ${overlaps.length} schedule overlap${overlaps.length > 1 ? 's' : ''}!`, 'warning');
    }
}

// View mode switching
function setViewMode(mode) {
    currentViewMode = mode;
    
    const timelineBtn = document.getElementById('timeline-mode-btn');
    const calendarBtn = document.getElementById('calendar-mode-btn');
    const timelineView = document.getElementById('timeline');
    const calendarView = document.getElementById('calendar-view');
    const timelineControls = document.getElementById('timeline-controls');
    
    if (mode === 'timeline') {
        timelineBtn.classList.add('active');
        calendarBtn.classList.remove('active');
        timelineView.style.display = 'block';
        calendarView.style.display = 'none';
        timelineControls.style.display = 'block';
    } else {
        calendarBtn.classList.add('active');
        timelineBtn.classList.remove('active');
        timelineView.style.display = 'none';
        calendarView.style.display = 'block';
        timelineControls.style.display = 'none';
        initializeStandardCalendar();
    }
}

function initializeStandardCalendar() {
    const calendarContainer = document.getElementById('standard-calendar');
    
    // Simple month calendar implementation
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
    
    generateCalendarGrid();
}

function generateCalendarGrid() {
    const calendarGrid = document.getElementById('calendar-grid');
    if (!calendarGrid) return;
    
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

// View control functions
function setMonthlyView() {
    if (!timeline) return;
    
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    timeline.setWindow(startOfMonth, endOfMonth, {
        animation: false
    });
    
    // Force a specific zoom level for daily granularity
    setTimeout(() => {
        timeline.zoomIn(0.5);
    }, 100);
}

function setView(viewType) {
    if (!timeline) return;
    
    const now = new Date();
    let startDate, endDate;
    
    switch(viewType) {
        case '1month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
            break;
        case '2months':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = new Date(now.getFullYear(), now.getMonth() + 2, 0);
            break;
        case 'quarter':
            const quarterStart = Math.floor(now.getMonth() / 3) * 3;
            startDate = new Date(now.getFullYear(), quarterStart, 1);
            endDate = new Date(now.getFullYear(), quarterStart + 3, 0);
            break;
        case 'year':
            startDate = new Date(now.getFullYear(), 0, 1);
            endDate = new Date(now.getFullYear(), 11, 31);
            break;
        default:
            return;
    }
    
    timeline.setWindow(startDate, endDate, {
        animation: true
    });
    
    // Update active button
    document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`view-${viewType}`).classList.add('active');
    
    console.log(`Set view to ${viewType}: ${startDate.toDateString()} - ${endDate.toDateString()}`);
}

function showError(message) {
    showNotification(message, 'error');
}

// CSV Export function
function exportToCSV() {
    if (!timeline || !pilotsData.length) {
        showNotification('No data to export', 'warning');
        return;
    }
    
    const items = timeline.itemsData.get();
    let csvContent = 'Pilot,Start Date,End Date,Role,Duration (Days)\n';
    
    items.forEach(item => {
        const pilot = pilotsData.find(p => p.id.toString() === item.group);
        const pilotName = pilot ? pilot.name : 'Unknown';
        const startDate = new Date(item.start).toLocaleDateString();
        const endDate = new Date(item.end).toLocaleDateString();
        const duration = Math.ceil((new Date(item.end) - new Date(item.start)) / (1000 * 60 * 60 * 24));
        
        csvContent += `"${pilotName}","${startDate}","${endDate}","${item.content}",${duration}\n`;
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