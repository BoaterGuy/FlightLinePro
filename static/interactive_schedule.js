// Global configuration
let pilots = [];
let visibleDays = 365;
let startDate = new Date(new Date().getFullYear(), 0, 1); // January 1st of current year
let pxPerDay = 40;
let aircraftCount = 2;
let copiedBlock = null;

// Calculate today's position for highlighting
function getTodayIndex() {
    // For dynamic views starting from today, today is always at index 0
    return 0;
}

// Initialize schedule start date to beginning of current year
function initializeScheduleStartDate() {
    const today = new Date();
    scheduleStartDate = new Date(today.getFullYear(), 0, 1); // January 1st of current year
}

// View window configurations - dynamic based on current date
function getViewConfigs() {
    const today = new Date();
    const currentMonth = today.toLocaleString('default', { month: 'long', year: 'numeric' });
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    const nextMonthName = nextMonth.toLocaleString('default', { month: 'long', year: 'numeric' });
    
    const currentYear = today.getFullYear();
    const currentQuarter = Math.floor(today.getMonth() / 3) + 1;
    
    return {
        '1month': { days: 31, title: currentMonth },
        '2months': { days: 62, title: `${currentMonth} - ${nextMonthName}` },
        'quarter': { days: 92, title: `Q${currentQuarter} ${currentYear}` }
    };
}

// Main schedule rendering function
function renderSchedule() {
    console.log("🔄 renderSchedule called, visibleDays=", visibleDays, "pilots:", pilots?.length);
    
    if (!pilots || pilots.length === 0) {
        console.error('❌ No pilots data to render - pilots array is empty or undefined:', pilots);
        return;
    }
    
    // Step 1: Calculate pxPerDay based on container width
    const scrollContainer = document.querySelector('.scroll-container');
    if (scrollContainer) {
        pxPerDay = Math.floor(scrollContainer.clientWidth / visibleDays);
        if (pxPerDay < 10) pxPerDay = 10; // Minimum readable width
    }
    
    console.log(`Calculated pxPerDay: ${pxPerDay}px for ${visibleDays} days`);
    console.log('Pilots to render:', pilots.map(p => `${p.id} (${p.blocks?.length || 0} blocks)`));
    
    // Step 2: Get correct table element and clear it
    const table = document.getElementById('scheduleTable');
    if (!table) {
        console.error('❌ scheduleTable element not found!');
        return;
    }
    
    // Clear existing content
    const thead = table.querySelector('thead');
    const tbody = document.getElementById('scheduleTableBody'); // Use the correct ID
    
    if (thead) {
        thead.innerHTML = '';
        
        // Create header row
        const headerRow = document.createElement('tr');
        
        // Pilot name column
        const pilotHeader = document.createElement('th');
        pilotHeader.textContent = 'Pilot ID';
        pilotHeader.style.width = `${pxPerDay}px`;
        pilotHeader.style.minWidth = `${pxPerDay}px`;
        headerRow.appendChild(pilotHeader);
        
        // Day columns - calculate date from today  
        const today = new Date();
        for (let i = 0; i < visibleDays; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() + i);
            
            const th = document.createElement('th');
            th.innerHTML = `${d.getMonth() + 1}/${d.getDate()}<br>${d.toLocaleDateString('en-US', { weekday: 'short' })}`;
            th.style.width = `${pxPerDay}px`;
            th.style.minWidth = `${pxPerDay}px`;
            th.style.textAlign = 'center';
            th.style.fontSize = '0.8em';
            
            // Weekend styling
            if (d.getDay() === 0 || d.getDay() === 6) {
                th.classList.add('weekend');
            }
            
            headerRow.appendChild(th);
        }
        
        thead.appendChild(headerRow);
    }
    
    // Step 3: Build pilot rows
    if (tbody) {
        console.log('✅ Found tbody element, building pilot rows...');
        tbody.innerHTML = '';
        
        pilots.forEach(pilot => {
            const tr = document.createElement('tr');
            
            // Pilot ID cell
            const pilotCell = document.createElement('td');
            pilotCell.textContent = pilot.id || pilot.name;
            pilotCell.style.width = `${pxPerDay}px`;
            pilotCell.style.minWidth = `${pxPerDay}px`;
            pilotCell.style.fontWeight = 'bold';
            pilotCell.style.position = 'relative';
            tr.appendChild(pilotCell);
            
            // Schedule cells container - we'll use the first cell for positioning
            const scheduleCell = document.createElement('td');
            scheduleCell.colSpan = visibleDays;
            scheduleCell.style.position = 'relative';
            scheduleCell.style.width = `${visibleDays * pxPerDay}px`;
            scheduleCell.style.height = '40px';
            tr.appendChild(scheduleCell);
            
            // Add schedule blocks as positioned divs
            if (pilot.blocks) {
                pilot.blocks.forEach((block, blockIndex) => {
                    const bar = document.createElement('div');
                    bar.className = 'bar';
                    bar.dataset.pilot = pilot.id || pilot.name;
                    bar.dataset.blockIndex = blockIndex;
                    bar.dataset.role = block.role;
                    
                    // Position and size - handle both formats
                    const blockStart = block.start || 0;
                    const blockLength = block.length || (block.end ? block.end - blockStart + 1 : 1);
                    
                    bar.style.left = `${blockStart * pxPerDay}px`;
                    bar.style.width = `${blockLength * pxPerDay}px`;
                    bar.style.height = '32px';
                    bar.style.position = 'absolute';
                    bar.style.top = '4px';
                    bar.style.zIndex = '10';
                    
                    // Role-based styling
                    applyRoleStyling(bar, block.role);
                    
                    // Add to schedule cell
                    scheduleCell.appendChild(bar);
                });
            }
            
            tbody.appendChild(tr);
            console.log(`✅ Added pilot row for ${pilot.id} with ${pilot.blocks?.length || 0} blocks`);
        });
        console.log('✅ All pilot rows added to table');
    } else {
        console.error('❌ tbody element not found!');
    }
    
    // Step 4: Initialize interactions
    initInteract();
}

// Role-based styling for schedule blocks
function applyRoleStyling(element, role) {
    element.style.borderRadius = '6px';
    element.style.border = '1px solid rgba(255, 255, 255, 0.2)';
    element.style.cursor = 'grab';
    element.style.display = 'flex';
    element.style.alignItems = 'center';
    element.style.justifyContent = 'center';
    element.style.color = 'white';
    element.style.fontWeight = 'bold';
    element.style.fontSize = '0.85rem';
    element.style.textShadow = '1px 1px 2px rgba(0,0,0,0.7)';
    element.textContent = role;
    
    switch(role) {
        case 'P': // PIC - Pilot in Command
            element.style.background = 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #1d4ed8 100%)';
            break;
        case 'S': // SIC - Second in Command  
            element.style.background = 'linear-gradient(135deg, #87ceeb 0%, #4682b4 100%)';
            element.style.border = '2px solid #2c3e50';
            element.style.color = '#2c3e50';
            break;
        case 'H': // CS - Cabin Server
            element.style.background = 'linear-gradient(135deg, #f39c12 0%, #e67e22 100%)';
            break;
        case 'X': // Off duty
            element.style.background = 'linear-gradient(135deg, #95a5a6 0%, #7f8c8d 100%)';
            break;
        case 'V': // Vacation
            element.style.background = 'linear-gradient(135deg, #f1c40f 0%, #f39c12 50%, #e67e22 100%)';
            element.innerHTML = '🌴 V';
            break;
        case 'T': // Travel
            element.style.background = 'linear-gradient(135deg, #9b59b6 0%, #8e44ad 100%)';
            break;
        case 'R': // Recurrent training
            element.style.background = 'linear-gradient(135deg, #663399 0%, #4b0082 100%)';
            element.innerHTML = '🏫 R';
            break;
        case 'I': // Incentive
            element.style.background = 'linear-gradient(135deg, #27ae60 0%, #1e8449 100%)';
            element.innerHTML = '💰 I';
            break;
        default:
            element.style.background = '#95a5a6';
            break;
    }
}

// Initialize drag/drop interactions and tooltips
function initInteract() {
    console.log('Initializing interactions...');
    
    // Remove existing event listeners to prevent duplicates
    document.removeEventListener('mousedown', handleMouseDown);
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    
    // Add fresh event listeners
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    
    // Initialize tooltips (if function exists)
    if (typeof initTooltips === 'function') {
        initTooltips();
    } else {
        console.log('⚠️ initTooltips function not found, skipping tooltip initialization');
    }
}

// Basic tooltip initialization (placeholder for now)
function initTooltips() {
    console.log('📌 Tooltips initialized');
    // Tooltip functionality can be added here later
}

// Interaction state
let activeBar = null;
let isDragging = false;
let isResizing = false;
let dragStartX = 0;
let dragStartY = 0;
let dragStartLeft = 0;
let dragStartWidth = 0;
let resizeMode = '';
let copiedSchedule = null;
let copiedBlock = null;

// Overlap detection and conflict resolution
function checkSameRowOverlap(pilotId, startDay, endDay, newRole, excludeBlockIndex = -1) {
    const pilot = pilots.find(p => p.id === pilotId);
    if (!pilot) return { conflict: false, overwrites: [] };
    
    const conflicts = [];
    const overwrites = [];
    const workingRoles = ['P', 'S', 'I', 'T', 'R'];
    
    pilot.blocks.forEach((block, index) => {
        // Skip the block we're currently moving
        if (index === excludeBlockIndex) return;
        
        const blockEnd = block.length ? block.start + block.length : (block.end || block.start) + 1;
        
        // Check if blocks overlap
        if (block.start < endDay && blockEnd > startDay) {
            const overlapStart = Math.max(block.start, startDay);
            const overlapEnd = Math.min(blockEnd, endDay);
            
            if (workingRoles.includes(block.role) && workingRoles.includes(newRole)) {
                // Hard conflict - working roles cannot overlap
                conflicts.push({
                    type: 'hard_conflict',
                    existingRole: block.role,
                    overlapStart,
                    overlapEnd
                });
            } else if (block.role === 'X' && workingRoles.includes(newRole)) {
                // Soft overwrite - can overwrite X but should highlight
                overwrites.push({
                    type: 'overwrite_x',
                    overlapStart,
                    overlapEnd
                });
            } else if (block.role === 'V' && workingRoles.includes(newRole)) {
                // Vacation overwrite - requires confirmation
                overwrites.push({
                    type: 'overwrite_vacation',
                    overlapStart,
                    overlapEnd
                });
            }
        }
    });
    
    return {
        conflict: conflicts.length > 0,
        conflicts,
        overwrites
    };
}

