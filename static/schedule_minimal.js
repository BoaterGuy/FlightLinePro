// Minimal Interactive Schedule - Clean Implementation
let pilots = [];
let totalDays = 365; // Always load full year
let visibleDays = 31; // Current viewport window
let basePxPerDay = 40; // Base pixel width for calculations
let pxPerDay = 40; // Dynamic pixel width based on compression
let currentViewMode = '1month'; // '1month', '2months', 'quarter'
let currentDate = new Date();
let scrollOffset = 0;
let startDate = new Date(); // The actual start date for the schedule (beginning of year)
let currentViewStart = 0; // Current viewing window start (day offset from startDate)

// Helper function to calculate days for each view mode
function calculateDaysForMode(mode) {
    const today = new Date();
    
    switch(mode) {
        case '1month':
            return 31;
            
        case '2months':
            // Get current month days + next month days
            const currentMonth = today.getMonth();
            const currentYear = today.getFullYear();
            const currentMonthDays = new Date(currentYear, currentMonth + 1, 0).getDate();
            const nextMonthDays = new Date(currentYear, currentMonth + 2, 0).getDate();
            return currentMonthDays + nextMonthDays;
            
        case 'quarter':
            // Calculate days in current quarter
            const quarter = Math.floor(currentMonth / 3);
            const quarterStartMonth = quarter * 3;
            let quarterDays = 0;
            
            // Add days for each month in the quarter
            for (let i = 0; i < 3; i++) {
                const monthIndex = quarterStartMonth + i;
                quarterDays += new Date(currentYear, monthIndex + 1, 0).getDate();
            }
            return quarterDays;
            
        default:
            return 31;
    }
}

// Helper function to center view on today's date
function centerOnToday() {
    const today = new Date();
    const dayOfYear = Math.floor((today - startDate) / (1000 * 60 * 60 * 24));
    
    // Center the view window on today, ensuring we don't go out of bounds
    const halfVisible = Math.floor(visibleDays / 2);
    currentViewStart = Math.max(0, Math.min(dayOfYear - halfVisible, totalDays - visibleDays));
    
    console.log(`Centered on today: day ${dayOfYear}, view start: ${currentViewStart}`);
}

// Main function to set view mode (called by HTML onclick handlers)
function setViewMode(mode) {
    console.log(`=== SET VIEW MODE: ${mode} ===`);
    
    currentViewMode = mode;
    visibleDays = calculateDaysForMode(mode);
    
    // Get container width for pxPerDay calculation
    const scrollContainer = document.querySelector('.scroll-container');
    if (scrollContainer) {
        pxPerDay = Math.floor(scrollContainer.clientWidth / visibleDays);
    } else {
        pxPerDay = Math.floor(800 / visibleDays); // fallback width
    }
    
    // Center on today when switching modes
    centerOnToday();
    
    // Re-render with new settings
    renderSchedule();
    addMonthHeaders();
    addMonthSeparators();
    
    // Update zoom level indicator
    const zoomLevelElement = document.getElementById('zoomLevel');
    if (zoomLevelElement) {
        zoomLevelElement.textContent = '100%';
    }
    
    console.log(`${mode} view: ${visibleDays} days, ${pxPerDay}px per day`);
}

