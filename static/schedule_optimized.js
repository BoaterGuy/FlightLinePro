// FLAPS - Optimized vis-timeline Implementation
// Focus on performance and stability while maintaining all interactive features

let timeline;
let pilotsData = [];
let timelineData = null;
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
        
        // Optimized timeline options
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
            
            // Timeline range
            start: new Date(YEAR, 0, 1),
            end: new Date(YEAR, 11, 31),
            
            // Visual settings
            showCurrentTime: true,
            zoomMin: 1000 * 60 * 60 * 24, // 1 day
            zoomMax: 1000 * 60 * 60 * 24 * 365, // 1 year
            
            // Groups
            groupOrder: 'id',
            
            // Items
            type: 'range',
            align: 'center',
            
            // Snap function for day-level precision
            snap: function (date, scale, step) {
                const hour = date.getHours();
                if (hour < 12) {
                    date.setHours(0, 0, 0, 0);
                } else {
                    date.setHours(0, 0, 0, 0);
                    date.setDate(date.getDate() + 1);
                }
                return date;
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
        
        console.log('Timeline successfully initialized');
        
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
    // Context menu implementation
    console.log('Context menu for item:', itemId);
}

function updateScheduleData(properties) {
    // Update the underlying data structure
    console.log('Updating schedule data:', properties);
}

function updatePerformanceTables() {
    // Update performance and PTO tables
    console.log('Updating performance tables');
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