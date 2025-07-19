// Minimal Interactive Schedule - Clean Implementation
let pilots = [];
let totalDays = 365; // Always load full year
let visibleDays = 31; // Current viewport window
let pxPerDay = 40;
let currentViewMode = '1month'; // '1month', '2months', 'quarter'
let currentDate = new Date();
let scrollOffset = 0;
let startDate = new Date(); // The actual start date for the schedule (beginning of year)

// Performance optimization: Virtual scrolling - show more days for better UX
let virtualStartDay = 0;
let virtualEndDay = 180; // Show 6 months initially for better scrolling experience

// Sample data for immediate testing
async function loadScheduleData() {
    try {
        console.log('Loading schedule data from database...');
        const response = await fetch('/api/schedule');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Database data loaded:', data);
        
        // Convert database format to blocks format for better performance
        pilots = data.map(pilot => {
            const blocks = convertScheduleToBlocks(pilot.schedule || []);
            console.log(`Pilot ${pilot.name} converted to ${blocks.length} blocks:`, blocks);
            return {
                id: pilot.id,
                name: pilot.name,
                role: pilot.role,
                blocks: blocks
            };
        });
        
        return pilots;
    } catch (error) {
        console.error('Failed to load database data:', error);
        // Fallback to sample data only if database fails
        console.log('Using fallback sample data');
        initSampleData();
        return pilots;
    }
}

function convertScheduleToBlocks(schedule) {
    const blocks = [];
    let currentBlock = null;
    
    console.log('Converting schedule array of length:', schedule.length, 'First 10 items:', schedule.slice(0, 10));
    
    for (let i = 0; i < schedule.length; i++) {
        const role = schedule[i];
        
        if (role && role !== '' && role !== null && role !== undefined) {
            if (currentBlock && currentBlock.role === role) {
                // Extend current block
                currentBlock.length++;
            } else {
                // Start new block
                if (currentBlock) {
                    blocks.push(currentBlock);
                }
                currentBlock = {
                    start: i,
                    length: 1,
                    role: role
                };
            }
        } else {
            // End current block if role is empty
            if (currentBlock) {
                blocks.push(currentBlock);
                currentBlock = null;
            }
        }
    }
    
    // Add the last block if it exists
    if (currentBlock) {
        blocks.push(currentBlock);
    }
    
    console.log('Converted to blocks:', blocks);
    return blocks;
}

function initSampleData() {
    // Fallback sample data with reduced complexity
    pilots = [
        {
            id: 'MMOT',
            name: 'Mike Motsis',
            blocks: [
                { start: 0, length: 2, role: 'P' },
                { start: 5, length: 4, role: 'S' },
                { start: 12, length: 3, role: 'V' },
                { start: 20, length: 5, role: 'P' }
            ]
        },
        {
            id: 'BOOH',
            name: 'Dylan Booher',
            blocks: [
                { start: 2, length: 3, role: 'S' },
                { start: 8, length: 2, role: 'H' },
                { start: 15, length: 4, role: 'P' },
                { start: 25, length: 2, role: 'X' }
            ]
        },
        {
            id: 'JOHN',
            name: 'John Smith',
            blocks: [
                { start: 1, length: 3, role: 'P' },
                { start: 7, length: 2, role: 'R' },
                { start: 14, length: 3, role: 'S' },
                { start: 22, length: 4, role: 'H' }
            ]
        },
        {
            id: 'SARA',
            name: 'Sara Williams',
            blocks: [
                { start: 3, length: 2, role: 'H' },
                { start: 9, length: 5, role: 'P' },
                { start: 18, length: 2, role: 'I' },
                { start: 28, length: 3, role: 'V' }
            ]
        }
    ];
}

function generateYearlyBlocks(pilotId) {
    const blocks = [];
    const roles = ['P', 'S', 'H', 'V', 'R', 'I', 'X'];
    let currentDay = 0;
    
    // Generate realistic schedule blocks throughout the year
    while (currentDay < totalDays) {
        const blockLength = Math.floor(Math.random() * 6) + 1; // 1-6 days
        const role = roles[Math.floor(Math.random() * roles.length)];
        
        // Ensure we don't exceed total days
        const actualLength = Math.min(blockLength, totalDays - currentDay);
        
        blocks.push({
            start: currentDay,
            length: actualLength,
            role: role
        });
        
        currentDay += actualLength;
        
        // Add occasional gaps (off days)
        if (Math.random() > 0.8 && currentDay < totalDays) {
            currentDay += Math.floor(Math.random() * 2) + 1; // 1-2 day gap
        }
    }
    
    return blocks;
}

// Role styling function with bubble design
function getBarStyles(role) {
    const styles = {
        position: 'absolute',
        height: '28px',
        top: '6px',
        borderRadius: '14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        fontWeight: 'bold',
        fontSize: '0.8rem',
        cursor: 'grab',
        zIndex: '5',
        boxShadow: '0 4px 8px rgba(0,0,0,0.3)',
        border: '2px solid rgba(255,255,255,0.2)',
        backdropFilter: 'blur(10px)',
        transition: 'all 0.2s ease',
        userSelect: 'none'
    };

    switch(role) {
        case 'P':
            styles.background = 'linear-gradient(135deg, #1e3a8a, #1d4ed8)';
            break;
        case 'S':
            styles.background = 'linear-gradient(135deg, #87ceeb, #4682b4)';
            styles.color = '#2c3e50';
            styles.border = '1px solid #2c3e50';
            break;
        case 'H':
            styles.background = 'linear-gradient(135deg, #f39c12, #e67e22)';
            break;
        case 'X':
            styles.background = 'linear-gradient(135deg, #95a5a6, #7f8c8d)';
            break;
        case 'V':
            styles.background = 'linear-gradient(135deg, #f1c40f, #e67e22)';
            break;
        case 'T':
            styles.background = 'linear-gradient(135deg, #9b59b6, #8e44ad)';
            break;
        case 'R':
            styles.background = 'linear-gradient(135deg, #663399, #4b0082)';
            break;
        case 'I':
            styles.background = 'linear-gradient(135deg, #27ae60, #1e8449)';
            break;
        default:
            styles.background = '#95a5a6';
    }
    
    return styles;
}

// Apply styles to element
function applyStyles(element, styles) {
    Object.assign(element.style, styles);
}