function checkSameColumnOverlap(dayIndex) {
    const pilotCounts = { P: 0, S: 0, H: 0, I: 0, T: 0, R: 0 };
    
    pilots.forEach(pilot => {
        pilot.blocks.forEach(block => {
            if (block.start <= dayIndex && block.start + block.length > dayIndex) {
                if (pilotCounts.hasOwnProperty(block.role)) {
                    pilotCounts[block.role]++;
                }
            }
        });
    });
    
    const totalPilots = pilotCounts.P + pilotCounts.S + pilotCounts.I;
    const maxPilots = aircraftCount * 2;
    
    return {
        overCapacity: totalPilots > maxPilots,
        currentCount: totalPilots,
        maxCount: maxPilots,
        breakdown: pilotCounts
    };
}

function markOverwrittenDays(pilotId, overwrites) {
    const pilot = pilots.find(p => p.id === pilotId);
    if (!pilot) return;
    
    // Add overwritten days to pilot data for visual highlighting
    if (!pilot.overwrittenDays) {
        pilot.overwrittenDays = [];
    }
    
    overwrites.forEach(overwrite => {
        for (let day = overwrite.overlapStart; day < overwrite.overlapEnd; day++) {
            if (!pilot.overwrittenDays.includes(day)) {
                pilot.overwrittenDays.push(day);
            }
        }
    });
}

// Sample data
const sampleData = [
    {
        id: "MMOT",
        name: "Mike Motsis",
        role: "Pilot",
        schedule: ["P", "P", "S", "S", "X", "H", "P", "P", "S", "P", "P", "S", "X", "X", "V", "V", "V", "P", "P", "S", "H", "P", "P", "S", "S", "X", "X", "P", "P", "S", "H"]
    },
    {
        id: "BOOH",
        name: "Dylan Booher", 
        role: "Pilot",
        schedule: ["S", "S", "P", "P", "X", "H", "S", "S", "P", "S", "S", "P", "X", "X", "T", "T", "T", "S", "S", "P", "H", "S", "S", "P", "P", "X", "X", "S", "S", "P", "H"]
    },
    {
        id: "JOHN",
        name: "John Smith",
        role: "Pilot", 
        schedule: ["H", "H", "X", "X", "P", "P", "S", "S", "P", "H", "H", "X", "P", "P", "S", "S", "P", "H", "H", "X", "X", "P", "P", "S", "S", "P", "H", "H", "X", "X", "P"]
    },
    {
        id: "SARA",
        name: "Sara Johnson",
        role: "Pilot",
        schedule: ["P", "S", "H", "X", "X", "P", "P", "S", "H", "P", "S", "X", "X", "V", "V", "V", "P", "P", "S", "H", "X", "X", "P", "S", "H", "P", "P", "S", "X", "X", "H"]
    },
    {
        id: "ALEX",
        name: "Alex Rodriguez",
        role: "Pilot",
        schedule: ["S", "H", "P", "P", "X", "X", "S", "H", "P", "S", "H", "P", "X", "X", "R", "R", "R", "S", "H", "P", "P", "X", "X", "S", "H", "P", "S", "H", "P", "X", "X"]
    }
];

// Utility functions
function snapToGrid(value) {
    return Math.round(value / pxPerDay) * pxPerDay;
}

function formatDate(d) {
    return `${d.toLocaleString('en-US', {month: 'short'})} ${d.getDate()}`;
}

function updateTooltip(bar) {
    const leftPx = parseInt(bar.style.left || 0, 10);
    const widthPx = parseInt(bar.style.width || 0, 10);
    const startIndex = Math.round(leftPx / pxPerDay);
    const endIndex = Math.round((leftPx + widthPx) / pxPerDay) - 1;
    
    // Calculate dates based on TODAY (not scheduleStartDate from Jan 1st)
    const today = new Date();
    const sd = new Date(today);
    sd.setDate(today.getDate() + startIndex);
    const ed = new Date(today);
    ed.setDate(today.getDate() + endIndex);
    
    const name = bar.dataset.pilot || 'Unknown';
    const role = bar.dataset.role || 'Unknown';
    const roleNames = {
        'P': 'PIC', 'S': 'SIC', 'H': 'CS', 'X': 'Off',
        'V': 'Vacation', 'T': 'Travel', 'R': 'Recurrent', 'I': 'Incentive'
    };
    
    bar.title = `${name} - ${roleNames[role] || role}: ${formatDate(sd)} – ${formatDate(ed)}`;
}

function createResizeHandles() {
    const leftHandle = document.createElement('div');
    leftHandle.className = 'resize-handle left';
    
    const rightHandle = document.createElement('div');
    rightHandle.className = 'resize-handle right';
    
    return { leftHandle, rightHandle };
}