// Removed virtual scrolling - using direct viewport control instead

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
    // Dynamic sizing based on view mode
    let height, top, borderRadius, fontSize;
    
    switch(currentViewMode) {
        case '1month':
            height = '28px';
            top = '6px';
            borderRadius = '14px';
            fontSize = '0.8rem';
            break;
        case '2months':
            height = '20px';
            top = '10px';
            borderRadius = '10px';
            fontSize = '0.6rem';
            break;
        case 'quarter':
            height = '16px';
            top = '12px';
            borderRadius = '8px';
            fontSize = '0.5rem';
            break;
        default:
            height = '28px';
            top = '6px';
            borderRadius = '14px';
            fontSize = '0.8rem';
    }
    
    const styles = {
        position: 'absolute',
        height: height,
        top: top,
        borderRadius: borderRadius,
        display: 'block',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        fontWeight: 'bold',
        fontSize: fontSize,
        cursor: 'grab',
        zIndex: '10',
        boxShadow: '0 1px 2px rgba(0,0,0,0.4)',
        border: '1px solid rgba(255,255,255,0.2)',
        transition: 'none',
        userSelect: 'none',
        visibility: 'visible',
        opacity: '1'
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
            styles.background = 'linear-gradient(135deg, #dc2626, #b91c1c)';
            break;
        case 'X':
            styles.background = 'linear-gradient(135deg, #95a5a6, #7f8c8d)';
            break;
        case 'V':
            styles.background = 'linear-gradient(135deg, #fbbf24, #f59e0b)';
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
    console.log('=== STARTING SCHEDULE RENDER ===');
    console.log(`Pilots available: ${pilots ? pilots.length : 'NONE'}`);
    console.log(`View mode: ${currentViewMode}, Visible days: ${visibleDays}, Start: ${currentViewStart}`);
    
    if (!pilots || pilots.length === 0) {
        console.error('CRITICAL: No pilots data available for rendering!');
        console.log('Attempting to reload schedule data...');
        loadScheduleData().then(() => {
            if (pilots && pilots.length > 0) {
                console.log('Data reloaded successfully, retrying render...');
                renderSchedule();
            } else {
                console.error('Failed to reload pilots data');
            }
        });
        return;
    }
    
    const table = document.getElementById('scheduleTable');
    if (!table) {
        console.error('Schedule table not found');
        return;
    }
    
    // Clear and rebuild the entire table
    table.innerHTML = '';

    // Use compression calculation instead of fixed 40px
    // This ensures view window fits properly
    if (!pxPerDay || pxPerDay < 2) {
        pxPerDay = calculatePxPerDay();
    }
    console.log(`Using ${pxPerDay}px per day for ${visibleDays} days`);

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
    
    // Date headers based on current view mode - render full selected window
    for (let i = 0; i < visibleDays; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + currentViewStart + i);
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
        
        // Schedule container cell - width fits all visible days in viewport
        const scheduleCell = document.createElement('td');
        scheduleCell.colSpan = visibleDays;
        scheduleCell.style.position = 'relative';
        scheduleCell.style.height = '40px';
        scheduleCell.style.width = `${visibleDays * pxPerDay}px`;
        scheduleCell.style.minWidth = `${visibleDays * pxPerDay}px`;
        
        // Add blocks - render blocks within current view window
        if (pilot.blocks && pilot.blocks.length > 0) {
            pilot.blocks.forEach(block => {
                // Calculate actual position relative to current view window
                const blockStart = block.start;
                const blockEnd = block.start + block.length;
                const viewStart = currentViewStart;
                const viewEnd = currentViewStart + visibleDays;
                
                // Check if block intersects with current view window
                if (blockEnd <= viewStart || blockStart >= viewEnd) {
                    return; // Skip blocks completely outside view window
                }
                
                // Calculate visible portion of block within view window
                const visibleStart = Math.max(0, blockStart - viewStart);
                const visibleEnd = Math.min(visibleDays, blockEnd - viewStart);
                const visibleLength = visibleEnd - visibleStart;
                
                if (visibleLength <= 0) return; // Skip if no visible portion
                
                const bar = document.createElement('div');
                bar.className = 'schedule-bar';
                bar.textContent = block.role;
                bar.dataset.pilot = pilots.indexOf(pilot);
                bar.dataset.block = pilot.blocks.indexOf(block);
                bar.dataset.role = block.role;
                bar.dataset.startDay = block.start;
                bar.dataset.length = block.length;
                
                // Position block within visible view window
                const startX = visibleStart * pxPerDay;
                // Ensure minimum width for visibility in compressed views
                const minWidth = currentViewMode === '2months' ? 12 : 8; // Increased minimum width
                const width = Math.max(minWidth, visibleLength * pxPerDay);
                
                console.log(`Rendering bar: pilot=${pilot.id}, role=${block.role}, left=${startX}px, width=${width}px, pxPerDay=${pxPerDay}, visibleLength=${visibleLength}`);
                
                // Apply styles first, then set position
                applyStyles(bar, getBarStyles(block.role));
                
                // Override positioning with explicit values
                bar.style.left = `${startX}px`;
                bar.style.width = `${width}px`;
                bar.style.position = 'absolute';
                bar.style.display = 'block';
                bar.style.visibility = 'visible';
                bar.style.zIndex = '15';
                
                // Remove duplicate styling - already applied above
                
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
    
    // Add crew count row at bottom
    addCrewCountRow(table);
    
    console.log('Schedule rendered successfully');
    
    // Populate performance tables after rendering schedule
    populateCrewPerformanceTable();
    populatePTOBalanceTable();
}

// View control functions
// Dynamic compression calculation - fit entire period in viewport
function calculatePxPerDay() {
    const scrollContainer = document.querySelector('.scroll-container');
    if (!scrollContainer) {
        console.log('No scroll container found, using fallback');
        return 20; // Fallback
    }
    
    // Get available viewport width (minus pilot name column and scrollbar)
    const availableWidth = scrollContainer.clientWidth - 140; // 120px names + 20px buffer
    
    // Calculate base compression to fit ALL visible days in viewport
    const baseCalculated = Math.floor(availableWidth / visibleDays);
    
    // Set minimum pixel width to maintain readability - increased minimum for better visibility
    const minPx = currentViewMode === '2months' ? 15 : 8; // Much higher minimum for 2-month view
    
    const basePx = Math.max(minPx, baseCalculated);
    console.log(`COMPRESSION CALC: Container width: ${scrollContainer.clientWidth}px, Available: ${availableWidth}px, Days: ${visibleDays}, Calculated: ${baseCalculated}px, Final: ${basePx}px/day`);
    
    return basePx;
}

function setViewWindow(days) {
    console.log(`=== SETTING VIEW WINDOW TO ${days} DAYS ===`);
    console.log(`Pilots before view change: ${pilots ? pilots.length : 'NONE'}`);
    
    // Backup current pilots data to prevent loss
    const backupPilots = pilots ? [...pilots] : null;
    
    // Set the exact day range for this view
    visibleDays = days;
    
    // Update view mode for compression calculations
    currentViewMode = days === 31 ? '1month' : days === 62 ? '2months' : 'quarter';
    
    // Keep current position but ensure it's valid for new view size
    currentViewStart = Math.max(0, Math.min(currentViewStart, totalDays - visibleDays));
    
    // Auto-compress to fit entire period in viewport
    pxPerDay = calculatePxPerDay();
    console.log(`View: ${currentViewMode} | Days: ${days} | Start: ${currentViewStart} | Compression: ${pxPerDay}px/day`);
    
    // Ensure pilots data hasn't been lost
    if (!pilots || pilots.length === 0) {
        console.warn('Pilots data lost during view change, restoring from backup');
        if (backupPilots && backupPilots.length > 0) {
            pilots = backupPilots;
            console.log('Restored pilots from backup:', pilots.length);
        } else {
            console.error('No backup available, reloading from database');
            loadScheduleData().then(() => {
                if (pilots && pilots.length > 0) {
                    renderSchedule(); 
                    addMonthHeaders(); 
                    addMonthSeparators(); 
                    console.log('Data recovery completed');
                }
            });
            return;
        }
    }
    
    // Proceed with rendering
    console.log(`Rendering with ${pilots.length} pilots`);
    renderSchedule(); 
    addMonthHeaders(); 
    addMonthSeparators(); 
    
    // Skip missing function calls that are causing errors
    console.log('View switch completed successfully');
    
    console.log(`=== VIEW WINDOW SET COMPLETE ===`);
}

// Navigation functions for seamless year access
function goToPrevious() {
    const moveBy = Math.floor(visibleDays / 2); // Move by half window for overlap
    currentViewStart = Math.max(0, currentViewStart - moveBy);
    console.log(`Navigated backward: window start now ${currentViewStart}`);
    
    renderSchedule();
    addMonthHeaders();
    addMonthSeparators();
}

function goToNext() {
    const moveBy = Math.floor(visibleDays / 2); // Move by half window for overlap
    const maxStart = Math.max(0, totalDays - visibleDays);
    currentViewStart = Math.min(maxStart, currentViewStart + moveBy);
    console.log(`Navigated forward: window start now ${currentViewStart}`);
    
    renderSchedule();
    addMonthHeaders();
    addMonthSeparators();
}

function goToToday() {
    const today = new Date();
    const daysSinceStart = Math.floor((today - startDate) / (24 * 60 * 60 * 1000));
    
    // Center today in current view window
    currentViewStart = Math.max(0, daysSinceStart - Math.floor(visibleDays / 2));
    currentViewStart = Math.min(totalDays - visibleDays, currentViewStart);
    
    console.log(`Navigated to today: day ${daysSinceStart}, window start ${currentViewStart}`);
    
    renderSchedule();
    addMonthHeaders();
    addMonthSeparators();
}

function updateViewButtons() {
    document.querySelectorAll('.btn-outline-primary').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(`view-${currentViewMode}`);
    if (activeBtn) activeBtn.classList.add('active');
}

// Refresh schedule from database after changes
async function refreshScheduleFromDatabase() {
    try {
        console.log('Refreshing schedule data from database...');
        const response = await fetch('/api/schedule');
        const data = await response.json();
        
        if (data && data.length > 0) {
            // Update pilots data with fresh database data
            pilotsData = data; // Update the original data source
            
            pilots = data.map(pilot => ({
                id: pilot.id,
                name: pilot.name,
                blocks: convertScheduleToBlocks(pilot.schedule || [])
            }));
            
            console.log('Schedule refreshed from database');
            
            // Re-render everything to reflect changes
            renderSchedule();
            addMonthHeaders();
            addMonthSeparators();
            updateCrewCounts();
            displayPilotPerformance();
            
        }
    } catch (error) {
        console.error('Failed to refresh schedule from database:', error);
    }
}

// Load data function
function loadScheduleData() {
    console.log('=== LOADING SCHEDULE DATA ===');
    
    fetch('/api/schedule')
        .then(response => response.json())
        .then(data => {
            console.log('API data received:', data);
            console.log('First pilot detailed:', JSON.stringify(data[0], null, 2));
            
            if (data && data.length > 0) {
                // Use the API data directly since it now contains blocks
                pilots = data;
                console.log('Global pilots variable set to:', pilots);
                
                // Verify each pilot has blocks data
                pilots.forEach(pilot => {
                    console.log(`Pilot ${pilot.name}:`);
                    console.log(`  - Has blocks: ${!!pilot.blocks} (count: ${pilot.blocks ? pilot.blocks.length : 0})`);
                    console.log(`  - Has schedule: ${!!pilot.schedule} (length: ${pilot.schedule ? pilot.schedule.length : 0})`);
                    console.log(`  - Crew role: ${pilot.crew_role}`);
                    if (pilot.blocks && pilot.blocks.length > 0) {
                        console.log(`  - First block:`, pilot.blocks[0]);
                    }
                });
                
                pilotsData = data; // Store original data for performance calculations
                renderSchedule();
                updateCrewCounts();
                displayPilotPerformance();
            }
        })
        .catch(error => {
            console.error('API failed, using sample data:', error);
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
    
    // First pass: identify all month segments for current view window
    for (let i = 0; i < visibleDays; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + currentViewStart + i);
        const month = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        if (month !== currentMonth) {
            if (currentMonth !== null) {
                monthSegments.push({
                    name: currentMonth,
                    start: monthStart,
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
            start: monthStart,
            length: visibleDays - monthStart,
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
    
    // Create month separators for current view window
    for (let i = 1; i < visibleDays; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + currentViewStart + i);
        const prevDate = new Date(startDate);
        prevDate.setDate(startDate.getDate() + currentViewStart + i - 1);
        
        if (date.getMonth() !== prevDate.getMonth()) {
            // Add vertical separator line
            const separator = document.createElement('div');
            separator.className = 'month-separator';
            separator.style.cssText = `
                position: absolute;
                left: ${120 + i * pxPerDay}px;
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
    
    // Save changes to database (quietly to prevent screen jumping)
    saveScheduleChangesQuiet(pilotId);
}

// Save schedule changes to database
async function saveScheduleChanges(pilotId) {
    try {
        const pilot = pilots.find(p => p.id === pilotId);
        if (!pilot || !pilot.blocks) {
            console.log(`No blocks found for pilot ${pilotId}`);
            return;
        }
        
        const response = await fetch('/api/schedule/update', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                pilot_id: pilotId,
                blocks: pilot.blocks
            })
        });
        
        if (response.ok) {
            console.log(`Schedule saved successfully for ${pilotId}`);
            // Refresh the schedule data from database to ensure UI is synchronized
            await refreshScheduleFromDatabase();
        } else {
            const error = await response.json();
            console.error(`Failed to save schedule for ${pilotId}:`, error);
        }
    } catch (error) {
        console.error(`Error saving schedule for ${pilotId}:`, error);
    }
}

// Save schedule changes without full UI refresh (prevents screen jumping during drags)
async function saveScheduleChangesQuiet(pilotId) {
    try {
        const pilot = pilots.find(p => p.id === pilotId);
        if (!pilot || !pilot.blocks) {
            console.log(`No blocks found for pilot ${pilotId}`);
            return;
        }
        
        const response = await fetch('/api/schedule/update', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                pilot_id: pilotId,
                blocks: pilot.blocks
            })
        });
        
        if (response.ok) {
            console.log(`Schedule saved quietly for ${pilotId}`);
            // Update crew counts and highlights, and refresh performance display
            updateCrewCounts();
            displayPilotPerformance();
        } else {
            const error = await response.json();
            console.error(`Failed to save schedule for ${pilotId}:`, error);
        }
    } catch (error) {
        console.error(`Error saving schedule for ${pilotId}:`, error);
    }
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

function changeBlockRole(bar, block, newRole, pilotId) {
    block.role = newRole;
    bar.textContent = newRole;
    bar.dataset.role = newRole;
    
    // Update styling
    const newStyles = getBarStyles(newRole);
    applyStyles(bar, newStyles);
    
    // Save changes to database (quietly to prevent screen jumping)
    if (pilotId) {
        saveScheduleChangesQuiet(pilotId);
    }
    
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
        
        // Save changes to database (without triggering full refresh to prevent screen jumping)
        saveScheduleChangesQuiet(pilotId);
        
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
            
            // Save changes to database (quietly to prevent screen jumping)
            saveScheduleChangesQuiet(pilotId);
            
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

// Zoom functionality - adjust compression within current view mode
let zoomLevel = 1.0; // 1.0 = default compression for current view

function zoomIn() {
    // Zoom in by increasing pixel density (less compression)
    if (zoomLevel < 3.0) {
        zoomLevel = Math.min(3.0, zoomLevel + 0.25);
        applyZoomToCurrentView();
        console.log(`Zoomed in: ${zoomLevel}x density for ${currentViewMode}`);
    }
}

function zoomOut() {
    // Zoom out by decreasing pixel density (more compression)
    if (zoomLevel > 0.25) {
        zoomLevel = Math.max(0.25, zoomLevel - 0.25);
        applyZoomToCurrentView();
        console.log(`Zoomed out: ${zoomLevel}x density for ${currentViewMode}`);
    }
}

function zoomReset() {
    // Reset zoom to default for current view mode
    zoomLevel = 1.0;
    applyZoomToCurrentView();
    console.log(`Zoom reset: 1.0x density for ${currentViewMode}`);
}

function applyZoomToCurrentView() {
    // Calculate base compression for current view mode
    const basePxPerDay = calculatePxPerDay();
    
    // Apply zoom multiplier
    pxPerDay = Math.max(2, Math.round(basePxPerDay * zoomLevel));
    
    renderSchedule();
    addMonthHeaders();
    addMonthSeparators();
    updateZoomDisplay();
}

function updateZoomDisplay() {
    const zoomDisplay = document.getElementById('zoom-level');
    if (zoomDisplay) {
        const percentage = Math.round(zoomLevel * 100);
        zoomDisplay.textContent = `${percentage}%`;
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
    
    // Initialize with today centered in view
    goToToday();
    
    // Set initial 1 month view (31 days)
    setViewWindow(31);
    
    // No complex virtual scrolling - just smooth CSS-based scrolling
    
    // Hook up view buttons
    const view1monthBtn = document.getElementById('view-1month');
    const view2monthsBtn = document.getElementById('view-2months');
    const viewQuarterBtn = document.getElementById('view-quarter');
    
    if (view1monthBtn) view1monthBtn.addEventListener('click', () => {
        console.log('=== 1 MONTH VIEW BUTTON CLICKED ===');
        currentViewMode = '1month';
        visibleDays = calculateDaysForMode('1month');
        
        // Get container width for pxPerDay calculation
        const scrollContainer = document.querySelector('.scroll-container');
        if (scrollContainer) {
            pxPerDay = Math.floor(scrollContainer.clientWidth / visibleDays);
        } else {
            pxPerDay = Math.floor(800 / visibleDays); // fallback width
        }
        
        // Center on today when switching modes
        centerOnToday();
        
        // Re-render with new settings
        renderSchedule();
        addMonthHeaders();
        addMonthSeparators();
        
        // Update zoom level indicator
        const zoomLevelElement = document.getElementById('zoomLevel');
        if (zoomLevelElement) {
            zoomLevelElement.textContent = '100%';
        }
        
        console.log(`1 Month view: ${visibleDays} days, ${pxPerDay}px per day`);
    });
    
    if (view2monthsBtn) view2monthsBtn.addEventListener('click', () => {
        console.log('=== 2 MONTHS VIEW BUTTON CLICKED ===');
        currentViewMode = '2months';
        visibleDays = calculateDaysForMode('2months');
        
        // Get container width for pxPerDay calculation
        const scrollContainer = document.querySelector('.scroll-container');
        if (scrollContainer) {
            pxPerDay = Math.floor(scrollContainer.clientWidth / visibleDays);
        } else {
            pxPerDay = Math.floor(800 / visibleDays); // fallback width
        }
        
        // Center on today when switching modes
        centerOnToday();
        
        // Re-render with new settings
        renderSchedule();
        addMonthHeaders();
        addMonthSeparators();
        
        // Update zoom level indicator
        const zoomLevelElement = document.getElementById('zoomLevel');
        if (zoomLevelElement) {
            zoomLevelElement.textContent = '100%';
        }
        
        console.log(`2 Months view: ${visibleDays} days, ${pxPerDay}px per day`);
    });
    
    if (viewQuarterBtn) viewQuarterBtn.addEventListener('click', () => {
        console.log('=== QUARTER VIEW BUTTON CLICKED ===');
        currentViewMode = 'quarter';
        visibleDays = calculateDaysForMode('quarter');
        
        // Get container width for pxPerDay calculation
        const scrollContainer = document.querySelector('.scroll-container');
        if (scrollContainer) {
            pxPerDay = Math.floor(scrollContainer.clientWidth / visibleDays);
        } else {
            pxPerDay = Math.floor(800 / visibleDays); // fallback width
        }
        
        // Center on today when switching modes
        centerOnToday();
        
        // Re-render with new settings
        renderSchedule();
        addMonthHeaders();
        addMonthSeparators();
        
        // Update zoom level indicator
        const zoomLevelElement = document.getElementById('zoomLevel');
        if (zoomLevelElement) {
            zoomLevelElement.textContent = '100%';
        }
        
        console.log(`Quarter view: ${visibleDays} days, ${pxPerDay}px per day`);
    });
    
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
    const today = new Date();
    const daysSinceStart = Math.floor((today - startDate) / (24 * 60 * 60 * 1000));
    
    // Navigate to show today in the current view
    const halfWindow = Math.floor(visibleDays / 2);
    currentViewStart = Math.max(0, daysSinceStart - halfWindow);
    currentViewStart = Math.min(totalDays - visibleDays, currentViewStart);
    
    console.log(`Navigated to today (day ${daysSinceStart}), window start: ${currentViewStart}`);
    
    renderSchedule();
    addMonthHeaders();
    addMonthSeparators();
}

// Removed virtual scrolling complexity - now using simple view-based rendering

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

// Crew Performance Functions
function populateCrewPerformanceTable() {
    console.log('=== CREW PERFORMANCE TABLE DEBUG ===');
    const tbody = document.getElementById('crewPerformanceTable');
    if (!tbody) {
        console.error('crewPerformanceTable tbody not found!');
        return;
    }
    
    console.log('Current pilots data:', pilots);
    console.log('Number of pilots:', pilots ? pilots.length : 0);
    
    tbody.innerHTML = '';
    
    if (!pilots || pilots.length === 0) {
        console.error('No pilots data available for performance table');
        return;
    }
    
    pilots.forEach((pilot, index) => {
        console.log(`Processing pilot ${index + 1}:`, pilot);
        const row = document.createElement('tr');
        
        const stats = calculatePilotStats(pilot);
        console.log(`Stats for ${pilot.name}:`, stats);
        
        row.innerHTML = `
            <td style="text-align: center; color: #e2e8f0;">${pilot.name}</td>
            <td style="text-align: center; color: #06b6d4; font-weight: bold;">${pilot.crew_role || pilot.role || 'Pilot'}</td>
            <td style="text-align: center; color: #10b981;">${stats.workedDaysQtr} / ${stats.workedDaysYear}</td>
            <td style="text-align: center; color: #f59e0b;">${stats.offDaysQtr} / ${stats.offDaysYear}</td>
            <td style="text-align: center; color: #8b5cf6;">${stats.incentiveDaysQtr} / ${stats.incentiveDaysYear}</td>
        `;
        
        tbody.appendChild(row);
    });
    
    console.log('Performance table populated with', pilots.length, 'rows');
}

function populatePTOBalanceTable() {
    const tbody = document.getElementById('ptoBalanceTable');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    pilots.forEach(pilot => {
        const row = document.createElement('tr');
        
        const ptoStats = calculatePTOStats(pilot);
        
        row.innerHTML = `
            <td style="color: #e2e8f0;">${pilot.name}</td>
            <td style="color: #10b981; text-align: center;">${ptoStats.available}</td>
            <td style="color: #ef4444; text-align: center;">${ptoStats.used}</td>
        `;
        
        tbody.appendChild(row);
    });
}

function calculatePilotStats(pilot) {
    let workedDaysYear = 0, offDaysYear = 0, incentiveDaysYear = 0;
    let workedDaysQtr = 0, offDaysQtr = 0, incentiveDaysQtr = 0;
    
    const today = new Date();
    console.log(`=== TODAY IS: ${today.toDateString()} (${today.toISOString()}) ===`);
    
    // Get current quarter properly
    const currentMonth = today.getMonth(); // 0-11
    let quarterStartMonth;
    if (currentMonth <= 2) quarterStartMonth = 0; // Q1: Jan-Mar
    else if (currentMonth <= 5) quarterStartMonth = 3; // Q2: Apr-Jun  
    else if (currentMonth <= 8) quarterStartMonth = 6; // Q3: Jul-Sep
    else quarterStartMonth = 9; // Q4: Oct-Dec
    
    const quarterStartDate = new Date(today.getFullYear(), quarterStartMonth, 1);
    const yearStartDate = new Date(today.getFullYear(), 0, 1);
    
    console.log(`=== CALCULATING STATS FOR ${pilot.name} ===`);
    console.log(`Quarter: ${quarterStartMonth/3 + 1}, Quarter start: ${quarterStartDate.toDateString()}`);
    console.log(`Year start: ${yearStartDate.toDateString()}`);
    console.log(`Today: ${today.toDateString()}`);
    console.log(`Has blocks:`, !!pilot.blocks, `Has schedule:`, !!pilot.schedule);
    
    // Add debugging for date counting boundaries
    console.log(`Date boundaries - Year start: ${yearStartDate}, Quarter start: ${quarterStartDate}, Today: ${today}`);
    
    // Handle both blocks format (from interactive) and schedule format (from JSON)
    if (pilot.blocks && pilot.blocks.length > 0) {
        // Use blocks format (from interactive schedule modifications)
        console.log(`Using blocks format for ${pilot.name}:`, pilot.blocks);
        console.log(`First block details:`, pilot.blocks[0]);
        console.log(`First block keys:`, Object.keys(pilot.blocks[0] || {}));
        console.log(`First block JSON:`, JSON.stringify(pilot.blocks[0], null, 2));
        
        pilot.blocks.forEach((block, blockIndex) => {
            console.log(`Block ${blockIndex}:`, block, `Role: ${block.role}, Start: ${block.start}, Length: ${block.length}`);
            
            // Skip blocks without proper data
            if (!block.role || block.start === undefined || block.length === undefined || block.length === 0) {
                console.warn(`Skipping invalid block ${blockIndex} for ${pilot.name}:`, block);
                return;
            }
            
            // Only count days up to today (not future)
            const blockStartFromToday = block.start;
            const blockEndFromToday = block.start + block.length - 1;
            
            console.log(`Processing block ${blockIndex} for ${pilot.name}: days ${blockStartFromToday} to ${blockEndFromToday}, role: ${block.role}`);
            
            for (let dayIndex = blockStartFromToday; dayIndex <= blockEndFromToday; dayIndex++) {
                const scheduleDate = new Date(today);
                scheduleDate.setDate(scheduleDate.getDate() + dayIndex);
                
                // Count ALL days for now to debug (remove future filter temporarily)
                // if (scheduleDate <= today) {
                if (true) {  // DEBUG: Count all days to see totals
                    console.log(`Day ${dayIndex} (${scheduleDate.toDateString()}) - ${block.role} for ${pilot.name}`);
                    console.log(`  Past/present? ${scheduleDate <= today}`);
                    console.log(`  In year range? ${scheduleDate >= yearStartDate}`);
                    console.log(`  In quarter range? ${scheduleDate >= quarterStartDate}`);
                    
                    // Count for annual (year to date)
                    if (scheduleDate >= yearStartDate) {
                        // Days worked: P, S, R, T, H
                        if (block.role === 'P' || block.role === 'S' || block.role === 'R' || block.role === 'T' || block.role === 'H') {
                            workedDaysYear++;
                            console.log(`  Added to worked days year (${block.role}): ${workedDaysYear}`);
                        } else if (block.role === 'X') {
                            offDaysYear++;
                            console.log(`  Added to off days year: ${offDaysYear}`);
                        } else if (block.role === 'I') {
                            incentiveDaysYear++;
                            console.log(`  Added to incentive days year: ${incentiveDaysYear}`);
                        }
                    }
                    
                    // Count for quarter (quarter to date)  
                    if (scheduleDate >= quarterStartDate) {
                        // Days worked: P, S, R, T, H
                        if (block.role === 'P' || block.role === 'S' || block.role === 'R' || block.role === 'T' || block.role === 'H') {
                            workedDaysQtr++;
                            console.log(`  Added to worked days qtr (${block.role}): ${workedDaysQtr}`);
                        } else if (block.role === 'X') {
                            offDaysQtr++;
                            console.log(`  Added to off days qtr: ${offDaysQtr}`);
                        } else if (block.role === 'I') {
                            incentiveDaysQtr++;
                            console.log(`  Added to incentive days qtr: ${incentiveDaysQtr}`);
                        }
                    }
                } else {
                    console.log(`Skipping future day ${dayIndex} (${scheduleDate.toDateString()}) for ${pilot.name}`);
                }
            }
        });
    } else if (pilot.schedule && pilot.schedule.length > 0) {
        // Use schedule format (from JSON data)
        console.log(`Using schedule format for ${pilot.name}: first 10 days:`, pilot.schedule.slice(0, 10));
        
        pilot.schedule.forEach((duty, dayIndex) => {
            if (!duty) return;
            
            const scheduleDate = new Date(today);
            scheduleDate.setDate(scheduleDate.getDate() + dayIndex);
            
            // Count ALL days for now to debug (remove future filter temporarily)  
            // if (scheduleDate <= today) {
            if (true) {  // DEBUG: Count all days to see totals
                // Count for annual (year to date)
                if (scheduleDate >= yearStartDate) {
                    // Days worked: P, S, R, T, H
                    if (duty === 'P' || duty === 'S' || duty === 'R' || duty === 'T' || duty === 'H') {
                        workedDaysYear++;
                    } else if (duty === 'X') {
                        offDaysYear++;
                    } else if (duty === 'I') {
                        incentiveDaysYear++;
                    }
                }
                
                // Count for quarter (quarter to date)  
                if (scheduleDate >= quarterStartDate) {
                    // Days worked: P, S, R, T, H
                    if (duty === 'P' || duty === 'S' || duty === 'R' || duty === 'T' || duty === 'H') {
                        workedDaysQtr++;
                    } else if (duty === 'X') {
                        offDaysQtr++;
                    } else if (duty === 'I') {
                        incentiveDaysQtr++;
                    }
                }
            }
        });
    }
    
    console.log(`${pilot.name} final stats: Work QTR/Year: ${workedDaysQtr}/${workedDaysYear}, Off QTR/Year: ${offDaysQtr}/${offDaysYear}, Incentive QTR/Year: ${incentiveDaysQtr}/${incentiveDaysYear}`);
    
    return {
        workedDaysQtr, workedDaysYear,
        offDaysQtr, offDaysYear,
        incentiveDaysQtr, incentiveDaysYear
    };
}

function calculatePTOStats(pilot) {
    if (!pilot.blocks) {
        return { available: 28, used: 0 };
    }
    
    let vacationDaysUsed = 0;
    
    pilot.blocks.forEach(block => {
        if (block.role === 'V') {
            vacationDaysUsed += block.length;
        }
    });
    
    const annualPTO = 28; // Standard annual PTO
    
    return {
        available: annualPTO,
        used: vacationDaysUsed
    };
}

// Update crew counts and highlighting
function updateCrewCounts() {
    const scheduleTable = document.getElementById('scheduleTable');
    if (scheduleTable) {
        addCrewCountRow(scheduleTable);
        applyOverlapHighlighting();
    }
}

// Add crew count row with simplified visual system
function addCrewCountRow(table) {
    const tbody = table.querySelector('tbody');
    if (!tbody) return;
    
    // Remove any existing crew count row first
    const existingCountRow = tbody.querySelector('tr.crew-count-row');
    if (existingCountRow) {
        existingCountRow.remove();
    }
    
    // Fixed aircraft count
    const aircraftCount = 2;
    
    // Calculate required crew per day
    const requiredPilots = aircraftCount * 2; // 2 pilots per aircraft
    const requiredCabinServers = aircraftCount * 1; // 1 cabin server per aircraft
    
    // Analyze overlaps and apply hash patterns to schedule bars
    const overlapDays = detectOverlapDays();
    applyOverlapHashPatterns(overlapDays);
    
    // Check if we need to show crew count row (only for shortages)
    const needsCountRow = checkForShortages(requiredPilots, requiredCabinServers);
    
    if (!needsCountRow) {
        return; // Hide row when fully staffed
    }
    
    // Create crew count row for shortages only
    const countRow = document.createElement('tr');
    countRow.className = 'crew-count-row'; // Add class for identification
    countRow.style.cssText = `
        background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
        border-top: 2px solid rgba(239, 68, 68, 0.3);
        font-weight: bold;
    `;
    
    // Label cell
    const labelCell = document.createElement('td');
    labelCell.textContent = 'Crew Shortage';
    labelCell.style.cssText = `
        width: 120px;
        position: sticky;
        left: 0;
        background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
        font-weight: bold;
        z-index: 10;
        border-right: 2px solid rgba(239, 68, 68, 0.3);
        color: #ef4444;
        padding: 8px 12px;
        box-shadow: 2px 0 8px rgba(0, 0, 0, 0.3);
        text-align: center;
    `;
    countRow.appendChild(labelCell);
    
    // Count cells - only show shortages
    for (let dayIndex = 0; dayIndex < visibleDays; dayIndex++) {
        const actualDayIndex = currentViewStart + dayIndex;
        const countCell = document.createElement('td');
        
        const crewCount = getCrewCountForDay(actualDayIndex);
        const pilotCount = crewCount.pilots;
        const cabinServerCount = crewCount.cabinServers;
        
        const hasShortage = pilotCount < requiredPilots || cabinServerCount < requiredCabinServers;
        
        if (hasShortage) {
            countCell.textContent = `${pilotCount}/${cabinServerCount}`;
            countCell.style.cssText = `
                text-align: center;
                padding: 6px 2px;
                background: rgba(239, 68, 68, 0.2);
                border: 1px solid rgba(239, 68, 68, 0.3);
                color: #ef4444;
                font-weight: bold;
                font-size: 0.85em;
                width: ${pxPerDay}px;
                min-width: ${pxPerDay}px;
                max-width: ${pxPerDay}px;
            `;
            countCell.title = `SHORTAGE: Need ${requiredPilots} pilots and ${requiredCabinServers} cabin servers`;
        } else {
            countCell.style.cssText = `
                width: ${pxPerDay}px;
                min-width: ${pxPerDay}px;
                max-width: ${pxPerDay}px;
                border: 1px solid rgba(255, 255, 255, 0.1);
            `;
        }
        
        countRow.appendChild(countCell);
    }
    
    tbody.appendChild(countRow);
}

// Check if any days have crew shortages
function checkForShortages(requiredPilots, requiredCabinServers) {
    for (let dayIndex = 0; dayIndex < visibleDays; dayIndex++) {
        const actualDayIndex = currentViewStart + dayIndex;
        const crewCount = getCrewCountForDay(actualDayIndex);
        
        if (crewCount.pilots < requiredPilots || crewCount.cabinServers < requiredCabinServers) {
            return true;
        }
    }
    return false;
}

// Apply focused cell highlighting for crew overlaps
function applyOverlapHighlighting() {
    console.log('Applying overlap highlighting...');
    
    // Clear any existing overlap styling first
    const allCells = document.querySelectorAll('td');
    allCells.forEach(cell => {
        cell.classList.remove('pilot-overlap', 'cabin-overlap');
        const existingOverlays = cell.querySelectorAll('.overlap-highlight');
        existingOverlays.forEach(overlay => overlay.remove());
    });
    
    // Fixed aircraft count
    const aircraftCount = 2;
    const maxPilotsPerAircraft = 2;
    const maxCabinServersPerAircraft = 1;
    
    console.log(`Checking overlaps for ${aircraftCount} aircraft - max ${maxPilotsPerAircraft * aircraftCount} pilots, ${maxCabinServersPerAircraft * aircraftCount} cabin servers`);
    
    // Check each visible day for overlaps
    for (let dayIndex = 0; dayIndex < visibleDays; dayIndex++) {
        const actualDayIndex = currentViewStart + dayIndex;
        const crewCount = getCrewCountForDay(actualDayIndex);
        
        // Calculate date for debugging
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + actualDayIndex);
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        const pilotOverlap = crewCount.pilots > (maxPilotsPerAircraft * aircraftCount);
        const cabinOverlap = crewCount.cabinServers > (maxCabinServersPerAircraft * aircraftCount);
        
        // Log overlap detection
        if (pilotOverlap || cabinOverlap) {
            console.log(`OVERLAP FOUND ${dateStr} (day ${actualDayIndex}): ${crewCount.pilots} pilots, ${crewCount.cabinServers} cabin servers`);
            console.log(`  - Pilot overlap: ${pilotOverlap}, Cabin overlap: ${cabinOverlap}`);
            
            // Apply column highlighting for this day
            applyColumnHighlight(dayIndex, pilotOverlap, cabinOverlap);
        }
    }
}

// Apply blue/yellow highlight to specific column
function applyColumnHighlight(dayIndex, pilotOverlap, cabinOverlap) {
    const table = document.getElementById('scheduleTable');
    if (!table) return;
    
    // Get all cells in this column (dayIndex + 1 because first column is pilot names)
    const columnIndex = dayIndex + 1;
    const rows = table.querySelectorAll('tr');
    
    rows.forEach((row, rowIndex) => {
        if (rowIndex === 0) return; // Skip header row
        
        const cell = row.cells[columnIndex];
        if (!cell) return;
        
        // Create overlay div for highlighting
        const overlay = document.createElement('div');
        overlay.className = 'overlap-highlight';
        overlay.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            pointer-events: none;
            z-index: 5;
        `;
        
        // Set highlight color based on overlap type
        if (pilotOverlap) {
            overlay.style.background = 'rgba(59, 130, 246, 0.3)'; // Blue for pilot overlap
            console.log(`Applied BLUE highlight to column ${columnIndex} row ${rowIndex}`);
        } else if (cabinOverlap) {
            overlay.style.background = 'rgba(245, 158, 11, 0.4)'; // Yellow for cabin overlap
            console.log(`Applied YELLOW highlight to column ${columnIndex} row ${rowIndex}`);
        }
        
        // Ensure cell is positioned relative for overlay
        if (cell.style.position !== 'relative') {
            cell.style.position = 'relative';
        }
        
        cell.appendChild(overlay);
    });
}

function applyOverlapHashPatterns(overlapDays) {
    // Clear any existing overlap styling first
    const allCells = document.querySelectorAll('td');
    allCells.forEach(cell => {
        cell.classList.remove('pilot-overlap', 'cabin-overlap');
        const existingMarkers = cell.querySelectorAll('.pilot-overlap-marker, .cabin-overlap-marker');
        existingMarkers.forEach(marker => marker.remove());
    });
    
    // Fixed aircraft count
    const aircraftCount = 2;
    const maxPilotsPerAircraft = 2;
    const maxCabinServersPerAircraft = 1;
    
    console.log(`Checking overlaps for ${aircraftCount} aircraft - need max ${maxPilotsPerAircraft * aircraftCount} pilots, ${maxCabinServersPerAircraft * aircraftCount} cabin servers`);
    
    // Check each visible day for overlaps
    for (let dayIndex = 0; dayIndex < visibleDays; dayIndex++) {
        const actualDayIndex = currentViewStart + dayIndex;
        const crewCount = getCrewCountForDay(actualDayIndex);
        
        // Calculate what day this represents (for debugging July 25th)
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + actualDayIndex);
        const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        const pilotOverlap = crewCount.pilots > (maxPilotsPerAircraft * aircraftCount);
        const cabinOverlap = crewCount.cabinServers > (maxCabinServersPerAircraft * aircraftCount);
        
        // Enhanced debug logging for all overlap situations
        if (pilotOverlap || cabinOverlap || crewCount.pilots >= 3 || crewCount.cabinServers >= 2) {
            console.log(`OVERLAP CHECK ${dateStr} (day ${actualDayIndex}): ${crewCount.pilots} pilots, ${crewCount.cabinServers} cabin servers`);
            console.log(`  - Aircraft: ${aircraftCount}, Max pilots: ${maxPilotsPerAircraft * aircraftCount}, Max cabin: ${maxCabinServersPerAircraft * aircraftCount}`);
            console.log(`  - Pilot overlap: ${pilotOverlap}, Cabin overlap: ${cabinOverlap}`);
        }
        
        if (pilotOverlap || cabinOverlap) {
            // Find all pilots that have active assignments on this day
            pilots.forEach((pilot, pilotIndex) => {
                if (!pilot.blocks) return;
                
                pilot.blocks.forEach(block => {
                    const blockStart = block.start;
                    const blockEnd = block.start + block.length;
                    
                    // Check if this block covers the overlap day
                    if (actualDayIndex >= blockStart && actualDayIndex < blockEnd) {
                        const isPilot = block.role === 'P' || block.role === 'S';
                        const isCabinServer = block.role === 'H';
                        
                        // Only highlight cells for the relevant role type that's overlapping
                        if ((pilotOverlap && isPilot) || (cabinOverlap && isCabinServer)) {
                            const rows = document.querySelectorAll('#scheduleTableBody tr');
                            if (rows[pilotIndex]) {
                                const scheduleCell = rows[pilotIndex].querySelector('td:nth-child(2)');
                                if (scheduleCell) {
                                    // Create precise column overlay
                                    const overlayDiv = document.createElement('div');
                                    overlayDiv.className = pilotOverlap && isPilot ? 'pilot-overlap-marker' : 'cabin-overlap-marker';
                                    overlayDiv.style.cssText = `
                                        position: absolute;
                                        left: ${dayIndex * pxPerDay}px;
                                        top: 0;
                                        width: ${pxPerDay}px;
                                        height: 100%;
                                        background: ${pilotOverlap && isPilot ? 'rgba(59, 130, 246, 0.3)' : 'rgba(255, 193, 7, 0.3)'};
                                        border: 2px solid ${pilotOverlap && isPilot ? 'rgba(59, 130, 246, 0.6)' : 'rgba(255, 193, 7, 0.6)'};
                                        border-radius: 4px;
                                        pointer-events: none;
                                        z-index: 10;
                                    `;
                                    
                                    scheduleCell.appendChild(overlayDiv);
                                    
                                    console.log(`✓ HIGHLIGHT ADDED: ${pilotOverlap && isPilot ? 'BLUE pilot' : 'YELLOW cabin'} highlight for ${pilot.id} on ${dateStr} at column ${dayIndex}`);
                                }
                            }
                        }
                    }
                });
            });
        }
    }
}

// Get crew count for specific day
function getCrewCountForDay(dayIndex) {
    let pilotCount = 0;
    let cabinServerCount = 0;
    
    // Calculate what day this represents for debugging
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + dayIndex);
    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    
    pilots.forEach(pilot => {
        if (pilot.blocks) {
            pilot.blocks.forEach(block => {
                const blockStart = block.start;
                const blockEnd = block.start + block.length;
                
                // Check if this day falls within the block
                if (dayIndex >= blockStart && dayIndex < blockEnd) {
                    if (block.role === 'P' || block.role === 'S') {
                        pilotCount++;
                        // Debug logging for July 25th area
                        if (dateStr.includes('Jul 25')) {
                            console.log(`${dateStr} (day ${dayIndex}): Found pilot ${pilot.id} with ${block.role} (block: ${blockStart}-${blockEnd})`);
                        }
                    } else if (block.role === 'H') {
                        cabinServerCount++;
                        if (dateStr.includes('Jul 25')) {
                            console.log(`${dateStr} (day ${dayIndex}): Found cabin server ${pilot.id} with ${block.role} (block: ${blockStart}-${blockEnd})`);
                        }
                    }
                }
            });
        }
    });
    
    // Additional debug for overlap detection
    if (pilotCount > 2 || cabinServerCount > 1) {
        console.log(`${dateStr} OVERLAP DETECTED: ${pilotCount} pilots, ${cabinServerCount} cabin servers`);
    }
    
    return { pilots: pilotCount, cabinServers: cabinServerCount };
}

// Detect overlap days where crews are ending and beginning
function detectOverlapDays() {
    const overlapDays = new Set();
    
    // Find all block transitions
    const transitions = [];
    pilots.forEach(pilot => {
        if (pilot.blocks) {
            pilot.blocks.forEach(block => {
                if (block.role === 'P' || block.role === 'S' || block.role === 'H') {
                    transitions.push({
                        day: block.start,
                        type: 'start',
                        role: block.role,
                        pilot: pilot.id
                    });
                    transitions.push({
                        day: block.start + block.length - 1,
                        type: 'end',
                        role: block.role,
                        pilot: pilot.id
                    });
                }
            });
        }
    });
    
    // Group by day and check for overlaps
    const dayTransitions = {};
    transitions.forEach(t => {
        if (!dayTransitions[t.day]) dayTransitions[t.day] = [];
        dayTransitions[t.day].push(t);
    });
    
    // Check each day for end + start combinations
    Object.keys(dayTransitions).forEach(day => {
        const dayNum = parseInt(day);
        const dayEvents = dayTransitions[day];
        
        const endings = dayEvents.filter(e => e.type === 'end');
        const beginnings = dayEvents.filter(e => e.type === 'start');
        
        // Check for pilot overlaps
        const pilotEndings = endings.filter(e => e.role === 'P' || e.role === 'S').length;
        const pilotBeginnings = beginnings.filter(e => e.role === 'P' || e.role === 'S').length;
        
        // Check for cabin server overlaps  
        const csEndings = endings.filter(e => e.role === 'H').length;
        const csBeginnings = beginnings.filter(e => e.role === 'H').length;
        
        if ((pilotEndings > 0 && pilotBeginnings > 0) || (csEndings > 0 && csBeginnings > 0)) {
            overlapDays.add(dayNum);
        }
    });
    
    return overlapDays;
}

// Determine crew status for a day
function determineCrewStatus(pilotCount, cabinServerCount, requiredPilots, requiredCabinServers, hasOverlap) {
    const pilotShortage = pilotCount < requiredPilots;
    const cabinServerShortage = cabinServerCount < requiredCabinServers;
    const pilotExcess = pilotCount > requiredPilots;
    const cabinServerExcess = cabinServerCount > requiredCabinServers;
    
    if (hasOverlap) {
        return 'overlap';
    } else if (pilotShortage || cabinServerShortage) {
        return 'shortage';
    } else if (pilotExcess || cabinServerExcess) {
        return 'excess';
    } else {
        return 'adequate';
    }
}

// Get visual elements for crew status
function getCrewStatusVisuals(status, pilotCount, cabinServerCount, requiredPilots, requiredCabinServers) {
    const displayText = `${pilotCount}/${cabinServerCount}`;
    
    switch (status) {
        case 'shortage':
            return {
                icon: '⚠️',
                color: '#ef4444',
                bgColor: 'linear-gradient(135deg, rgba(239, 68, 68, 0.2) 0%, rgba(220, 38, 38, 0.1) 100%)',
                displayText
            };
        case 'overlap':
            return {
                icon: '🔄',
                color: '#f59e0b',
                bgColor: 'linear-gradient(135deg, rgba(245, 158, 11, 0.2) 0%, rgba(217, 119, 6, 0.1) 100%)',
                displayText
            };
        case 'excess':
            return {
                icon: '📈',
                color: '#3b82f6',
                bgColor: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(37, 99, 235, 0.1) 100%)',
                displayText
            };
        case 'adequate':
        default:
            return {
                icon: '✅',
                color: '#10b981',
                bgColor: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(5, 150, 105, 0.1) 100%)',
                displayText
            };
    }
}

// Get tooltip text for crew status
function getCrewTooltip(status, pilotCount, cabinServerCount, requiredPilots, requiredCabinServers) {
    const base = `Pilots: ${pilotCount}/${requiredPilots}, Cabin Servers: ${cabinServerCount}/${requiredCabinServers}`;
    
    switch (status) {
        case 'shortage':
            return `${base} - SHORTAGE: Insufficient crew coverage`;
        case 'overlap':
            return `${base} - OVERLAP: Crew transition day (off-going + on-coming)`;
        case 'excess':
            return `${base} - EXCESS: Above required crew levels`;
        case 'adequate':
        default:
            return `${base} - ADEQUATE: Proper crew coverage`;
    }
}

// Display pilot performance tables based on schedule data  
function displayPilotPerformance() {
    console.log('=== DISPLAYING PILOT PERFORMANCE ===');
    
    // Use current pilots data (which gets updated with interactive changes)
    const currentPilotsData = pilots.length > 0 ? pilots : pilotsData;
    
    if (!currentPilotsData || currentPilotsData.length === 0) {
        console.error('No pilots data available for performance display');
        return;
    }
    
    console.log('Using current pilots data for performance:', currentPilotsData);
    console.log('Global pilots variable before performance update:', pilots);
    
    // Make sure global pilots variable is updated and has the right structure
    if (currentPilotsData && currentPilotsData.length > 0) {
        pilots = currentPilotsData;
        console.log('Updated global pilots variable:', pilots);
        
        // Final verification of data structure before calculations
        console.log('=== FINAL DATA VERIFICATION ===');
        pilots.forEach((pilot, index) => {
            console.log(`Pilot ${index + 1} (${pilot.name}):`);
            console.log(`  ID: ${pilot.id}`);
            console.log(`  Crew Role: ${pilot.crew_role}`);
            console.log(`  Blocks count: ${pilot.blocks ? pilot.blocks.length : 'NO BLOCKS'}`);
            console.log(`  Schedule length: ${pilot.schedule ? pilot.schedule.length : 'NO SCHEDULE'}`);
            
            if (pilot.blocks && pilot.blocks.length > 0) {
                console.log(`  Blocks details:`, pilot.blocks);
                pilot.blocks.forEach((block, blockIndex) => {
                    console.log(`    Block ${blockIndex}: start=${block.start}, length=${block.length}, role=${block.role}`);
                });
            }
        });
    }
    
    populateCrewPerformanceTable();
    populatePTOBalanceTable();
}