// Main render function
function renderSchedule() {
    console.log('🔄 renderSchedule called, visibleDays=', visibleDays);
    console.log('Rendering schedule with', pilots.length, 'pilots and', visibleDays, 'days');
    
    const table = document.getElementById('scheduleTable');
    if (!table) {
        console.error('Schedule table not found');
        return;
    }
    
    // Clear and rebuild the entire table
    table.innerHTML = '';

    // Set consistent pixel per day - don't change based on viewport
    // This ensures consistent spacing regardless of zoom level
    pxPerDay = 40;

    // Build header
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    
    // Pilot column header
    const pilotHeader = document.createElement('th');
    pilotHeader.textContent = 'Pilot';
    pilotHeader.style.cssText = `
        width: 120px; 
        position: sticky; 
        left: 0; 
        background: linear-gradient(135deg, #1e293b 0%, #334155 100%); 
        z-index: 10;
        border-right: 2px solid rgba(59, 130, 246, 0.3);
        color: #e2e8f0;
        padding: 8px 12px;
        box-shadow: 2px 0 8px rgba(0, 0, 0, 0.3);
        font-weight: bold;
    `;
    headerRow.appendChild(pilotHeader);
    
    // Date headers with virtual scrolling for performance
    const renderStart = Math.max(0, virtualStartDay);
    const renderEnd = Math.min(totalDays, virtualEndDay);
    
    for (let i = renderStart; i < renderEnd; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        const dayNum = date.getDate();
        const weekday = date.toLocaleDateString('en-US', {weekday: 'narrow'});
        const monthName = date.toLocaleDateString('en-US', { month: 'short' });
        
        const th = document.createElement('th');
        th.innerHTML = `${dayNum}<br>${weekday}<br><span style="font-size: 0.6rem; opacity: 0.7;">${monthName}</span>`;
        th.style.cssText = `width: ${pxPerDay}px; font-size: 0.8em; text-align: center;`;
        
        // Weekend styling
        if (date.getDay() === 0 || date.getDay() === 6) {
            th.style.background = 'rgba(255, 193, 7, 0.1)';
            th.style.color = '#f59e0b';
            th.style.fontWeight = 'bold';
        }
        
        // Add month boundary indication
        if (i > 0) {
            const prevDate = new Date(startDate);
            prevDate.setDate(startDate.getDate() + i - 1);
            if (date.getMonth() !== prevDate.getMonth()) {
                th.style.borderLeft = '4px solid rgba(59, 130, 246, 0.8)';
                th.style.paddingLeft = '6px';
                th.style.background = th.style.background || 'rgba(59, 130, 246, 0.1)';
            }
        }
        
        headerRow.appendChild(th);
    }
    
    thead.appendChild(headerRow);
    table.appendChild(thead);
    
    // Build body
    const tbody = document.createElement('tbody');
    tbody.id = 'scheduleTableBody';
    
    pilots.forEach(pilot => {
        const row = document.createElement('tr');
        
        // Pilot name cell
        const nameCell = document.createElement('td');
        nameCell.textContent = pilot.id;
        nameCell.style.cssText = `
            width: 120px;
            position: sticky;
            left: 0;
            background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
            font-weight: bold;
            z-index: 10;
            border-right: 2px solid rgba(59, 130, 246, 0.3);
            color: #e2e8f0;
            padding: 8px 12px;
            box-shadow: 2px 0 8px rgba(0, 0, 0, 0.3);
        `;
        row.appendChild(nameCell);
        
        // Schedule container cell - virtual scrolling width
        const scheduleCell = document.createElement('td');
        scheduleCell.colSpan = renderEnd - renderStart;
        scheduleCell.style.position = 'relative';
        scheduleCell.style.height = '40px';
        scheduleCell.style.width = `${(renderEnd - renderStart) * pxPerDay}px`;
        
        // Add blocks - only render visible ones
        if (pilot.blocks) {
            pilot.blocks.forEach(block => {
                // Only render blocks that are visible in current window
                if (block.start + block.length < renderStart || block.start >= renderEnd) {
                    return; // Skip blocks outside visible range
                }
                const bar = document.createElement('div');
                bar.className = 'schedule-bar';
                bar.textContent = block.role;
                bar.dataset.pilot = pilot.id;
                bar.dataset.role = block.role;
                
                // Position and size - adjusted for virtual scrolling
                const adjustedStart = Math.max(block.start, renderStart) - renderStart;
                const adjustedEnd = Math.min(block.start + block.length, renderEnd) - renderStart;
                const startX = adjustedStart * pxPerDay;
                const width = (adjustedEnd - adjustedStart) * pxPerDay;
                
                bar.style.left = `${startX}px`;
                bar.style.width = `${width}px`;
                
                // Apply role-based styling
                applyStyles(bar, getBarStyles(block.role));
                
                // Add interactive features
                bar.addEventListener('mouseenter', function(e) {
                    this.style.transform = 'scale(1.05)';
                    this.style.zIndex = '20';
                    showTooltip(e, pilot, block);
                });
                
                bar.addEventListener('mouseleave', function() {
                    this.style.transform = 'scale(1)';
                    this.style.zIndex = '5';
                    hideTooltip();
                });
                
                bar.addEventListener('mousemove', function(e) {
                    updateTooltipPosition(e);
                });
                
                // Add drag functionality
                addDragFunctionality(bar, pilot.id, block);
                
                // Add right-click context menu
                addContextMenu(bar, pilot.id, block);
                
                scheduleCell.appendChild(bar);
            });
        }
        
        // Add empty cell context menu for creating new blocks
        addEmptyCellContextMenu(scheduleCell, pilot.id);
        
        row.appendChild(scheduleCell);
        tbody.appendChild(row);
    });
    
    table.appendChild(tbody);
    console.log('Schedule rendered successfully');
}

// View control functions
function setViewWindow(days) {
    console.log('Setting view to', days, 'days');
    visibleDays = days;
    renderSchedule(); // Re-render after changing view
    addMonthHeaders(); // Re-add month headers
    addMonthSeparators(); // Re-add month separators
    
    // Update button states
    document.querySelectorAll('.btn-outline-primary').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(`view-${days === 31 ? '1month' : days === 62 ? '2months' : 'quarter'}`);
    if (activeBtn) activeBtn.classList.add('active');
}

// Load data function
function loadScheduleData() {
    console.log('Loading schedule data...');
    
    fetch('/api/schedule')
        .then(response => response.json())
        .then(data => {
            console.log('API data received:', data);
            if (data && data.length > 0) {
                // Convert API data to blocks format
                pilots = data.map(pilot => ({
                    id: pilot.id,
                    name: pilot.name,
                    blocks: convertScheduleToBlocks(pilot.schedule || [])
                }));
                console.log('Converted pilots:', pilots);
                renderSchedule();
            }
        })
        .catch(error => {
            console.log('API failed, using sample data:', error);
            initSampleData();
            renderSchedule();
        });
}