function convertScheduleToBlocks(schedule) {
    console.log('🔧 Converting schedule:', schedule?.length, 'days, visible:', visibleDays);
    const blocks = [];
    let currentBlock = null;
    
    // Default to 365 days if visibleDays not set yet
    const maxDays = Math.min(schedule.length, visibleDays || 365);
    console.log('Processing', maxDays, 'days');
    
    for (let day = 0; day < maxDays; day++) {
        const status = schedule[day] || '';
        
        if (status && status !== '' && status !== ' ') {
            if (!currentBlock || currentBlock.role !== status) {
                if (currentBlock) {
                    blocks.push(currentBlock);
                }
                currentBlock = {
                    start: day,
                    length: 1,
                    role: status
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
    
    console.log('✅ Converted to', blocks.length, 'blocks:', blocks.slice(0, 3));
    return blocks;
}

function addBarEventListeners(bar) {
    // Helper function to get coordinates from mouse or touch event
    function getEventCoordinates(e) {
        if (e.touches && e.touches.length > 0) {
            return { x: e.touches[0].clientX, y: e.touches[0].clientY };
        } else if (e.changedTouches && e.changedTouches.length > 0) {
            return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
        }
        return { x: e.clientX, y: e.clientY };
    }

    // Main bar drag - Mouse events
    bar.addEventListener('mousedown', function(e) {
        if (e.target.classList.contains('resize-handle')) return;
        
        isDragging = true;
        activeBar = this;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        dragStartLeft = parseInt(this.style.left || 0, 10);
        this.classList.add('dragging');
        
        // Store original position for potential revert
        this.dataset.originalLeft = this.style.left;
        
        e.preventDefault();
    });

    // Context menu - Mouse
    bar.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        activeBar = this;
        contextMenuTarget = this; // Store reference that persists across events
        console.log('=== CONTEXT MENU OPENED ===');
        console.log('Bar pilot:', this.dataset.pilot);
        console.log('Bar block index:', this.dataset.blockIndex);
        console.log('Bar element:', this);
        console.log('Set contextMenuTarget to:', contextMenuTarget);
        
        const menu = document.getElementById('contextMenu');
        const pasteBlockOption = document.getElementById('pasteBlockOption');
        
        // Show/hide paste block option based on whether we have copied block
        console.log('Current copiedBlock:', copiedBlock);
        if (copiedBlock) {
            pasteBlockOption.style.display = 'block';
            console.log('Showing paste option');
        } else {
            pasteBlockOption.style.display = 'none';
            console.log('Hiding paste option');
        }
        
        // Position the menu and ensure it stays within viewport
        let menuX = e.pageX;
        let menuY = e.pageY;
        
        // Show menu temporarily to get its dimensions
        menu.style.display = 'block';
        menu.style.visibility = 'hidden';
        const menuRect = menu.getBoundingClientRect();
        
        // Adjust horizontal position if menu goes off-screen
        if (menuX + menuRect.width > window.innerWidth) {
            menuX = window.innerWidth - menuRect.width - 10;
        }
        
        // Adjust vertical position if menu goes off-screen
        if (menuY + menuRect.height > window.innerHeight) {
            menuY = window.innerHeight - menuRect.height - 10;
        }
        
        // Ensure menu doesn't go above viewport
        if (menuY < 0) {
            menuY = 10;
        }
        
        menu.style.left = `${menuX}px`;
        menu.style.top = `${menuY}px`;
        menu.style.visibility = 'visible';
        
        console.log('Menu positioned at:', menuX, menuY);
    });

    // Touch events with long press support
    let touchTimer;
    bar.addEventListener('touchstart', function(e) {
        if (e.target.classList.contains('resize-handle')) return;
        
        const coords = getEventCoordinates(e);
        
        // Set up dragging
        isDragging = true;
        activeBar = this;
        dragStartX = coords.x;
        dragStartY = coords.y;
        dragStartLeft = parseInt(this.style.left || 0, 10);
        this.classList.add('dragging');
        
        // Store original position for potential revert
        this.dataset.originalLeft = this.style.left;
        
        // Set up long press for context menu
        touchTimer = setTimeout(() => {
            if (!isDragging) {
                activeBar = this;
                const menu = document.getElementById('contextMenu');
                
                // Position the menu and ensure it stays within viewport
                let menuX = coords.x;
                let menuY = coords.y;
                
                // Show/hide paste block option based on whether we have copied block
                const pasteBlockOption = document.getElementById('pasteBlockOption');
                console.log('Touch context menu - checking copiedBlock:', copiedBlock);
                if (copiedBlock) {
                    pasteBlockOption.style.display = 'block';
                    console.log('Touch - showing paste option');
                } else {
                    pasteBlockOption.style.display = 'none';
                    console.log('Touch - hiding paste option');
                }
                
                // Show menu temporarily to get its dimensions
                menu.style.display = 'block';
                menu.style.visibility = 'hidden';
                const menuRect = menu.getBoundingClientRect();
                
                // Adjust horizontal position if menu goes off-screen
                if (menuX + menuRect.width > window.innerWidth) {
                    menuX = window.innerWidth - menuRect.width - 10;
                }
                
                // Adjust vertical position if menu goes off-screen
                if (menuY + menuRect.height > window.innerHeight) {
                    menuY = window.innerHeight - menuRect.height - 10;
                }
                
                // Ensure menu doesn't go above viewport
                if (menuY < 0) {
                    menuY = 10;
                }
                
                menu.style.left = `${menuX}px`;
                menu.style.top = `${menuY}px`;
                menu.style.visibility = 'visible';
            }
        }, 500); // 500ms long press
        
        e.preventDefault();
    });

    bar.addEventListener('touchend', function(e) {
        clearTimeout(touchTimer);
    });

    bar.addEventListener('touchmove', function(e) {
        clearTimeout(touchTimer);
    });

    // Resize handles - Mouse events
    const handles = bar.querySelectorAll('.resize-handle');
    handles.forEach(handle => {
        handle.addEventListener('mousedown', function(e) {
            isResizing = true;
            activeBar = bar;
            dragStartX = e.clientX;
            dragStartLeft = parseInt(bar.style.left || 0, 10);
            dragStartWidth = parseInt(bar.style.width || 0, 10);
            resizeMode = this.classList.contains('left') ? 'left' : 'right';
            e.preventDefault();
            e.stopPropagation();
        });

        // Resize handles - Touch events
        handle.addEventListener('touchstart', function(e) {
            const coords = getEventCoordinates(e);
            isResizing = true;
            activeBar = bar;
            dragStartX = coords.x;
            dragStartLeft = parseInt(bar.style.left || 0, 10);
            dragStartWidth = parseInt(bar.style.width || 0, 10);
            resizeMode = this.classList.contains('left') ? 'left' : 'right';
            e.preventDefault();
            e.stopPropagation();
        });
    });
}

function renderSchedule() {
    const tbody = document.getElementById('scheduleTableBody');
    tbody.innerHTML = '';
    
    // Clear all existing weekend classes from all table cells to prevent persistence
    const allCells = document.querySelectorAll('#scheduleTable th, #scheduleTable td');
    allCells.forEach(cell => {
        cell.classList.remove('weekend');
    });
    
    pilots.forEach(pilot => {
        const tr = document.createElement('tr');
        
        // Pilot name cell - use same width as other columns for perfect fit
        const tdName = document.createElement('td');
        tdName.textContent = pilot.name;
        tdName.style.width = `${pxPerDay}px`;
        tdName.style.minWidth = `${pxPerDay}px`;
        tdName.style.maxWidth = `${pxPerDay}px`;
        tdName.style.cursor = 'pointer';
        tdName.style.position = 'relative'; // Allow for drop zone highlighting
        
        // Add right-click context menu for pilot name
        tdName.addEventListener('contextmenu', function(e) {
            e.preventDefault();
            showRowContextMenu(e, pilot);
        });
        
        tr.appendChild(tdName);
        
        // Schedule cells with month grouping
        for (let day = 0; day < visibleDays; day++) {
            const tdRow = document.createElement('td');
            tdRow.style.width = `${pxPerDay}px`;
            tdRow.style.minWidth = `${pxPerDay}px`;
            tdRow.style.maxWidth = `${pxPerDay}px`;
            tdRow.style.position = 'relative'; // Allow for absolute positioning of bars
            
            // Add data attributes for creating new blocks
            tdRow.dataset.pilot = pilot.name;
            tdRow.dataset.day = day;
            
            // Add weekend styling - calculate from TODAY, not scheduleStartDate
            const today = new Date();
            const date = new Date(today.getTime() + (day * 24 * 60 * 60 * 1000));
            const dayOfWeek = date.getDay();
            if (dayOfWeek === 0 || dayOfWeek === 6) {
                tdRow.classList.add('weekend');
                // Add explicit column identifier for debugging alignment
                tdRow.dataset.dayOfWeek = dayOfWeek;
                tdRow.dataset.dayIndex = day;
            }
            
            // Add month separator class for first day of new month (except first day)
            if (day > 0 && date.getDate() === 1) {
                tdRow.classList.add('month-separator');
            }
            
            // Check for column overlaps and highlight if over capacity
            const columnCheck = checkSameColumnOverlap(day);
            if (columnCheck.overCapacity) {
                tdRow.classList.add('column-overlap');
                tdRow.title = `Over capacity: ${columnCheck.currentCount}/${columnCheck.maxCount} pilots assigned`;
            }
            
            // Add right-click context menu for empty cells
            tdRow.addEventListener('contextmenu', function(e) {
                e.preventDefault();
                
                // Only show context menu if clicking on empty space (not on a bar)
                if (e.target === this && !e.target.closest('.bar')) {
                    contextMenuTarget = this;
                    console.log('=== EMPTY CELL CONTEXT MENU OPENED ===');
                    console.log('Cell pilot:', this.dataset.pilot);
                    console.log('Cell day:', this.dataset.day);
                    
                    showEmptyCellContextMenu(e, this);
                }
            });
            
            tr.appendChild(tdRow);
        }
        
        // Add bars for each block
        pilot.blocks.forEach((block, blockIndex) => {
            const bar = document.createElement('div');
            bar.className = 'bar';
            bar.dataset.pilot = pilot.name;
            bar.dataset.role = block.role;
            bar.dataset.blockIndex = blockIndex; // Add unique identifier for this block
            bar.style.left = `${block.start * pxPerDay}px`;
            bar.style.width = `${block.length * pxPerDay}px`;
            
            console.log('Creating bar for pilot:', pilot.name, 'blockIndex:', blockIndex, 'role:', block.role);
            
            // Add zoom-based thickness class
            if (zoomLevel <= 40) {
                bar.classList.add('zoom-tiny');
            } else if (zoomLevel <= 60) {
                bar.classList.add('zoom-small');
            } else if (zoomLevel <= 80) {
                bar.classList.add('zoom-medium');
            } else if (zoomLevel <= 120) {
                bar.classList.add('zoom-large');
            } else {
                bar.classList.add('zoom-huge');
            }
            
            // Show role letter if bar is wide enough
            if (block.length * pxPerDay >= 60) {
                bar.textContent = block.role;
            }
            
            // Add resize handles
            const { leftHandle, rightHandle } = createResizeHandles();
            bar.appendChild(leftHandle);
            bar.appendChild(rightHandle);
            
            // Add event listeners
            addBarEventListeners(bar);
            
            // Add to the first schedule cell (day 0)
            const tdRow = tr.children[1];
            tdRow.appendChild(bar);
            
            // Make the bar draggable across pilot rows
            bar.style.position = 'absolute';
            bar.style.zIndex = '10';
            
            // Store original position for potential revert
            bar.dataset.originalLeft = bar.style.left;
        });
        
        tbody.appendChild(tr);
    });
    
    // Add column counter row at the bottom
    const counterRow = document.createElement('tr');
    counterRow.className = 'counter-row';
    counterRow.style.backgroundColor = 'transparent';
    counterRow.style.borderTop = '1px solid rgba(255, 255, 255, 0.3)';
    counterRow.style.fontWeight = 'normal';
    counterRow.style.fontSize = '0.8em';
    
    // Counter label cell
    const counterLabelCell = document.createElement('td');
    counterLabelCell.textContent = 'Crewing Status';
    counterLabelCell.style.width = `${pxPerDay}px`;
    counterLabelCell.style.minWidth = `${pxPerDay}px`;
    counterLabelCell.style.maxWidth = `${pxPerDay}px`;
    counterLabelCell.style.textAlign = 'center';
    counterLabelCell.style.padding = '8px';
    counterLabelCell.style.color = 'rgba(255, 255, 255, 0.7)';
    counterRow.appendChild(counterLabelCell);
    
    // Counter cells for each day
    for (let day = 0; day < visibleDays; day++) {
        const counterCell = document.createElement('td');
        counterCell.style.width = `${pxPerDay}px`;
        counterCell.style.textAlign = 'center';
        counterCell.style.padding = '4px';
        counterCell.style.fontSize = '0.75em';
        counterCell.style.color = '#2c3e50';
        
        // Count pilots for this day
        const columnCheck = checkSameColumnOverlap(day);
        const pilotCount = columnCheck.breakdown.P + columnCheck.breakdown.S;
        const cabinCount = columnCheck.breakdown.H;
        
        counterCell.textContent = `${pilotCount}/${cabinCount}`;
        
        // Subtle styling - transparent background with white text by default
        counterCell.style.backgroundColor = 'transparent';
        counterCell.style.color = 'white';
        counterCell.style.fontWeight = 'normal';
        
        // Red background with pink text when under capacity (less than 2 pilots for aircraft count)
        if (pilotCount < aircraftCount * 2 && pilotCount > 0) {
            counterCell.style.backgroundColor = '#dc3545';
            counterCell.style.color = '#ffc0cb';
            counterCell.style.fontWeight = 'bold';
        }
        
        counterRow.appendChild(counterCell);
    }
    
    tbody.appendChild(counterRow);
    
    // Update tooltips
    document.querySelectorAll('.bar').forEach(updateTooltip);
    
    // Update dashboard stats and tables
    updatePerformanceTable();
    updatePTOTable();
    
    // Re-setup context menu listeners after bars are created
    console.log('Setting up context menu listeners after render');
    setupContextMenuListeners();
    setupRowContextMenuListeners();
    setupEmptyCellContextMenuListeners();
}

// Global event handlers
document.addEventListener('DOMContentLoaded', function() {
    // Helper function to get coordinates from mouse or touch event
    function getEventCoordinates(e) {
        if (e.touches && e.touches.length > 0) {
            return { x: e.touches[0].clientX, y: e.touches[0].clientY };
        } else if (e.changedTouches && e.changedTouches.length > 0) {
            return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
        }
        return { x: e.clientX, y: e.clientY };
    }

    // Common move handler for both mouse and touch
    function handleMove(e) {
        const coords = getEventCoordinates(e);
        
        if (isDragging && activeBar) {
            const deltaX = coords.x - dragStartX;
            const deltaY = coords.y - dragStartY;
            
            let newLeft = dragStartLeft + deltaX;
            newLeft = snapToGrid(newLeft);
            
            // Constrain to boundaries
            const maxLeft = (visibleDays - 1) * pxPerDay;
            newLeft = Math.max(0, Math.min(newLeft, maxLeft));
            
            activeBar.style.left = `${newLeft}px`;
            
            // Handle cross-row dragging with real-time visual feedback
            if (Math.abs(deltaY) > 10) { // Only move if significant vertical movement
                const currentY = coords.y;
                
                // Find which pilot row we're over
                const allRows = document.querySelectorAll('#scheduleTableBody tr');
                let targetRow = null;
                let targetPilotName = null;
                
                // Clear previous row highlighting
                allRows.forEach(row => row.classList.remove('drag-over'));
                
                allRows.forEach(row => {
                    const rowRect = row.getBoundingClientRect();
                    if (currentY >= rowRect.top && currentY <= rowRect.bottom) {
                        targetRow = row;
                        targetPilotName = row.querySelector('td:first-child').textContent;
                        row.classList.add('drag-over');
                    }
                });
                
                // Move the bar to the target row if different from current
                const currentPilotName = activeBar.dataset.pilot;
                if (targetRow && targetPilotName !== currentPilotName) {
                    // Find the first schedule cell in the target row
                    const targetCell = targetRow.children[1]; // Skip pilot name cell
                    
                    // Move the bar to the target row visually
                    if (targetCell && activeBar.parentNode !== targetCell) {
                        targetCell.appendChild(activeBar);
                        console.log('Live visual move: bar moved to', targetPilotName, 'row');
                    }
                }
            }
            
            updateTooltip(activeBar);
        } else if (isResizing && activeBar) {
            const deltaX = coords.x - dragStartX;
            const currentLeft = parseInt(activeBar.style.left || 0, 10);
            
            if (resizeMode === 'right') {
                let newWidth = dragStartWidth + deltaX;
                newWidth = snapToGrid(newWidth);
                newWidth = Math.max(ScheduleModel.pxPerDay, newWidth);
                
                // Constrain to table boundary
                const maxWidth = (ScheduleModel.visibleDays * ScheduleModel.pxPerDay) - currentLeft;
                newWidth = Math.min(newWidth, maxWidth);
                
                activeBar.style.width = `${newWidth}px`;
            } else if (resizeMode === 'left') {
                let newLeft = dragStartLeft + deltaX;
                newLeft = snapToGrid(newLeft);
                newLeft = Math.max(0, newLeft);
                
                let newWidth = dragStartWidth + (dragStartLeft - newLeft);
                newWidth = Math.max(ScheduleModel.pxPerDay, newWidth);
                
                activeBar.style.left = `${newLeft}px`;
                activeBar.style.width = `${newWidth}px`;
            }
            updateTooltip(activeBar);
        }
    }

    // Common end handler for both mouse and touch
    function handleEnd(e) {
        if (isDragging && activeBar) {
            activeBar.classList.remove('dragging');
            
            // Get the current mouse/touch position for drop detection
            let dropX, dropY;
            if (e && e.type) {
                if (e.type === 'touchend' && e.changedTouches && e.changedTouches.length > 0) {
                    dropX = e.changedTouches[0].clientX;
                    dropY = e.changedTouches[0].clientY;
                } else {
                    dropX = e.clientX;
                    dropY = e.clientY;
                }
            } else {
                // Fallback to bar's current position
                const barRect = activeBar.getBoundingClientRect();
                dropX = barRect.left + barRect.width / 2;
                dropY = barRect.top + barRect.height / 2;
            }
            
            console.log('=== DROP DETECTION ===');
            console.log('Drop coordinates:', dropX, dropY);
            
            // Find which pilot row we're over using the drop coordinates
            const allRows = document.querySelectorAll('#scheduleTableBody tr');
            let targetPilotRow = null;
            let targetPilotName = null;
            
            allRows.forEach(row => {
                const rowRect = row.getBoundingClientRect();
                console.log('Row', row.querySelector('td:first-child').textContent, 'bounds:', rowRect);
                
                if (dropY >= rowRect.top && dropY <= rowRect.bottom) {
                    targetPilotRow = row;
                    targetPilotName = row.querySelector('td:first-child').textContent;
                    console.log('Found target row:', targetPilotName);
                }
            });
            
            const currentPilotName = activeBar.dataset.pilot;
            console.log('Current pilot:', currentPilotName, 'Target pilot:', targetPilotName);
            
            // If we're dropping on a different pilot's row, show confirmation
            if (targetPilotName && targetPilotName !== currentPilotName) {
                console.log('=== CROSS-PILOT DRAG DETECTED ===');
                console.log('Moving block from', currentPilotName, 'to', targetPilotName);
                
                showCrossPilotConfirmation(currentPilotName, targetPilotName, activeBar);
            } else {
                // Same pilot, just update position within the row
                updateBlockPosition(activeBar);
            }
            
            // Clear any row highlighting
            document.querySelectorAll('#scheduleTableBody tr').forEach(row => {
                row.classList.remove('drag-over');
            });
        } else if (isResizing && activeBar) {
            // If we were resizing, update the block length in the data
            console.log('=== RESIZE END DETECTED ===');
            updateBlockLength(activeBar);
        }
        isDragging = false;
        isResizing = false;
        activeBar = null;
        resizeMode = '';
    }
    
    // Mouse move handler
    document.addEventListener('mousemove', handleMove);
    
    // Touch move handler
    document.addEventListener('touchmove', function(e) {
        if (isDragging || isResizing) {
            e.preventDefault(); // Prevent scrolling while dragging
            handleMove(e);
        }
    });
    
    // Mouse up handler
    document.addEventListener('mouseup', handleEnd);
    
    // Touch end handler
    document.addEventListener('touchend', handleEnd);
    
    // Hide context menu on click/touch
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.context-menu')) {
            document.getElementById('contextMenu').style.display = 'none';
            document.getElementById('rowContextMenu').style.display = 'none';
            document.getElementById('emptyCellContextMenu').style.display = 'none';
        }
    });
    
    document.addEventListener('touchstart', function(e) {
        if (!e.target.closest('.context-menu')) {
            document.getElementById('contextMenu').style.display = 'none';
            document.getElementById('rowContextMenu').style.display = 'none';
            document.getElementById('emptyCellContextMenu').style.display = 'none';
        }
    });

    // Scroll wheel zoom functionality
    document.addEventListener('wheel', function(e) {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            
            if (e.deltaY < 0) {
                zoomIn();
            } else if (e.deltaY > 0) {
                zoomOut();
            }
        }
    }, { passive: false });

    // Context menu item listeners will be set up after DOM is ready
    setupContextMenuListeners();
    setupRowContextMenuListeners();
    setupEmptyCellContextMenuListeners();
    
    // Initialize view window and zoom
    updateZoomDisplay();
    setViewingWindow('1month');
    
    // Load sample data on page load
    loadScheduleData();
});

// Public functions
function loadScheduleData() {
    console.log('Loading schedule data...');
    
    // Try to load from API first, fall back to sample data
    fetch('/api/schedule')
        .then(response => response.json())
        .then(data => {
            console.log('🔍 API Response received:', data);
            if (data && data.length > 0) {
                // Convert API data to blocks format
                pilots = data.map(pilot => {
                    console.log(`Processing pilot ${pilot.id}:`, pilot.schedule?.slice(0, 10), '...');
                    const blocks = convertScheduleToBlocks(pilot.schedule || []);
                    console.log(`Generated ${blocks.length} blocks for ${pilot.id}:`, blocks);
                    return {
                        id: pilot.id || pilot.name,
                        name: pilot.name,
                        role: pilot.role,
                        blocks: blocks
                    };
                });
                console.log('✅ All pilots processed:', pilots);
            } else {
                // Create sample data in blocks format (using length for consistency)
                pilots = [
                    {
                        id: 'MMOT',
                        name: 'Captain Martin',
                        role: 'Pilot',
                        blocks: [
                            { start: 2, length: 5, role: 'P' },
                            { start: 10, length: 3, role: 'S' },
                            { start: 20, length: 6, role: 'H' }
                        ]
                    },
                    {
                        id: 'SARAH',
                        name: 'Sarah Chen',
                        role: 'Pilot', 
                        blocks: [
                            { start: 1, length: 4, role: 'S' },
                            { start: 8, length: 8, role: 'P' },
                            { start: 28, length: 3, role: 'V' }
                        ]
                    },
                    {
                        id: 'JAMES',
                        name: 'James Wilson',
                        role: 'Cabin Server',
                        blocks: [
                            { start: 3, length: 5, role: 'H' },
                            { start: 12, length: 7, role: 'H' },
                            { start: 25, length: 3, role: 'X' }
                        ]
                    },
                    {
                        id: 'EMMA',
                        name: 'Emma Taylor',
                        role: 'Pilot',
                        blocks: [
                            { start: 5, length: 5, role: 'P' },
                            { start: 15, length: 8, role: 'S' },
                            { start: 29, length: 3, role: 'R' }
                        ]
                    }
                ];
            }
            
            console.log('Pilots loaded:', pilots);
            renderSchedule();
        })
        .catch(error => {
            console.log('Using sample data due to error:', error);
            
            // Create sample data in blocks format (using length for consistency)
            pilots = [
                {
                    id: 'MMOT',
                    name: 'Captain Martin',
                    role: 'Pilot',
                    blocks: [
                        { start: 2, length: 5, role: 'P' },
                        { start: 10, length: 3, role: 'S' },
                        { start: 20, length: 6, role: 'H' }
                    ]
                },
                {
                    id: 'SARAH',
                    name: 'Sarah Chen', 
                    role: 'Pilot',
                    blocks: [
                        { start: 1, length: 4, role: 'S' },
                        { start: 8, length: 8, role: 'P' },
                        { start: 28, length: 3, role: 'V' }
                    ]
                },
                {
                    id: 'JAMES',
                    name: 'James Wilson',
                    role: 'Cabin Server',
                    blocks: [
                        { start: 3, length: 5, role: 'H' },
                        { start: 12, length: 7, role: 'H' },
                        { start: 25, length: 3, role: 'X' }
                    ]
                },
                {
                    id: 'EMMA',
                    name: 'Emma Taylor',
                    role: 'Pilot',
                    blocks: [
                        { start: 5, length: 5, role: 'P' },
                        { start: 15, length: 8, role: 'S' },
                        { start: 29, length: 3, role: 'R' }
                    ]
                }
            ];
            
            console.log('Sample pilots loaded:', pilots);
            renderSchedule();
        });
}

function setupContextMenuListeners() {
    console.log('=== Setting up context menu listeners ===');
    const menuItems = document.querySelectorAll('#contextMenu .menu-item');
    console.log('Found menu items:', menuItems.length);
    
    // Remove existing listeners first
    menuItems.forEach(item => {
        const newItem = item.cloneNode(true);
        item.parentNode.replaceChild(newItem, item);
    });
    
    // Add fresh listeners to the new items
    const newMenuItems = document.querySelectorAll('#contextMenu .menu-item');
    newMenuItems.forEach(item => {
        console.log('Adding listener to menu item:', item.textContent, 'role:', item.dataset.role, 'action:', item.dataset.action);
        
        item.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const role = this.dataset.role;
            const action = this.dataset.action;
            
            console.log('=== MENU ITEM CLICKED ===');
            console.log('Menu item clicked - role:', role, 'action:', action);
            console.log('Element:', this);
            console.log('Text content:', this.textContent);
            console.log('All datasets:', this.dataset);
            
            // Add explicit logging for copy/paste actions
            if (action === 'copy-block') {
                console.log('COPY ACTION DETECTED - calling handleBlockAction');
            } else if (action === 'paste-block') {
                console.log('PASTE ACTION DETECTED - calling handleBlockAction');
            }
            
            if (role) {
                console.log('Calling setRole with:', role);
                setRole(role);
            } else if (action) {
                console.log('Calling handleBlockAction with:', action);
                handleBlockAction(action);
            } else {
                console.log('No role or action found on element');
                console.log('Available datasets:', Object.keys(this.dataset));
            }
        });
    });
    
    console.log('Context menu listeners setup complete on', newMenuItems.length, 'items');
}