// Convert schedule array to blocks
function convertScheduleToBlocks(schedule) {
    const blocks = [];
    let currentBlock = null;
    
    for (let day = 0; day < Math.min(schedule.length, visibleDays); day++) {
        const status = schedule[day] || '';
        
        if (status && status !== '' && status !== ' ') {
            if (!currentBlock || currentBlock.role !== status) {
                if (currentBlock) blocks.push(currentBlock);
                currentBlock = { start: day, length: 1, role: status };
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
    
    if (currentBlock) blocks.push(currentBlock);
    return blocks;
}

// Add month headers
function addMonthHeaders() {
    // Remove existing month headers from scroll container
    document.querySelectorAll('.month-header-row').forEach(h => h.remove());
    
    // Add month headers inside the scroll container so they scroll with content
    const scrollContainer = document.querySelector('.scroll-container');
    if (!scrollContainer) return;
    
    // Create month header row with precise alignment
    const monthRow = document.createElement('div');
    monthRow.className = 'month-header-row';
    monthRow.style.cssText = `
        display: flex;
        margin-bottom: 0;
        padding-left: 120px;
        gap: 0;
        align-items: stretch;
        position: sticky;
        top: 0;
        z-index: 30;
        background: rgba(15, 23, 42, 0.95);
        backdrop-filter: blur(10px);
        border-bottom: 1px solid rgba(59, 130, 246, 0.3);
    `;
    
    // Color variations for different months
    const monthColors = [
        'linear-gradient(135deg, #1e40af, #3b82f6)', // Blue
        'linear-gradient(135deg, #7c3aed, #a855f7)', // Purple  
        'linear-gradient(135deg, #059669, #10b981)', // Green
        'linear-gradient(135deg, #dc2626, #ef4444)', // Red
        'linear-gradient(135deg, #ea580c, #f97316)', // Orange
        'linear-gradient(135deg, #0891b2, #06b6d4)'  // Cyan
    ];
    
    // Calculate exact month spans to match day headers
    const today = new Date();
    let currentMonth = null;
    let monthStart = 0;
    let monthIndex = 0;
    const monthSegments = [];
    
    // Calculate render window for virtual scrolling
    const renderStart = Math.max(0, virtualStartDay);
    const renderEnd = Math.min(totalDays, virtualEndDay);
    
    // First pass: identify all month segments - visible window
    for (let i = renderStart; i < renderEnd; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        const month = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        if (month !== currentMonth) {
            if (currentMonth !== null) {
                monthSegments.push({
                    name: currentMonth,
                    start: monthStart - renderStart,
                    length: i - monthStart,
                    colorIndex: monthIndex
                });
                monthIndex++;
            }
            currentMonth = month;
            monthStart = i;
        }
    }
    
    // Add the last month
    if (currentMonth !== null) {
        monthSegments.push({
            name: currentMonth,
            start: monthStart - renderStart,
            length: renderEnd - monthStart,
            colorIndex: monthIndex
        });
    }
    
    // Create headers with exact pixel alignment
    monthSegments.forEach(segment => {
        const monthHeader = document.createElement('div');
        const exactWidth = segment.length * pxPerDay;
        
        monthHeader.style.cssText = `
            width: ${exactWidth}px;
            min-width: ${exactWidth}px;
            max-width: ${exactWidth}px;
            text-align: center;
            font-weight: bold;
            padding: 8px 4px;
            background: ${monthColors[segment.colorIndex % monthColors.length]};
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            border: 2px solid rgba(255,255,255,0.3);
            font-size: 0.85rem;
            letter-spacing: 0.5px;
            backdrop-filter: blur(8px);
            text-transform: uppercase;
            position: relative;
            overflow: hidden;
            margin-right: 1px;
            display: flex;
            align-items: center;
            justify-content: center;
        `;
        
        // Add subtle inner glow
        monthHeader.innerHTML = `
            <div style="
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: radial-gradient(circle at center, rgba(255,255,255,0.1) 0%, transparent 70%);
                pointer-events: none;
            "></div>
            <span style="position: relative; z-index: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${segment.name}</span>
        `;
        
        monthRow.appendChild(monthHeader);
    });
    
    // Insert month headers at the beginning of scroll container
    scrollContainer.insertBefore(monthRow, scrollContainer.firstChild);
    
    // Add month separators to the schedule table
    addMonthSeparators();
}

function addMonthSeparators() {
    // Remove existing separators
    document.querySelectorAll('.month-separator').forEach(sep => sep.remove());
    
    // Create month separators based on startDate - visible window only
    const renderStart = Math.max(0, virtualStartDay);
    const renderEnd = Math.min(totalDays, virtualEndDay);
    
    for (let i = renderStart + 1; i < renderEnd; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        const prevDate = new Date(startDate);
        prevDate.setDate(startDate.getDate() + i - 1);
        
        if (date.getMonth() !== prevDate.getMonth()) {
            // Add vertical separator line
            const separator = document.createElement('div');
            separator.className = 'month-separator';
            separator.style.cssText = `
                position: absolute;
                left: ${120 + (i - renderStart) * pxPerDay}px;
                top: 0;
                bottom: 0;
                width: 2px;
                background: linear-gradient(to bottom, rgba(59, 130, 246, 0.8), rgba(59, 130, 246, 0.3));
                z-index: 5;
                pointer-events: none;
            `;
            
            const scheduleContainer = document.querySelector('.schedule-container');
            if (scheduleContainer) {
                scheduleContainer.appendChild(separator);
            }
        }
    }
    
    const scheduleTable = document.querySelector('#scheduleTable');
    if (!scheduleTable) return;
    
    // Make table position relative for absolute separators
    scheduleTable.style.position = 'relative';
    
    const today = new Date();
    
    // Find month boundaries and add separators
    for (let i = 1; i < visibleDays; i++) {
        const prevDate = new Date(today);
        prevDate.setDate(prevDate.getDate() + i - 1 + currentOffset);
        const currDate = new Date(today);
        currDate.setDate(currDate.getDate() + i + currentOffset);
        
        const prevMonth = prevDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const currMonth = currDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        if (prevMonth !== currMonth) {
            const separator = document.createElement('div');
            separator.className = 'month-separator';
            separator.style.cssText = `
                position: absolute;
                left: ${120 + i * pxPerDay - 2}px;
                top: 35px;
                bottom: 0;
                width: 3px;
                background: linear-gradient(180deg, 
                    rgba(59, 130, 246, 0.7) 0%, 
                    rgba(147, 51, 234, 0.7) 30%,
                    rgba(16, 185, 129, 0.7) 60%, 
                    rgba(59, 130, 246, 0.7) 100%);
                z-index: 15;
                border-radius: 1.5px;
                box-shadow: 0 0 8px rgba(59, 130, 246, 0.4);
                pointer-events: none;
                opacity: 0.8;
            `;
            
            scheduleTable.appendChild(separator);
        }
    }
}

// Drag functionality
function addDragFunctionality(bar, pilotId, block) {
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let isResizing = false;
    let resizeHandle = null;
    let dragPreview = null;
    let targetRow = null;
    
    // Add resize handles with better visibility
    const leftHandle = document.createElement('div');
    leftHandle.className = 'resize-handle-left';
    leftHandle.style.cssText = `
        position: absolute;
        left: -4px;
        top: 2px;
        width: 8px;
        height: calc(100% - 4px);
        cursor: w-resize;
        background: rgba(255,255,255,0.5);
        border-radius: 4px 0 0 4px;
        opacity: 0;
        transition: opacity 0.3s;
        border: 1px solid rgba(255,255,255,0.7);
    `;
    
    const rightHandle = document.createElement('div');
    rightHandle.className = 'resize-handle-right';
    rightHandle.style.cssText = `
        position: absolute;
        right: -4px;
        top: 2px;
        width: 8px;
        height: calc(100% - 4px);
        cursor: e-resize;
        background: rgba(255,255,255,0.5);
        border-radius: 0 4px 4px 0;
        opacity: 0;
        transition: opacity 0.3s;
        border: 1px solid rgba(255,255,255,0.7);
    `;
    
    bar.appendChild(leftHandle);
    bar.appendChild(rightHandle);
    
    // Show handles on hover
    bar.addEventListener('mouseenter', () => {
        leftHandle.style.opacity = '1';
        rightHandle.style.opacity = '1';
    });
    
    bar.addEventListener('mouseleave', () => {
        if (!isDragging && !isResizing) {
            leftHandle.style.opacity = '0';
            rightHandle.style.opacity = '0';
        }
    });
    
    // Drag functionality
    bar.addEventListener('mousedown', function(e) {
        if (e.target === leftHandle || e.target === rightHandle) {
            isResizing = true;
            resizeHandle = e.target;
        } else {
            isDragging = true;
        }
        
        startX = e.clientX;
        startY = e.clientY;
        startLeft = parseInt(bar.style.left) || 0;
        
        e.preventDefault();
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    });
    
    function handleMouseMove(e) {
        if (isDragging) {
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            // Create drag preview if moving vertically
            if (!dragPreview && Math.abs(deltaY) > 10) {
                createDragPreview(bar, e.clientX, e.clientY);
            }
            
            if (dragPreview) {
                // Update preview position
                dragPreview.style.left = `${e.clientX - 30}px`;
                dragPreview.style.top = `${e.clientY - 15}px`;
                
                // Check for target row
                checkTargetRow(e.clientY);
                
                // Hide original bar during cross-row drag
                bar.style.opacity = '0.3';
            } else {
                // Normal horizontal drag within same row
                const snappedLeft = Math.round((startLeft + deltaX) / pxPerDay) * pxPerDay;
                const newLeft = Math.max(0, Math.min(snappedLeft, (visibleDays - 1) * pxPerDay));
                bar.style.left = `${newLeft}px`;
            }
        } else if (isResizing && resizeHandle) {
            const deltaX = e.clientX - startX;
            const currentWidth = parseInt(bar.style.width) || pxPerDay;
            const currentLeft = parseInt(bar.style.left) || 0;
            
            // Only resize if moved at least half a day width to reduce sensitivity
            const threshold = pxPerDay / 2;
            
            if (resizeHandle === rightHandle && Math.abs(deltaX) > threshold) {
                const daysDelta = Math.round(deltaX / pxPerDay);
                const newWidth = Math.max(pxPerDay, currentWidth + (daysDelta * pxPerDay));
                bar.style.width = `${newWidth}px`;
                startX = e.clientX; // Reset start position
            } else if (resizeHandle === leftHandle && Math.abs(deltaX) > threshold) {
                const daysDelta = Math.round(deltaX / pxPerDay);
                const newLeft = Math.max(0, currentLeft + (daysDelta * pxPerDay));
                const newWidth = Math.max(pxPerDay, currentWidth - (daysDelta * pxPerDay));
                bar.style.left = `${newLeft}px`;
                bar.style.width = `${newWidth}px`;
                startX = e.clientX; // Reset start position
            }
        }
    }
    
    function handleMouseUp(e) {
        if (isDragging && dragPreview) {
            // Handle cross-row drop
            if (targetRow) {
                handleCrossRowDrop(bar, pilotId, block, targetRow, e.clientX);
            }
            
            // Clean up drag preview
            if (dragPreview) {
                dragPreview.remove();
                dragPreview = null;
            }
            
            // Clear target row highlighting
            clearTargetRowHighlighting();
            
            // Restore original bar
            bar.style.opacity = '1';
        }
        
        isDragging = false;
        isResizing = false;
        resizeHandle = null;
        targetRow = null;
        leftHandle.style.opacity = '0';
        rightHandle.style.opacity = '0';
        
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        
        // Update block data for normal moves
        if (!dragPreview) {
            updateBlockFromBar(bar, pilotId, block);
        }
    }
    
    function createDragPreview(originalBar, x, y) {
        dragPreview = document.createElement('div');
        dragPreview.textContent = originalBar.textContent;
        dragPreview.style.cssText = `
            position: fixed;
            left: ${x - 30}px;
            top: ${y - 15}px;
            width: 60px;
            height: 28px;
            z-index: 1000;
            pointer-events: none;
            border-radius: 14px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 0.8rem;
            box-shadow: 0 8px 16px rgba(0,0,0,0.5);
            transform: rotate(-5deg);
            opacity: 0.9;
        `;
        
        // Copy original bar styles
        const originalStyles = getBarStyles(block.role);
        dragPreview.style.background = originalStyles.background;
        
        document.body.appendChild(dragPreview);
    }
    
    function checkTargetRow(mouseY) {
        const rows = document.querySelectorAll('#scheduleTableBody tr');
        clearTargetRowHighlighting();
        
        rows.forEach(row => {
            const rect = row.getBoundingClientRect();
            if (mouseY >= rect.top && mouseY <= rect.bottom) {
                targetRow = row;
                row.style.background = 'rgba(59, 130, 246, 0.2)';
                row.style.transition = 'background 0.2s ease';
            }
        });
    }
    
    function clearTargetRowHighlighting() {
        const rows = document.querySelectorAll('#scheduleTableBody tr');
        rows.forEach(row => {
            row.style.background = '';
            row.style.transition = '';
        });
    }
    
    function handleCrossRowDrop(originalBar, originalPilotId, originalBlock, targetRowElement, mouseX) {
        // Find target pilot ID from the row
        const targetPilotCell = targetRowElement.querySelector('td:first-child');
        const targetPilotId = targetPilotCell.textContent.trim();
        
        if (targetPilotId === originalPilotId) {
            // Same row, just do normal position update
            const scheduleCell = targetRowElement.querySelector('td:last-child');
            const rect = scheduleCell.getBoundingClientRect();
            const offsetX = mouseX - rect.left;
            const newDay = Math.floor(offsetX / pxPerDay);
            
            originalBlock.start = Math.max(0, Math.min(newDay, visibleDays - 1));
            updateBlockFromBar(originalBar, originalPilotId, originalBlock);
            return;
        }
        
        // Show confirmation dialog for cross-pilot moves
        const confirmed = confirm(`Move ${originalBlock.role} block from ${originalPilotId} to ${targetPilotId}?`);
        
        if (confirmed) {
            // Calculate new position
            const scheduleCell = targetRowElement.querySelector('td:last-child');
            const rect = scheduleCell.getBoundingClientRect();
            const offsetX = mouseX - rect.left;
            const newDay = Math.floor(offsetX / pxPerDay);
            
            // Remove from original pilot
            const originalPilot = pilots.find(p => p.id === originalPilotId);
            if (originalPilot && originalPilot.blocks) {
                const index = originalPilot.blocks.indexOf(originalBlock);
                if (index > -1) {
                    originalPilot.blocks.splice(index, 1);
                }
            }
            
            // Add to target pilot
            const targetPilot = pilots.find(p => p.id === targetPilotId);
            if (targetPilot) {
                const newBlock = {
                    start: Math.max(0, Math.min(newDay, visibleDays - 1)),
                    length: originalBlock.length,
                    role: originalBlock.role
                };
                targetPilot.blocks.push(newBlock);
            }
            
            // Re-render the entire schedule
            renderSchedule();
            addMonthHeaders();
            
            console.log(`Moved ${originalBlock.role} block from ${originalPilotId} to ${targetPilotId} at day ${newDay}`);
            showNotification(`Moved block from ${originalPilotId} to ${targetPilotId}`);
        } else {
            // User cancelled, restore original position
            console.log('Cross-pilot move cancelled');
        }
    }
}

// Update block data from bar position
function updateBlockFromBar(bar, pilotId, block) {
    const left = parseInt(bar.style.left) || 0;
    const width = parseInt(bar.style.width) || pxPerDay;
    
    block.start = Math.round(left / pxPerDay);
    block.length = Math.round(width / pxPerDay);
    
    console.log(`Updated block for ${pilotId}: start=${block.start}, length=${block.length}`);
}

// Context menu functionality
function addContextMenu(bar, pilotId, block) {
    bar.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        showContextMenu(e.clientX, e.clientY, bar, pilotId, block);
    });
}

function showContextMenu(x, y, bar, pilotId, block) {
    // Remove existing menu
    const existingMenu = document.querySelector('.context-menu-active');
    if (existingMenu) existingMenu.remove();
    
    // Create context menu
    const menu = document.createElement('div');
    menu.className = 'context-menu-active';
    menu.style.cssText = `
        position: fixed;
        top: ${y}px;
        left: ${x}px;
        background: rgba(30, 41, 59, 0.95);
        border: 1px solid rgba(148, 163, 184, 0.3);
        border-radius: 8px;
        padding: 8px 0;
        box-shadow: 0 10px 25px rgba(0,0,0,0.5);
        backdrop-filter: blur(10px);
        z-index: 1000;
        font-size: 0.9rem;
        min-width: 150px;
    `;
    
    // Role options
    const roles = [
        { code: 'P', name: 'PIC', color: '#1e3a8a' },
        { code: 'S', name: 'SIC', color: '#4682b4' },
        { code: 'H', name: 'Cabin Server', color: '#f39c12' },
        { code: 'X', name: 'Off Duty', color: '#95a5a6' },
        { code: 'V', name: 'Vacation', color: '#f1c40f' },
        { code: 'T', name: 'Travel', color: '#9b59b6' },
        { code: 'R', name: 'Recurrent', color: '#663399' },
        { code: 'I', name: 'Incentive', color: '#27ae60' }
    ];
    
    roles.forEach(role => {
        const item = document.createElement('div');
        item.style.cssText = `
            padding: 8px 16px;
            cursor: pointer;
            color: white;
            transition: background-color 0.2s;
            display: flex;
            align-items: center;
            gap: 8px;
        `;
        
        const colorDot = document.createElement('div');
        colorDot.style.cssText = `
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: ${role.color};
        `;
        
        item.appendChild(colorDot);
        item.appendChild(document.createTextNode(`${role.name} (${role.code})`));
        
        item.addEventListener('mouseenter', () => {
            item.style.background = 'rgba(59, 130, 246, 0.3)';
        });
        
        item.addEventListener('mouseleave', () => {
            item.style.background = 'transparent';
        });
        
        item.addEventListener('click', () => {
            changeBlockRole(bar, block, role.code);
            menu.remove();
        });
        
        menu.appendChild(item);
    });
    
    // Add separator
    const separator = document.createElement('div');
    separator.style.cssText = `
        height: 1px;
        background: rgba(148, 163, 184, 0.3);
        margin: 4px 0;
    `;
    menu.appendChild(separator);
    
    // Copy block option
    const copyItem = document.createElement('div');
    copyItem.textContent = 'Copy Block';
    copyItem.style.cssText = `
        padding: 8px 16px;
        cursor: pointer;
        color: #10b981;
        transition: background-color 0.2s;
    `;
    
    copyItem.addEventListener('mouseenter', () => {
        copyItem.style.background = 'rgba(16, 185, 129, 0.2)';
    });
    
    copyItem.addEventListener('mouseleave', () => {
        copyItem.style.background = 'transparent';
    });
    
    copyItem.addEventListener('click', () => {
        copyBlock(block);
        menu.remove();
    });
    
    menu.appendChild(copyItem);
    
    // Paste block option (if clipboard has data)
    if (window.clipboardBlock) {
        const pasteItem = document.createElement('div');
        pasteItem.textContent = 'Paste Block Here';
        pasteItem.style.cssText = `
            padding: 8px 16px;
            cursor: pointer;
            color: #8b5cf6;
            transition: background-color 0.2s;
        `;
        
        pasteItem.addEventListener('mouseenter', () => {
            pasteItem.style.background = 'rgba(139, 92, 246, 0.2)';
        });
        
        pasteItem.addEventListener('mouseleave', () => {
            pasteItem.style.background = 'transparent';
        });
        
        pasteItem.addEventListener('click', () => {
            pasteBlock(bar, pilotId, block);
            menu.remove();
        });
        
        menu.appendChild(pasteItem);
    }
    
    // Add another separator
    const separator2 = document.createElement('div');
    separator2.style.cssText = separator.style.cssText;
    menu.appendChild(separator2);
    
    // Delete option
    const deleteItem = document.createElement('div');
    deleteItem.textContent = 'Delete Block';
    deleteItem.style.cssText = `
        padding: 8px 16px;
        cursor: pointer;
        color: #ef4444;
        transition: background-color 0.2s;
    `;
    
    deleteItem.addEventListener('mouseenter', () => {
        deleteItem.style.background = 'rgba(239, 68, 68, 0.2)';
    });
    
    deleteItem.addEventListener('mouseleave', () => {
        deleteItem.style.background = 'transparent';
    });
    
    deleteItem.addEventListener('click', () => {
        deleteBlock(bar, pilotId, block);
        menu.remove();
    });
    
    menu.appendChild(deleteItem);
    
    document.body.appendChild(menu);
    
    // Close menu on outside click
    setTimeout(() => {
        document.addEventListener('click', function closeMenu(e) {
            if (!menu.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        });
    }, 100);
}

function changeBlockRole(bar, block, newRole) {
    block.role = newRole;
    bar.textContent = newRole;
    bar.dataset.role = newRole;
    
    // Update styling
    const newStyles = getBarStyles(newRole);
    applyStyles(bar, newStyles);
    
    console.log(`Changed block role to: ${newRole}`);
}

function deleteBlock(bar, pilotId, block) {
    // Find pilot and remove block
    const pilot = pilots.find(p => p.id === pilotId);
    if (pilot && pilot.blocks) {
        const index = pilot.blocks.indexOf(block);
        if (index > -1) {
            pilot.blocks.splice(index, 1);
            bar.remove();
            console.log(`Deleted block for ${pilotId}`);
        }
    }
}

// Copy/Paste functionality
function copyBlock(block) {
    window.clipboardBlock = {
        role: block.role,
        length: block.length
    };
    console.log(`Copied block: ${block.role} (${block.length} days)`);
    
    // Show visual feedback
    showNotification('Block copied to clipboard');
}

function pasteBlock(targetBar, pilotId, targetBlock) {
    if (window.clipboardBlock) {
        // Update the target block with clipboard data
        targetBlock.role = window.clipboardBlock.role;
        targetBlock.length = window.clipboardBlock.length;
        
        // Update the visual bar
        targetBar.textContent = targetBlock.role;
        targetBar.dataset.role = targetBlock.role;
        targetBar.style.width = `${targetBlock.length * pxPerDay}px`;
        
        // Update styling
        const newStyles = getBarStyles(targetBlock.role);
        applyStyles(targetBar, newStyles);
        
        console.log(`Pasted block: ${targetBlock.role} (${targetBlock.length} days) to ${pilotId}`);
        showNotification('Block pasted successfully');
    }
}

// Show notification function
function showNotification(message) {
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: rgba(16, 185, 129, 0.9);
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 2000;
        font-weight: bold;
        backdrop-filter: blur(10px);
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 2 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        notification.style.transition = 'all 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// Add right-click to empty cells for creating new blocks
function addEmptyCellContextMenu(scheduleCell, pilotId) {
    scheduleCell.addEventListener('contextmenu', function(e) {
        // Only show menu if clicking on empty space (not on a bar)
        if (e.target === scheduleCell) {
            e.preventDefault();
            showEmptyCellContextMenu(e.clientX, e.clientY, scheduleCell, pilotId, e.offsetX);
        }
    });
}

function showEmptyCellContextMenu(x, y, scheduleCell, pilotId, offsetX) {
    // Remove existing menu
    const existingMenu = document.querySelector('.context-menu-active');
    if (existingMenu) existingMenu.remove();
    
    const menu = document.createElement('div');
    menu.className = 'context-menu-active';
    menu.style.cssText = `
        position: fixed;
        top: ${y}px;
        left: ${x}px;
        background: rgba(30, 41, 59, 0.95);
        border: 1px solid rgba(148, 163, 184, 0.3);
        border-radius: 8px;
        padding: 8px 0;
        box-shadow: 0 10px 25px rgba(0,0,0,0.5);
        backdrop-filter: blur(10px);
        z-index: 1000;
        font-size: 0.9rem;
        min-width: 150px;
    `;
    
    // Create new block options
    const roles = [
        { code: 'P', name: 'Create PIC Block', color: '#1e3a8a' },
        { code: 'S', name: 'Create SIC Block', color: '#4682b4' },
        { code: 'H', name: 'Create CS Block', color: '#f39c12' },
        { code: 'X', name: 'Create Off Block', color: '#95a5a6' },
        { code: 'V', name: 'Create Vacation', color: '#f1c40f' }
    ];
    
    roles.forEach(role => {
        const item = document.createElement('div');
        item.style.cssText = `
            padding: 8px 16px;
            cursor: pointer;
            color: white;
            transition: background-color 0.2s;
            display: flex;
            align-items: center;
            gap: 8px;
        `;
        
        const colorDot = document.createElement('div');
        colorDot.style.cssText = `
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: ${role.color};
        `;
        
        item.appendChild(colorDot);
        item.appendChild(document.createTextNode(role.name));
        
        item.addEventListener('mouseenter', () => {
            item.style.background = 'rgba(59, 130, 246, 0.3)';
        });
        
        item.addEventListener('mouseleave', () => {
            item.style.background = 'transparent';
        });
        
        item.addEventListener('click', () => {
            createNewBlock(scheduleCell, pilotId, offsetX, role.code);
            menu.remove();
        });
        
        menu.appendChild(item);
    });
    
    // Paste option if clipboard has data
    if (window.clipboardBlock) {
        const separator = document.createElement('div');
        separator.style.cssText = `
            height: 1px;
            background: rgba(148, 163, 184, 0.3);
            margin: 4px 0;
        `;
        menu.appendChild(separator);
        
        const pasteItem = document.createElement('div');
        pasteItem.textContent = 'Paste Block Here';
        pasteItem.style.cssText = `
            padding: 8px 16px;
            cursor: pointer;
            color: #8b5cf6;
            transition: background-color 0.2s;
        `;
        
        pasteItem.addEventListener('mouseenter', () => {
            pasteItem.style.background = 'rgba(139, 92, 246, 0.2)';
        });
        
        pasteItem.addEventListener('mouseleave', () => {
            pasteItem.style.background = 'transparent';
        });
        
        pasteItem.addEventListener('click', () => {
            createNewBlockFromClipboard(scheduleCell, pilotId, offsetX);
            menu.remove();
        });
        
        menu.appendChild(pasteItem);
    }
    
    document.body.appendChild(menu);
    
    // Close menu on outside click
    setTimeout(() => {
        document.addEventListener('click', function closeMenu(e) {
            if (!menu.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        });
    }, 100);
}

function createNewBlock(scheduleCell, pilotId, offsetX, role) {
    const dayIndex = Math.floor(offsetX / pxPerDay);
    const pilot = pilots.find(p => p.id === pilotId);
    
    if (pilot) {
        const newBlock = {
            start: dayIndex,
            length: 1,
            role: role
        };
        
        pilot.blocks.push(newBlock);
        
        // Re-render the schedule to show the new block
        renderSchedule();
        addMonthHeaders();
        
        console.log(`Created new ${role} block for ${pilotId} at day ${dayIndex}`);
        showNotification(`Created new ${role} block`);
    }
}

function createNewBlockFromClipboard(scheduleCell, pilotId, offsetX) {
    if (window.clipboardBlock) {
        const dayIndex = Math.floor(offsetX / pxPerDay);
        const pilot = pilots.find(p => p.id === pilotId);
        
        if (pilot) {
            const newBlock = {
                start: dayIndex,
                length: window.clipboardBlock.length,
                role: window.clipboardBlock.role
            };
            
            pilot.blocks.push(newBlock);
            
            // Re-render the schedule to show the new block
            renderSchedule();
            addMonthHeaders();
            
            console.log(`Pasted new ${newBlock.role} block for ${pilotId} at day ${dayIndex}`);
            showNotification('Block pasted from clipboard');
        }
    }
}

// Tooltip functionality
let tooltip = null;

function showTooltip(e, pilot, block) {
    hideTooltip(); // Remove any existing tooltip
    
    // Calculate start and end dates
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + block.start);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + block.length - 1);
    
    // Format dates
    const startStr = startDate.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric' 
    });
    const endStr = endDate.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric' 
    });
    
    // Get role full name
    const roleNames = {
        'P': 'Pilot in Command (PIC)',
        'S': 'Second in Command (SIC)', 
        'H': 'Cabin Server',
        'X': 'Off Duty',
        'V': 'Vacation',
        'T': 'Travel',
        'R': 'Recurrent Training',
        'I': 'Incentive Time'
    };
    
    const roleName = roleNames[block.role] || block.role;
    const duration = block.length === 1 ? '1 day' : `${block.length} days`;
    
    // Create tooltip
    tooltip = document.createElement('div');
    tooltip.className = 'schedule-tooltip';
    tooltip.innerHTML = `
        <div class="tooltip-header">
            <strong>${pilot.name || pilot.id}</strong>
        </div>
        <div class="tooltip-body">
            <div class="tooltip-role">${roleName}</div>
            <div class="tooltip-dates">${startStr} - ${endStr}</div>
            <div class="tooltip-duration">${duration}</div>
        </div>
    `;
    
    tooltip.style.cssText = `
        position: fixed;
        background: rgba(15, 23, 42, 0.95);
        color: white;
        padding: 12px;
        border-radius: 8px;
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.5);
        backdrop-filter: blur(10px);
        border: 1px solid rgba(148, 163, 184, 0.3);
        z-index: 2000;
        font-size: 0.85rem;
        max-width: 250px;
        pointer-events: none;
        transform: translateY(-100%);
    `;
    
    // Style tooltip content
    const header = tooltip.querySelector('.tooltip-header');
    header.style.cssText = `
        margin-bottom: 8px;
        padding-bottom: 6px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.3);
        font-size: 0.9rem;
    `;
    
    const role = tooltip.querySelector('.tooltip-role');
    role.style.cssText = `
        color: #60a5fa;
        font-weight: bold;
        margin-bottom: 4px;
    `;
    
    const dates = tooltip.querySelector('.tooltip-dates');
    dates.style.cssText = `
        color: #e2e8f0;
        margin-bottom: 2px;
    `;
    
    const durationEl = tooltip.querySelector('.tooltip-duration');
    durationEl.style.cssText = `
        color: #94a3b8;
        font-size: 0.8rem;
    `;
    
    document.body.appendChild(tooltip);
    updateTooltipPosition(e);
}