function setupEmptyCellContextMenuListeners() {
    console.log('=== Setting up empty cell context menu listeners ===');
    const menuItems = document.querySelectorAll('#emptyCellContextMenu .menu-item');
    console.log('Found empty cell menu items:', menuItems.length);
    
    // Remove existing listeners first
    menuItems.forEach(item => {
        const newItem = item.cloneNode(true);
        item.parentNode.replaceChild(newItem, item);
    });
    
    // Add fresh listeners to the new items
    const newMenuItems = document.querySelectorAll('#emptyCellContextMenu .menu-item');
    newMenuItems.forEach(item => {
        console.log('Adding listener to empty cell menu item:', item.textContent, 'role:', item.dataset.role, 'action:', item.dataset.action);
        
        item.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const role = this.dataset.role;
            const action = this.dataset.action;
            
            console.log('=== EMPTY CELL MENU ITEM CLICKED ===');
            console.log('Menu item clicked - role:', role, 'action:', action);
            console.log('Element:', this);
            
            if (action) {
                console.log('Calling handleEmptyCellAction with:', action, role);
                handleEmptyCellAction(action, role);
            } else {
                console.log('No action found on element');
            }
        });
    });
    
    console.log('Empty cell context menu listeners setup complete on', newMenuItems.length, 'items');
}

function setRole(role) {
    const currentActiveBar = contextMenuTarget || activeBar;
    
    console.log('=== SETTING ROLE ===');
    console.log('Role:', role);
    console.log('activeBar:', activeBar);
    console.log('contextMenuTarget:', contextMenuTarget);
    console.log('currentActiveBar:', currentActiveBar);
    
    if (!currentActiveBar) {
        console.log('No activeBar or contextMenuTarget for role change');
        return;
    }
    
    const pilotName = currentActiveBar.dataset.pilot;
    const blockIndex = parseInt(currentActiveBar.dataset.blockIndex);
    
    console.log('Pilot:', pilotName, 'Block Index:', blockIndex);
    
    // Find the pilot and update the specific block
    const pilot = pilots.find(p => p.name === pilotName);
    console.log('Found pilot:', pilot);
    console.log('Looking for blockIndex:', blockIndex, 'in blocks:', pilot?.blocks);
    
    if (pilot && pilot.blocks && pilot.blocks[blockIndex]) {
        console.log('Found pilot and block, updating from', pilot.blocks[blockIndex].role, 'to', role);
        pilot.blocks[blockIndex].role = role;
        
        // Update the bar visually immediately
        currentActiveBar.dataset.role = role;
        if (parseInt(currentActiveBar.style.width) >= 60) {
            currentActiveBar.textContent = role;
        }
        updateTooltip(currentActiveBar);
        
        console.log('SUCCESS: Updated role for', pilotName, 'block', blockIndex, 'to', role);
        
        // Force a re-render to ensure everything updates
        setTimeout(() => {
            console.log('Re-rendering schedule...');
            renderSchedule();
        }, 100);
    } else {
        console.log('ERROR: Could not find pilot or block');
        console.log('Pilot exists:', !!pilot);
        console.log('Pilot blocks exist:', !!(pilot && pilot.blocks));
        console.log('Block index valid:', !!(pilot && pilot.blocks && pilot.blocks[blockIndex]));
    }
    
    document.getElementById('contextMenu').style.display = 'none';
    contextMenuTarget = null;
    activeBar = null;
}

// Store the context menu target globally so it persists across event handlers
let contextMenuTarget = null;

function handleBlockAction(action) {
    console.log('=== handleBlockAction START ===');
    console.log('Action:', action);
    console.log('activeBar:', activeBar);
    console.log('contextMenuTarget:', contextMenuTarget);
    
    // Use contextMenuTarget instead of activeBar for more reliable reference
    const currentActiveBar = contextMenuTarget || activeBar;
    
    // Hide menu immediately
    document.getElementById('contextMenu').style.display = 'none';
    
    if (!currentActiveBar) {
        console.log('No activeBar or contextMenuTarget, returning');
        return;
    }
    
    const pilotName = currentActiveBar.dataset.pilot;
    const blockIndex = parseInt(currentActiveBar.dataset.blockIndex);
    const pilot = pilots.find(p => p.name === pilotName);
    
    console.log('Pilot name:', pilotName);
    console.log('Block index:', blockIndex);
    console.log('Found pilot:', pilot?.name);
    console.log('Pilot blocks count:', pilot?.blocks?.length);
    
    if (!pilot) {
        console.log('ERROR: Pilot not found');
        contextMenuTarget = null;
        activeBar = null;
        return;
    }
    
    if (!pilot.blocks || pilot.blocks.length <= blockIndex || blockIndex < 0) {
        console.log('ERROR: Block not found at index', blockIndex);
        console.log('Available blocks:', pilot.blocks?.length || 0);
        contextMenuTarget = null;
        activeBar = null;
        return;
    }
    
    const block = pilot.blocks[blockIndex];
    console.log('Working with block:', JSON.stringify(block));
    
    switch (action) {
        case 'copy-block':
            copiedBlock = JSON.parse(JSON.stringify(block)); // Deep copy
            console.log('SUCCESS: Copied block from', pilotName);
            console.log('Copied block data:', JSON.stringify(copiedBlock));
            console.log('Original block length:', block.length);
            console.log('Copied block length:', copiedBlock.length);
            
            // Store additional info about the source for debugging
            copiedBlock.sourcePilot = pilotName;
            copiedBlock.sourceBlockIndex = blockIndex;
            console.log('Stored source info:', copiedBlock.sourcePilot, copiedBlock.sourceBlockIndex);
            
            // Show paste option in all context menus
            const pasteOption = document.getElementById('pasteBlockOption');
            if (pasteOption) {
                pasteOption.style.display = 'block';
                console.log('Made paste option visible');
            }
            break;
            
        case 'paste-block':
            if (copiedBlock) {
                const oldBlock = JSON.stringify(pilot.blocks[blockIndex]);
                // Only copy the role, preserve the current position AND length
                const currentStart = pilot.blocks[blockIndex].start;
                const currentLength = pilot.blocks[blockIndex].length;
                console.log('BEFORE PASTE - Target block length:', currentLength);
                console.log('BEFORE PASTE - Copied block length:', copiedBlock.length);
                console.log('BEFORE PASTE - Target block start:', currentStart);
                console.log('BEFORE PASTE - Copied block start:', copiedBlock.start);
                console.log('BEFORE PASTE - All pilot blocks:', JSON.stringify(pilot.blocks));
                
                // Create a completely new block object to avoid any reference issues
                const newBlockData = {
                    start: currentStart,
                    length: currentLength,
                    role: copiedBlock.role
                };
                
                // Store the original block lengths for all pilots to compare later
                const originalBlockLengths = {};
                pilots.forEach(p => {
                    originalBlockLengths[p.name] = p.blocks.map(b => ({start: b.start, length: b.length, role: b.role}));
                });
                
                // Replace the block
                pilot.blocks[blockIndex] = newBlockData;
                
                console.log('SUCCESS: Pasted block to', pilotName, 'at index', blockIndex);
                console.log('Old block:', oldBlock);
                console.log('New block:', JSON.stringify(pilot.blocks[blockIndex]));
                console.log('AFTER PASTE - New block length:', pilot.blocks[blockIndex].length);
                console.log('AFTER PASTE - All pilot blocks:', JSON.stringify(pilot.blocks));
                
                // Let's also check if the copied block was affected
                console.log('AFTER PASTE - Copied block still has length:', copiedBlock.length);
                
                // Check if the source block was modified
                if (copiedBlock.sourcePilot && copiedBlock.sourceBlockIndex !== undefined) {
                    const sourcePilot = pilots.find(p => p.name === copiedBlock.sourcePilot);
                    if (sourcePilot && sourcePilot.blocks[copiedBlock.sourceBlockIndex]) {
                        console.log('AFTER PASTE - Source block length:', sourcePilot.blocks[copiedBlock.sourceBlockIndex].length);
                        console.log('AFTER PASTE - Source block data:', JSON.stringify(sourcePilot.blocks[copiedBlock.sourceBlockIndex]));
                    }
                }
                
                // Also check if blocks are being modified by some other function
                console.log('DEBUGGING: Calling renderSchedule()...');
                renderSchedule();
                console.log('DEBUGGING: After renderSchedule() - All pilot blocks:', JSON.stringify(pilot.blocks));
                
                // Check source block after render
                if (copiedBlock.sourcePilot && copiedBlock.sourceBlockIndex !== undefined) {
                    const sourcePilot = pilots.find(p => p.name === copiedBlock.sourcePilot);
                    if (sourcePilot && sourcePilot.blocks[copiedBlock.sourceBlockIndex]) {
                        console.log('AFTER RENDER - Source block length:', sourcePilot.blocks[copiedBlock.sourceBlockIndex].length);
                        console.log('AFTER RENDER - Source block data:', JSON.stringify(sourcePilot.blocks[copiedBlock.sourceBlockIndex]));
                    }
                }
                
                // Check if ANY blocks changed unexpectedly
                console.log('DEBUGGING: Checking for unexpected block changes...');
                pilots.forEach(p => {
                    const originalBlocks = originalBlockLengths[p.name] || [];
                    const currentBlocks = p.blocks;
                    console.log(`Pilot ${p.name} - Original: ${originalBlocks.map(b => `${b.role}:${b.length}d`).join(', ')}`);
                    console.log(`Pilot ${p.name} - Current: ${currentBlocks.map(b => `${b.role}:${b.length}d`).join(', ')}`);
                    
                    // Check if blocks were unexpectedly modified
                    if (originalBlocks.length === currentBlocks.length) {
                        for (let i = 0; i < originalBlocks.length; i++) {
                            if (p.name === pilotName && i === blockIndex) {
                                // Skip the target block since we intentionally changed it
                                continue;
                            }
                            if (originalBlocks[i].length !== currentBlocks[i].length) {
                                console.error(`UNEXPECTED CHANGE: ${p.name} block ${i} changed from ${originalBlocks[i].length} to ${currentBlocks[i].length} days`);
                            }
                        }
                    }
                });
            } else {
                console.log('ERROR: No copied block to paste');
            }
            break;
            
        case 'delete-block':
            const deletedBlock = JSON.stringify(pilot.blocks[blockIndex]);
            pilot.blocks.splice(blockIndex, 1);
            console.log('SUCCESS: Deleted block from', pilotName);
            console.log('Deleted block:', deletedBlock);
            console.log('Remaining blocks:', pilot.blocks.length);
            renderSchedule();
            break;
            
        default:
            console.log('ERROR: Unknown action:', action);
    }
    
    contextMenuTarget = null;
    activeBar = null;
    console.log('=== handleBlockAction END ===');
}