function updateTooltipPosition(e) {
    if (!tooltip) return;
    
    const margin = 8;
    const offsetX = 12; // Small horizontal offset from cursor
    const offsetY = 12; // Small vertical offset from cursor
    const tooltipRect = tooltip.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    // Start with cursor position plus small offset
    let left = e.clientX + offsetX;
    let top = e.clientY + offsetY;
    
    // Adjust horizontal position if tooltip would go off screen
    if (left + tooltipRect.width > viewportWidth - margin) {
        left = e.clientX - tooltipRect.width - offsetX; // Show to the left instead
    }
    if (left < margin) {
        left = margin;
    }
    
    // Adjust vertical position if tooltip would go off screen
    if (top + tooltipRect.height > viewportHeight - margin) {
        top = e.clientY - tooltipRect.height - offsetY; // Show above cursor instead
    }
    if (top < margin) {
        top = margin;
    }
    
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
}

function hideTooltip() {
    if (tooltip) {
        tooltip.remove();
        tooltip = null;
    }
}

// Zoom functionality
let currentZoom = 100;

function zoomIn() {
    if (currentZoom < 200) {
        currentZoom += 25;
        applyZoom();
    }
}

function zoomOut() {
    if (currentZoom > 50) {
        currentZoom -= 25;
        applyZoom();
    }
}