function showEmptyCellContextMenu(e, cell) {
    const menu = document.getElementById('emptyCellContextMenu');
    const pasteNewBlockOption = document.getElementById('pasteNewBlockOption');
    
    // Show/hide paste option based on whether we have copied block
    if (copiedBlock) {
        pasteNewBlockOption.style.display = 'block';
        console.log('Showing paste new block option');
    } else {
        pasteNewBlockOption.style.display = 'none';
        console.log('Hiding paste new block option');
    }
    
    // Position the menu and ensure it stays within viewport
    let menuX = e.pageX;
    let menuY = e.pageY;
    
    // Show menu temporarily to get its dimensions
    menu.style.display = 'block';
    menu.style.visibility = 'hidden';
    const menuRect = menu.getBoundingClientRect();
    
    // Adjust horizontal position if menu goes off-screen
    if (menuX + menuRect.width > window.innerWidth) {
        menuX = window.innerWidth - menuRect.width - 10;
    }
    
    // Adjust vertical position if menu goes off-screen
    if (menuY + menuRect.height > window.innerHeight) {
        menuY = window.innerHeight - menuRect.height - 10;
    }
    
    // Ensure menu doesn't go above viewport
    if (menuY < 0) {
        menuY = 10;
    }
    
    menu.style.left = `${menuX}px`;
    menu.style.top = `${menuY}px`;
    menu.style.visibility = 'visible';
    
    console.log('Empty cell menu positioned at:', menuX, menuY);
}

function handleEmptyCellAction(action, role) {
    console.log('=== handleEmptyCellAction START ===');
    console.log('Action:', action);
    console.log('Role:', role);
    console.log('contextMenuTarget:', contextMenuTarget);
    
    // Hide menu immediately
    document.getElementById('emptyCellContextMenu').style.display = 'none';
    
    if (!contextMenuTarget) {
        console.log('No contextMenuTarget, returning');
        return;
    }
    
    const pilotName = contextMenuTarget.dataset.pilot;
    const dayIndex = parseInt(contextMenuTarget.dataset.day);
    const pilot = pilots.find(p => p.name === pilotName);
    
    console.log('Pilot name:', pilotName);
    console.log('Day index:', dayIndex);
    console.log('Found pilot:', pilot?.name);
    
    if (!pilot) {
        console.log('ERROR: Pilot not found');
        contextMenuTarget = null;
        return;
    }
    
    switch (action) {
        case 'create-block':
            // Create new block at the specified day
            const newBlock = {
                start: dayIndex,
                length: 1,
                role: role
            };
            pilot.blocks.push(newBlock);
            console.log('SUCCESS: Created new block for', pilotName, 'at day', dayIndex, 'with role', role);
            renderSchedule();
            break;
            
        case 'paste-new-block':
            if (copiedBlock) {
                // Create new block based on copied block but at the clicked position
                const pastedBlock = {
                    start: dayIndex,
                    length: copiedBlock.length,
                    role: copiedBlock.role
                };
                pilot.blocks.push(pastedBlock);
                console.log('SUCCESS: Pasted new block for', pilotName, 'at day', dayIndex);
                renderSchedule();
            } else {
                console.log('ERROR: No copied block to paste');
            }
            break;
            
        default:
            console.log('ERROR: Unknown action:', action);
    }
    
    contextMenuTarget = null;
    console.log('=== handleEmptyCellAction END ===');
}

function updateBlockPosition(bar) {
    const pilotName = bar.dataset.pilot;
    const blockIndex = parseInt(bar.dataset.blockIndex);
    const pilot = pilots.find(p => p.name === pilotName);
    
    if (pilot && pilot.blocks && pilot.blocks[blockIndex]) {
        const currentLeft = parseInt(bar.style.left);
        const newStartDay = Math.round(currentLeft / ScheduleModel.pxPerDay);
        const blockLength = pilot.blocks[blockIndex].length;
        const newEndDay = newStartDay + blockLength;
        const newRole = pilot.blocks[blockIndex].role;
        
        console.log('Updating block position for', pilotName, 'from day', pilot.blocks[blockIndex].start, 'to day', newStartDay);
        
        // Check for same-row overlaps (exclude the current block we're moving)
        const overlapCheck = checkSameRowOverlap(pilot.id, newStartDay, newEndDay, newRole, blockIndex);
        
        if (overlapCheck.conflict) {
            // Hard conflict - block the move
            console.log('Hard conflict detected, blocking move');
            alert(`Cannot move block: ${newRole} conflicts with existing ${overlapCheck.conflicts[0].existingRole} assignment`);
            
            // Snap back to original position
            bar.style.left = `${pilot.blocks[blockIndex].start * pxPerDay}px`;
            return;
        }
        
        // Handle vacation overwrites
        const vacationOverwrites = overlapCheck.overwrites.filter(o => o.type === 'overwrite_vacation');
        if (vacationOverwrites.length > 0) {
            const confirmed = confirm(`This will overwrite vacation time from day ${vacationOverwrites[0].overlapStart} to ${vacationOverwrites[0].overlapEnd}. Continue?`);
            if (!confirmed) {
                // Snap back to original position
                bar.style.left = `${pilot.blocks[blockIndex].start * pxPerDay}px`;
                return;
            }
        }
        
        // Update position
        pilot.blocks[blockIndex].start = newStartDay;
        
        // Snap to grid visually
        bar.style.left = `${newStartDay * pxPerDay}px`;
        updateTooltip(bar);
        
        // Handle X overwrites - mark overwritten days
        const xOverwrites = overlapCheck.overwrites.filter(o => o.type === 'overwrite_x');
        if (xOverwrites.length > 0) {
            markOverwrittenDays(pilot.id, xOverwrites);
        }
        
        // Re-render to update any column overlap highlighting
        renderSchedule();
    }
}

function updateBlockLength(bar) {
    const pilotName = bar.dataset.pilot;
    const blockIndex = parseInt(bar.dataset.blockIndex);
    const pilot = pilots.find(p => p.name === pilotName);
    
    if (pilot && pilot.blocks && pilot.blocks[blockIndex]) {
        const currentWidth = parseInt(bar.style.width);
        const newLength = Math.round(currentWidth / ScheduleModel.pxPerDay);
        
        console.log('Updating block length for', pilotName, 'from', pilot.blocks[blockIndex].length, 'days to', newLength, 'days');
        
        pilot.blocks[blockIndex].length = newLength;
        
        // Snap to grid visually
        bar.style.width = `${newLength * ScheduleModel.pxPerDay}px`;
        updateTooltip(bar);
    }
}

function moveBetweenPilots(sourcePilotName, targetPilotName, bar) {
    const sourcePilot = pilots.find(p => p.name === sourcePilotName);
    const targetPilot = pilots.find(p => p.name === targetPilotName);
    const blockIndex = parseInt(bar.dataset.blockIndex);
    
    if (!sourcePilot || !targetPilot || !sourcePilot.blocks || !sourcePilot.blocks[blockIndex]) {
        console.log('ERROR: Could not find source or target pilot for cross-pilot move');
        return;
    }
    
    // Get the block data
    const blockToMove = sourcePilot.blocks[blockIndex];
    
    // Calculate new position based on bar's current position
    const currentLeft = parseInt(bar.style.left);
    const newStartDay = Math.round(currentLeft / ScheduleModel.pxPerDay);
    
    // Create new block for target pilot
    const newBlock = {
        start: newStartDay,
        length: blockToMove.length,
        role: blockToMove.role
    };
    
    // Add to target pilot
    targetPilot.blocks.push(newBlock);
    
    // Remove from source pilot
    sourcePilot.blocks.splice(blockIndex, 1);
    
    console.log('SUCCESS: Moved block from', sourcePilotName, 'to', targetPilotName);
    console.log('Block data:', newBlock);
    
    // Re-render the schedule to update all block indices and positions
    renderSchedule();
}

function showCrossPilotConfirmation(sourcePilotName, targetPilotName, bar) {
    const blockRole = bar.dataset.role;
    const blockStart = Math.round(parseInt(bar.style.left) / pxPerDay);
    const blockLength = Math.round(parseInt(bar.style.width) / pxPerDay);
    
    const message = `Move ${blockRole} block (${blockLength} day${blockLength > 1 ? 's' : ''}) from ${sourcePilotName} to ${targetPilotName}?`;
    
    if (confirm(message)) {
        console.log('User confirmed cross-pilot move');
        moveBetweenPilots(sourcePilotName, targetPilotName, bar);
    } else {
        console.log('User cancelled cross-pilot move, reverting position');
        // Revert the bar back to its original pilot's row and position
        const sourcePilot = pilots.find(p => p.name === sourcePilotName);
        const blockIndex = parseInt(bar.dataset.blockIndex);
        
        if (sourcePilot && sourcePilot.blocks && sourcePilot.blocks[blockIndex]) {
            const originalStart = sourcePilot.blocks[blockIndex].start;
            bar.style.left = `${originalStart * pxPerDay}px`;
            
            // Move the bar back to the original pilot's row
            const originalRow = document.querySelector(`#scheduleTableBody tr`);
            const allRows = document.querySelectorAll('#scheduleTableBody tr');
            let sourceRow = null;
            
            allRows.forEach(row => {
                const pilotName = row.querySelector('td:first-child').textContent;
                if (pilotName === sourcePilotName) {
                    sourceRow = row;
                }
            });
            
            if (sourceRow) {
                const sourceCell = sourceRow.children[1]; // First schedule cell
                sourceCell.appendChild(bar);
                console.log('Reverted block to original row:', sourcePilotName);
            }
        }
    }
}

// Show row context menu for copy/paste operations
function showRowContextMenu(e, pilot) {
    const menu = document.getElementById('rowContextMenu');
    const pasteOption = document.getElementById('pasteOption');
    
    // Show/hide paste option based on whether we have copied schedule
    if (copiedSchedule) {
        pasteOption.style.display = 'block';
    } else {
        pasteOption.style.display = 'none';
    }
    
    // Position the menu and ensure it stays within viewport
    let menuX = e.pageX;
    let menuY = e.pageY;
    
    // Show menu temporarily to get its dimensions
    menu.style.display = 'block';
    menu.style.visibility = 'hidden';
    const menuRect = menu.getBoundingClientRect();
    
    // Adjust horizontal position if menu goes off-screen
    if (menuX + menuRect.width > window.innerWidth) {
        menuX = window.innerWidth - menuRect.width - 10;
    }
    
    // Adjust vertical position if menu goes off-screen
    if (menuY + menuRect.height > window.innerHeight) {
        menuY = window.innerHeight - menuRect.height - 10;
    }
    
    // Ensure menu doesn't go above viewport
    if (menuY < 0) {
        menuY = 10;
    }
    
    menu.style.left = `${menuX}px`;
    menu.style.top = `${menuY}px`;
    menu.style.visibility = 'visible';
    
    // Store the pilot for the menu actions
    menu.dataset.targetPilot = pilot.name;
}

// Handle row context menu actions
function handleRowAction(action, targetPilotName) {
    const pilot = pilots.find(p => p.name === targetPilotName);
    if (!pilot) return;
    
    switch (action) {
        case 'copy':
            copiedSchedule = JSON.parse(JSON.stringify(pilot.blocks)); // Deep copy
            console.log('Copied schedule from', pilot.name, ':', copiedSchedule);
            break;
            
        case 'paste':
            if (copiedSchedule) {
                pilot.blocks = JSON.parse(JSON.stringify(copiedSchedule)); // Deep copy
                console.log('Pasted schedule to', pilot.name, ':', pilot.blocks);
                renderSchedule();
            }
            break;
            
        case 'clear':
            pilot.blocks = [];
            console.log('Cleared schedule for', pilot.name);
            renderSchedule();
            break;
    }
    
    // Hide menu
    document.getElementById('rowContextMenu').style.display = 'none';
}

// Setup row context menu listeners
function setupRowContextMenuListeners() {
    // Remove existing listeners first
    document.querySelectorAll('#rowContextMenu .menu-item').forEach(item => {
        item.replaceWith(item.cloneNode(true));
    });
    
    // Add fresh listeners
    document.querySelectorAll('#rowContextMenu .menu-item').forEach(item => {
        item.addEventListener('click', function() {
            const action = this.dataset.action;
            const targetPilotName = document.getElementById('rowContextMenu').dataset.targetPilot;
            if (action && targetPilotName) {
                handleRowAction(action, targetPilotName);
            }
        });
    });
}





function updatePerformanceTable() {
    const tbody = document.getElementById('crewPerformanceTable');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    pilots.forEach(pilot => {
        const tr = document.createElement('tr');
        
        // Calculate quarter dates (Q3 2025: Jul 1 - Sep 30)
        const quarterStart = 0; // Start of July (day 0)
        const quarterEnd = 92; // End of September (approximately)
        
        // Count different types of days for QTR and Annual
        let daysWorkedQtr = 0;
        let daysWorkedAnnual = 0;
        let daysOffQtr = 0;
        let daysOffAnnual = 0;
        let incentiveQtr = 0;
        let incentiveAnnual = 0;
        
        pilot.blocks.forEach(block => {
            const blockStart = block.start;
            const blockEnd = block.length ? block.start + block.length : (block.end || block.start) + 1;
            
            // Count days worked (P, S, V, T, R)
            if (['P', 'S', 'V', 'T', 'R'].includes(block.role)) {
                daysWorkedAnnual += block.length;
                
                // Check if any part of the block falls within Q3
                if (blockStart <= quarterEnd && blockEnd > quarterStart) {
                    const overlapStart = Math.max(blockStart, quarterStart);
                    const overlapEnd = Math.min(blockEnd, quarterEnd);
                    daysWorkedQtr += Math.max(0, overlapEnd - overlapStart);
                }
            }
            
            // Count days off (X)
            if (block.role === 'X') {
                daysOffAnnual += block.length;
                
                // Check if any part of the block falls within Q3
                if (blockStart <= quarterEnd && blockEnd > quarterStart) {
                    const overlapStart = Math.max(blockStart, quarterStart);
                    const overlapEnd = Math.min(blockEnd, quarterEnd);
                    daysOffQtr += Math.max(0, overlapEnd - overlapStart);
                }
            }
            
            // Count incentive days (I)
            if (block.role === 'I') {
                incentiveAnnual += block.length;
                
                // Check if any part of the block falls within Q3
                if (blockStart <= quarterEnd && blockEnd > quarterStart) {
                    const overlapStart = Math.max(blockStart, quarterStart);
                    const overlapEnd = Math.min(blockEnd, quarterEnd);
                    incentiveQtr += Math.max(0, overlapEnd - overlapStart);
                }
            }
        });
        
        // Convert role to display format
        const roleDisplay = pilot.role === 'PIC' ? 'Pilot' : pilot.role === 'SIC' ? 'Pilot' : 'Cabin Server';
        
        tr.innerHTML = `
            <td style="color: #e2e8f0; text-align: center;">${pilot.name}</td>
            <td style="color: #e2e8f0; text-align: center;">${roleDisplay}</td>
            <td style="color: #10b981; text-align: center;">${daysWorkedQtr} / ${daysWorkedAnnual}</td>
            <td style="color: #ef4444; text-align: center;">${daysOffQtr} / ${daysOffAnnual}</td>
            <td style="color: #27ae60; text-align: center;">${incentiveQtr} / ${incentiveAnnual}</td>
        `;
        
        tbody.appendChild(tr);
    });
}

function updatePTOTable() {
    const tbody = document.getElementById('ptoBalanceTable');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    pilots.forEach(pilot => {
        const tr = document.createElement('tr');
        
        // Calculate PTO usage
        let usedPTO = 0;
        pilot.blocks.forEach(block => {
            if (block.role === 'V') {
                usedPTO += block.length;
            }
        });
        
        // Assume 20 days PTO per year
        const availablePTO = Math.max(0, 20 - usedPTO);
        
        tr.innerHTML = `
            <td style="color: #e2e8f0;">${pilot.name.split(' ')[0]}</td>
            <td style="color: #10b981;">${availablePTO}</td>
            <td style="color: #ef4444;">${usedPTO}</td>
        `;
        
        tbody.appendChild(tr);
    });
}

// === PHASE 3: SCHEDULE CONTROLS ===
const ScheduleControls = {
    // Initialize controls
    init: function() {
        this.setupViewButtons();
        this.setupResizeListener();
        this.setupZoomControls();
    },
    
    // Setup view control buttons
    setupViewButtons: function() {
        const viewButtons = document.querySelectorAll('.view-control-btn');
        viewButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const viewKey = e.target.textContent.toLowerCase().replace(' ', '');
                this.setView(viewKey);
            });
        });
    },
    
    // Setup window resize listener
    setupResizeListener: function() {
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                ScheduleModel.calculatePxPerDay();
                ScheduleRenderer.render();
            }, 100);
        });
    },
    
    // Setup zoom controls (future feature)
    setupZoomControls: function() {
        // Placeholder for zoom functionality
        console.log('Zoom controls ready for implementation');
    },
    
    // Set view and update model
    setView: function(viewKey) {
        // Map button text to view keys
        const viewMap = {
            '1month': '1month',
            '2months': '2months', 
            'quarter': 'quarter',
            'year': 'year'
        };
        
        const mappedKey = viewMap[viewKey] || '1month';
        ScheduleModel.updateView(mappedKey);
        
        // Update button states
        this.updateButtonStates(viewKey);
    },
    
    // Update button visual states
    updateButtonStates: function(activeView) {
        const buttons = document.querySelectorAll('.view-control-btn');
        buttons.forEach(btn => {
            const btnView = btn.textContent.toLowerCase().replace(' ', '');
            btn.classList.toggle('active', btnView === activeView);
        });
    }
};

// Legacy function for backward compatibility
function setViewWindow(days) {
    // Map days to view keys
    const dayToView = {
        31: '1month',
        62: '2months',
        92: 'quarter',
        365: 'year'
    };
    
    const viewKey = dayToView[days] || '1month';
    ScheduleControls.setView(viewKey);
}
    
    // Update active button
    document.querySelectorAll('.view-controls .btn').forEach(btn => btn.classList.remove('active'));
    if (days === 31) document.getElementById('view-1month').classList.add('active');
    if (days === 62) document.getElementById('view-2months').classList.add('active');
    if (days === 92) document.getElementById('view-quarter').classList.add('active');
    
    // Update schedule header
    const headerElement = document.querySelector('.schedule-header h2');
    const viewName = days === 31 ? '1 Month' : days === 62 ? '2 Months' : 'Quarter';
    headerElement.innerHTML = `<i class="fas fa-calendar-alt me-2"></i>Interactive Flight Schedule - ${viewName} View`;
    
    console.log(`Setting view to ${days} days with ${pxPerDay.toFixed(1)}px per day`);
    
    // Regenerate schedule with new dimensions
    regenerateScheduleTable();
    renderSchedule();
}

// Legacy function for compatibility
function setViewingWindow(windowType) {
    // Convert old window types to new day counts
    const dayMap = { '1month': 31, '2months': 62, 'quarter': 92 };
    setViewWindow(dayMap[windowType] || 31);
}

function zoomIn() {
    if (pxPerDay < 80) {
        pxPerDay = Math.min(80, pxPerDay + 10);
        console.log(`Zooming in: ${pxPerDay}px per day`);
        updateZoomDisplay();
        regenerateScheduleTable();
        renderSchedule();
    }
}

function zoomOut() {
    if (pxPerDay > 20) {
        pxPerDay = Math.max(20, pxPerDay - 10);
        console.log(`Zooming out: ${pxPerDay}px per day`);
        updateZoomDisplay();
        regenerateScheduleTable();
        renderSchedule();
    }
}

function updateZoomDisplay() {
    const zoomPercentage = Math.round((pxPerDay / 40) * 100); // 40px is 100%
    document.getElementById('zoomLevel').textContent = `${zoomPercentage}%`;
    
    // Update bar thickness classes based on pixel size
    const bars = document.querySelectorAll('.bar');
    bars.forEach(bar => {
        // Remove existing zoom classes
        bar.classList.remove('zoom-tiny', 'zoom-small', 'zoom-medium', 'zoom-large', 'zoom-huge');
        
        // Add appropriate zoom class based on pixel per day
        if (pxPerDay <= 25) {
            bar.classList.add('zoom-tiny');
        } else if (pxPerDay <= 35) {
            bar.classList.add('zoom-small');
        } else if (pxPerDay <= 45) {
            bar.classList.add('zoom-medium');
        } else if (pxPerDay <= 60) {
            bar.classList.add('zoom-large');
        } else {
            bar.classList.add('zoom-huge');
        }
    });
}