function zoomReset() {
    currentZoom = 100;
    applyZoom();
}

function applyZoom() {
    const container = document.querySelector('.scroll-container');
    if (container) {
        container.style.transform = `scale(${currentZoom / 100})`;
        container.style.transformOrigin = 'top left';
    }
    
    // Update zoom display
    const zoomDisplay = document.getElementById('zoom-level');
    if (zoomDisplay) {
        zoomDisplay.textContent = `${currentZoom}%`;
    }
}

// Navigation functionality
let currentOffset = 0;

function goToToday() {
    currentOffset = 0;
    renderSchedule();
    addMonthHeaders();
}

function goToPrevious() {
    currentOffset -= Math.floor(visibleDays / 2);
    renderSchedule();
    addMonthHeaders();
}

function goToNext() {
    currentOffset += Math.floor(visibleDays / 2);
    renderSchedule();
    addMonthHeaders();
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', async function() {
    console.log('Minimal schedule initializing...');
    
    // Load data from database first, fallback to sample if needed
    await loadScheduleData();
    
    renderSchedule(); // Critical: Call renderSchedule to draw the table
    addMonthHeaders(); // Add month headers
    addMonthSeparators(); // Add month separators
    
    // Initialize with 1 month view and center on today
    setViewMode('1month');
    
    // Setup virtual scrolling for performance
    setupVirtualScrolling();
    
    // Hook up view buttons
    const view1monthBtn = document.getElementById('view-1month');
    const view2monthsBtn = document.getElementById('view-2months');
    const viewQuarterBtn = document.getElementById('view-quarter');
    
    if (view1monthBtn) view1monthBtn.addEventListener('click', () => setViewWindow(31));
    if (view2monthsBtn) view2monthsBtn.addEventListener('click', () => setViewWindow(62));
    if (viewQuarterBtn) viewQuarterBtn.addEventListener('click', () => setViewWindow(92));
    
    // Hook up zoom controls
    const zoomInBtn = document.getElementById('zoom-in');
    const zoomOutBtn = document.getElementById('zoom-out');
    const zoomResetBtn = document.getElementById('zoom-reset');
    
    if (zoomInBtn) zoomInBtn.addEventListener('click', zoomIn);
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', zoomOut);
    if (zoomResetBtn) zoomResetBtn.addEventListener('click', zoomReset);
    
    // Hook up navigation controls
    const todayBtn = document.getElementById('go-today');
    const prevBtn = document.getElementById('go-prev');
    const nextBtn = document.getElementById('go-next');
    
    if (todayBtn) todayBtn.addEventListener('click', goToToday);
    if (prevBtn) prevBtn.addEventListener('click', goToPrevious);
    if (nextBtn) nextBtn.addEventListener('click', goToNext);
    
    console.log('All controls hooked up');
    
    // Try to load real data after a delay
    setTimeout(loadScheduleData, 1000);
});

// Quarter management functions
function getCurrentQuarter() {
    const month = currentDate.getMonth(); // 0-11
    if (month <= 2) return 'Q1'; // Jan-Mar
    if (month <= 5) return 'Q2'; // Apr-Jun
    if (month <= 8) return 'Q3'; // Jul-Sep
    return 'Q4'; // Oct-Dec
}

function getQuarterStartMonth(quarter) {
    switch (quarter) {
        case 'Q1': return 0; // January
        case 'Q2': return 3; // April
        case 'Q3': return 6; // July
        case 'Q4': return 9; // October
        default: return 0;
    }
}

function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

function calculateViewDays(mode) {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    switch (mode) {
        case '1month':
            return getDaysInMonth(currentYear, currentMonth);
            
        case '2months':
            // Always ensure minimum 61 days for 2-month view
            const thisMonth = getDaysInMonth(currentYear, currentMonth);
            const nextMonthIndex = (currentMonth + 1) % 12;
            const nextMonthYear = nextMonthIndex === 0 ? currentYear + 1 : currentYear;
            const nextMonth = getDaysInMonth(nextMonthYear, nextMonthIndex);
            return thisMonth + nextMonth;
            
        case 'quarter':
            const quarter = getCurrentQuarter();
            const startMonth = getQuarterStartMonth(quarter);
            let quarterDays = 0;
            for (let i = 0; i < 3; i++) {
                const monthIndex = (startMonth + i) % 12;
                const monthYear = startMonth + i >= 12 ? currentYear + 1 : currentYear;
                quarterDays += getDaysInMonth(monthYear, monthIndex);
            }
            return quarterDays;
            
        default:
            return 31;
    }
}