function regenerateScheduleTable() {
    console.log('Regenerating schedule table with', visibleDays, 'days');
    const table = document.getElementById('scheduleTable');
    const thead = table.querySelector('thead');
    
    // Force clear all existing headers and recreate
    thead.innerHTML = '';
    
    // Ensure we have valid parameters
    if (!visibleDays || visibleDays <= 0) {
        console.error('Invalid visibleDays:', visibleDays);
        visibleDays = 30; // Default fallback
    }
    
    if (!pxPerDay || pxPerDay <= 0) {
        console.error('Invalid pxPerDay:', pxPerDay);
        pxPerDay = 40; // Default fallback
    }
    
    // Calculate total width to exactly fill container
    const container = document.querySelector('.scroll-container');
    const totalWidth = container ? container.clientWidth : visibleDays * pxPerDay;
    table.style.width = `${totalWidth}px`;
    table.style.minWidth = `${totalWidth}px`;
    
    // Create month header row
    const monthHeaderRow = document.createElement('tr');
    const crewHeaderCell = document.createElement('th');
    crewHeaderCell.className = 'month-header';
    crewHeaderCell.textContent = 'Month';
    crewHeaderCell.style.width = `${pxPerDay}px`;
    crewHeaderCell.style.minWidth = `${pxPerDay}px`;
    monthHeaderRow.appendChild(crewHeaderCell);
    
    // Create day header row
    const dayHeaderRow = document.createElement('tr');
    const crewDayHeaderCell = document.createElement('th');
    crewDayHeaderCell.textContent = 'Crew Member';
    crewDayHeaderCell.style.width = `${pxPerDay}px`;
    crewDayHeaderCell.style.minWidth = `${pxPerDay}px`;
    dayHeaderRow.appendChild(crewDayHeaderCell);
    
    // Track months and their day counts
    const monthGroups = {};
    let currentMonth = null;
    let monthDayCount = 0;
    
    // Get today's index for highlighting
    const todayIndex = getTodayIndex();
    
    // Generate headers and track month groups - start from today for dynamic views
    for (let i = 0; i < visibleDays; i++) {
        const today = new Date();
        const date = new Date(today.getTime() + (i * 24 * 60 * 60 * 1000)); // Today + i days
        
        let monthKey;
        try {
            monthKey = date.toLocaleDateString('en-US', {month: 'long', year: 'numeric'});
            if (!monthKey || monthKey === 'Invalid Date') {
                throw new Error('Invalid month key');
            }
        } catch (e) {
            console.error('Error formatting date for month key at index', i, date, e);
            monthKey = `Month ${date.getMonth() + 1} ${date.getFullYear()}`;
        }
        
        if (currentMonth !== monthKey) {
            if (currentMonth) {
                monthGroups[currentMonth] = monthDayCount;
            }
            currentMonth = monthKey;
            monthDayCount = 1;
        } else {
            monthDayCount++;
        }
        
        // Create day header with error handling
        const dayTh = document.createElement('th');
        const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday
        const dayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
        const dayNumber = date.getDate();
        
        // Ensure valid date and format
        if (isNaN(dayOfWeek) || isNaN(dayNumber)) {
            console.error('Invalid date calculation at index', i, date);
            dayTh.innerHTML = `?<br>?`;
        } else {
            dayTh.innerHTML = `${dayLetters[dayOfWeek]}<br>${dayNumber}`;
        }
        
        dayTh.style.width = `${pxPerDay}px`;
        dayTh.style.minWidth = `${pxPerDay}px`;
        dayTh.style.maxWidth = `${pxPerDay}px`;
        
        // Add weekend styling
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            dayTh.classList.add('weekend');
        }
        
        // Highlight today
        if (i === todayIndex) {
            dayTh.classList.add('today');
            dayTh.style.backgroundColor = '#fbbf24';
            dayTh.style.color = '#000';
            dayTh.style.fontWeight = 'bold';
            dayTh.style.border = '2px solid #f59e0b';
            dayTh.style.borderRadius = '4px';
        }
        
        // Add month separator class for first day of new month (except first day)
        if (i > 0 && date.getDate() === 1) {
            dayTh.classList.add('month-separator');
        }
        
        dayHeaderRow.appendChild(dayTh);
    }
    
    // Add final month
    if (currentMonth) {
        monthGroups[currentMonth] = monthDayCount;
    }
    
    // Create month header cells
    for (const [monthName, dayCount] of Object.entries(monthGroups)) {
        const monthTh = document.createElement('th');
        monthTh.className = 'month-header';
        monthTh.colSpan = dayCount;
        monthTh.textContent = monthName;
        monthTh.style.width = `${dayCount * pxPerDay}px`;
        monthTh.style.minWidth = `${dayCount * pxPerDay}px`;
        monthTh.style.maxWidth = `${dayCount * pxPerDay}px`;
        
        // Add specific month styling
        const monthLower = monthName.toLowerCase();
        if (monthLower.includes('august')) {
            monthTh.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
        } else if (monthLower.includes('september')) {
            monthTh.style.background = 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)';
        } else if (monthLower.includes('october')) {
            monthTh.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
        } else if (monthLower.includes('july')) {
            monthTh.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
        }
        
        monthHeaderRow.appendChild(monthTh);
    }
    
    // Add both header rows to thead
    thead.appendChild(monthHeaderRow);
    thead.appendChild(dayHeaderRow);
    
    // Ensure headers render immediately
    // Force layout recalculation to prevent timing issues
    table.offsetHeight;
}

function autoFitToWindow() {
    // Calculate available container width
    const container = document.querySelector('.table-container');
    const containerWidth = container ? container.clientWidth - 40 : window.innerWidth - 160; // Account for padding
    
    // Calculate required width at current zoom
    const requiredWidth = visibleDays * 40 + 120; // Base width calculation
    
    // Calculate optimal zoom level to fit
    const optimalZoom = Math.floor((containerWidth - 120) / visibleDays / 40 * 100);
    
    // Set zoom level with bounds
    zoomLevel = Math.max(25, Math.min(200, optimalZoom));
    pxPerDay = Math.round(40 * (zoomLevel / 100));
    
    // Ensure minimum readable size
    if (pxPerDay < 20) {
        pxPerDay = 20;
        zoomLevel = 50;
    }
    
    updateZoomDisplay();
}

function extendScheduleData() {
    // Extend sample data for longer periods
    const extendedSampleData = sampleData.map(pilot => {
        const originalSchedule = pilot.schedule;
        let extendedSchedule = [...originalSchedule];
        
        // If we need more days, repeat the pattern
        while (extendedSchedule.length < visibleDays) {
            extendedSchedule = [...extendedSchedule, ...originalSchedule];
        }
        
        return {
            ...pilot,
            schedule: extendedSchedule.slice(0, visibleDays)
        };
    });
    
    return extendedSampleData;
}

function exportToCSV() {
    if (pilots.length === 0) {
        alert('No data to export. Please load data first.');
        return;
    }
    
    const headers = ['Pilot', 'Role', 'Start Date', 'End Date', 'Assignment'];
    const rows = [];
    
    pilots.forEach(pilot => {
        pilot.blocks.forEach(block => {
            const startDate = new Date(scheduleStartDate);
            startDate.setDate(startDate.getDate() + block.start);
            const endDate = new Date(scheduleStartDate);
            endDate.setDate(endDate.getDate() + block.start + block.length - 1);
            
            const roleNames = {
                'P': 'Pilot', 'S': 'Second', 'H': 'Server', 'X': 'Off',
                'V': 'Vacation', 'T': 'Travel', 'R': 'Recurrent', 'I': 'Incentive'
            };
            
            rows.push([
                pilot.name,
                pilot.role,
                startDate.toISOString().split('T')[0],
                endDate.toISOString().split('T')[0],
                roleNames[block.role] || block.role
            ]);
        });
    });
    
    const csvContent = [headers, ...rows].map(row => 
        row.map(cell => `"${cell}"`).join(',')
    ).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'flight_schedule.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Navigation functions
function navigatePrevious() {
    scheduleStartDate.setMonth(scheduleStartDate.getMonth() - 1);
    regenerateScheduleTable();
    renderSchedule();
}

function navigateNext() {
    scheduleStartDate.setMonth(scheduleStartDate.getMonth() + 1);
    regenerateScheduleTable();
    renderSchedule();
}

function navigateToday() {
    initializeScheduleStartDate();
    regenerateScheduleTable();
    renderSchedule();
    scrollToToday();
}

// Auto-scroll to today's position (not needed for viewport-fitting views)
function scrollToToday() {
    // For viewport-fitting views, no scrolling is needed since all days are visible
    // This function remains for compatibility but does nothing
    console.log('ScrollToToday: No scrolling needed for viewport-fitting views');
}

function updateAircraftCount(count) {
    aircraftCount = parseInt(count);
    console.log('Updated aircraft count to:', aircraftCount);
    
    // Re-render to update column overlap highlighting
    renderSchedule();
}

// Initialize when page loads
// Simple view controls - called from HTML onclick handlers
function setViewWindow(days) {
    console.log(`🎯 setViewWindow called with ${days} days`);
    visibleDays = days;
    renderSchedule();
    
    // Update active button state
    document.querySelectorAll('.btn-outline-primary').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(`view-${days === 31 ? '1month' : days === 62 ? '2months' : 'quarter'}`);
    if (activeBtn) {
        activeBtn.classList.add('active');
        console.log(`✅ Activated button: ${activeBtn.textContent}`);
    }
}

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 DOM loaded, initializing schedule...');
    
    // Initialize with sample data first to test rendering
    pilots = [
        {
            id: 'MMOT',
            name: 'Captain Martin',
            role: 'Pilot',
            blocks: [
                { start: 2, length: 5, role: 'P' },
                { start: 10, length: 3, role: 'S' },
                { start: 20, length: 6, role: 'H' }
            ]
        },
        {
            id: 'SARAH',
            name: 'Sarah Chen',
            role: 'Pilot', 
            blocks: [
                { start: 1, length: 4, role: 'S' },
                { start: 8, length: 8, role: 'P' },
                { start: 28, length: 3, role: 'V' }
            ]
        }
    ];
    
    console.log('✅ Sample pilots initialized:', pilots);
    
    // Set initial view and render
    visibleDays = 31;
    renderSchedule();
    
    // Then try to load real data
    setTimeout(() => {
        loadScheduleData();
    }, 1000);
    
    // Add window resize handler
    window.addEventListener('resize', function() {
        console.log('🔄 Window resized, re-rendering schedule...');
        setTimeout(renderSchedule, 100);
    });
});