function setViewMode(mode) {
    currentViewMode = mode;
    
    // Update button states
    document.querySelectorAll('.view-controls .btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(`view-${mode}`).classList.add('active');
    
    // Calculate days for this view mode
    visibleDays = calculateViewDays(mode);
    
    // Center on today for the view
    centerOnToday();
    
    // Re-render schedule
    renderSchedule();
    addMonthHeaders();
    
    console.log(`View mode changed to ${mode}, showing ${visibleDays} days`);
}

function centerOnToday() {
    const today = new Date();
    
    // Always start from beginning of year for full year data
    startDate = new Date(today.getFullYear(), 0, 1);
    
    // Calculate offset from year start to today
    currentOffset = Math.floor((startDate - today) / (24 * 60 * 60 * 1000));
    
    // Scroll the container to show today with a glow
    setTimeout(() => {
        highlightToday();
        scrollToToday();
    }, 100);
}

function scrollToToday() {
    const scrollContainer = document.querySelector('.scroll-container');
    if (!scrollContainer) return;
    
    const today = new Date();
    const daysSinceStart = Math.floor((today - startDate) / (24 * 60 * 60 * 1000));
    
    // Update virtual window to center on today
    updateVirtualWindow(daysSinceStart);
    
    // Re-render with new virtual window
    renderSchedule();
    addMonthHeaders();
    addMonthSeparators();
    
    // Calculate position relative to virtual window
    const relativePosition = (daysSinceStart - virtualStartDay) * pxPerDay + 120;
    const containerWidth = scrollContainer.clientWidth;
    
    // Center on today within the virtual window
    const scrollTo = Math.max(0, relativePosition - containerWidth / 2);
    scrollContainer.scrollLeft = scrollTo;
}

function updateVirtualWindow(centerDay) {
    // Set virtual window to show 180 days (6 months) centered on the target day
    const windowSize = 180;
    virtualStartDay = Math.max(0, centerDay - Math.floor(windowSize / 2));
    virtualEndDay = Math.min(totalDays, virtualStartDay + windowSize);
    
    // Adjust start if we hit the end boundary
    if (virtualEndDay === totalDays) {
        virtualStartDay = Math.max(0, totalDays - windowSize);
    }
    
    console.log(`Virtual window updated: days ${virtualStartDay} to ${virtualEndDay}`);
}

// Add scroll listener for dynamic virtual scrolling
function setupVirtualScrolling() {
    const scrollContainer = document.querySelector('.scroll-container');
    if (!scrollContainer) return;
    
    let scrollTimeout;
    scrollContainer.addEventListener('scroll', function() {
        clearTimeout(scrollTimeout);
        scrollTimeout = setTimeout(() => {
            const scrollLeft = scrollContainer.scrollLeft;
            const containerWidth = scrollContainer.clientWidth;
            const currentCenterDay = virtualStartDay + Math.floor((scrollLeft + containerWidth / 2 - 120) / pxPerDay);
            
            // Check if we need to update virtual window (when scrolling near edges)
            const bufferDays = 30; // Larger buffer for smoother scrolling
            if (currentCenterDay < virtualStartDay + bufferDays || currentCenterDay > virtualEndDay - bufferDays) {
                updateVirtualWindow(currentCenterDay);
                renderSchedule();
                addMonthHeaders();
                addMonthSeparators();
                // Maintain scroll position relative to new virtual window
                const newRelativePosition = (currentCenterDay - virtualStartDay) * pxPerDay + 120;
                scrollContainer.scrollLeft = newRelativePosition - containerWidth / 2;
            }
        }, 250); // Debounce scroll updates
    });
}

function highlightToday() {
    // Remove existing today highlights
    document.querySelectorAll('.today-highlight').forEach(el => el.classList.remove('today-highlight'));
    
    const today = new Date();
    
    // Find today's column index relative to the view start
    const daysSinceStart = Math.floor((today - startDate) / (24 * 60 * 60 * 1000));
    const todayIndex = daysSinceStart + 1; // +1 for pilot name column
    
    console.log(`Today's date: ${today.toDateString()}, Start date: ${startDate.toDateString()}, Days since start: ${daysSinceStart}, Column index: ${todayIndex}`);
    
    if (todayIndex > 0 && todayIndex <= totalDays) {
        // Highlight header
        const headerRow = document.querySelector('#scheduleTable thead tr');
        if (headerRow && headerRow.children[todayIndex]) {
            headerRow.children[todayIndex].classList.add('today-highlight');
        }
        
        // Highlight all cells in today's column
        const rows = document.querySelectorAll('#scheduleTable tbody tr');
        rows.forEach(row => {
            if (row.children[todayIndex]) {
                row.children[todayIndex].classList.add('today-highlight');
            }
        });
    }
    
    // Add CSS for today highlighting if not already present
    if (!document.querySelector('#today-highlight-style')) {
        const style = document.createElement('style');
        style.id = 'today-highlight-style';
        style.textContent = `
            .today-highlight {
                background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%) !important;
                color: white !important;
                box-shadow: 0 0 20px rgba(59, 130, 246, 0.6) !important;
                border: 2px solid #60a5fa !important;
                animation: todayGlow 2s ease-in-out infinite alternate;
                position: relative;
                z-index: 15;
            }
            
            @keyframes todayGlow {
                from { box-shadow: 0 0 20px rgba(59, 130, 246, 0.6); }
                to { box-shadow: 0 0 30px rgba(59, 130, 246, 0.9); }
            }
        `;
        document.head.appendChild(style);
    }
}