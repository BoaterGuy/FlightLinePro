// FLAPS Interactive Schedule Script
const pxPerDay = 40;
const visibleDays = 31;
const scheduleStartDate = new Date(2025, 7, 1); // August 1, 2025
let pilots = [];
let activeBar = null;
let isDragging = false;
let isResizing = false;
let dragStartX = 0;
let dragStartLeft = 0;
let dragStartWidth = 0;
let resizeMode = '';

function snapToGrid(value) {
    // Snap to center of grid cells for better alignment
    return Math.round(value / pxPerDay) * pxPerDay + pxPerDay / 2;
}

function formatDate(d) { 
    return `${d.toLocaleString('en-US', {month: 'short'})} ${d.getDate()}`; 
}

function generateHeader() {
    const headerRow = document.querySelector('#scheduleTable thead tr:nth-child(2)');
    headerRow.innerHTML = '<th>Pilot</th>'; // Clear existing content
    
    for (let i = 0; i < visibleDays; i++) {
        const d = new Date(scheduleStartDate);
        d.setDate(d.getDate() + i);
        const th = document.createElement('th');
        th.innerHTML = `${d.getDate()}<br>${d.toLocaleDateString('en-US', {weekday: 'short'})}`;
        headerRow.appendChild(th);
    }
}

function updateTooltip(bar) {
    const leftPx = parseInt(bar.style.left || 0, 10);
    const widthPx = parseInt(bar.style.width || 0, 10);

    // Calculate start and end indices based on centered positions
    const startIndex = Math.round((leftPx - pxPerDay / 2) / pxPerDay);
    const endIndex = Math.round((leftPx + widthPx - pxPerDay / 2) / pxPerDay) - 1;

    const sd = new Date(scheduleStartDate);
    sd.setDate(sd.getDate() + startIndex);
    const ed = new Date(scheduleStartDate);
    ed.setDate(ed.getDate() + endIndex);

    const name = bar.dataset.pilot || 'Unknown';
    bar.title = `${name}: ${formatDate(sd)}–${formatDate(ed)}`;
}

function createResizeHandles() {
    const leftHandle = document.createElement('div');
    leftHandle.className = 'resize-handle left';
    
    const rightHandle = document.createElement('div');
    rightHandle.className = 'resize-handle right';
    
    return { leftHandle, rightHandle };
}

function convertScheduleToBlocks(schedule) {
    const blocks = [];
    let currentBlock = null;
    
    for (let day = 0; day < Math.min(schedule.length, visibleDays); day++) {
        const status = schedule[day] || '';
        
        if (status && status !== 'X' && status !== '') {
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
    
    return blocks;
}

function renderSchedule() {
    const tbody = document.getElementById('scheduleTableBody');
    tbody.innerHTML = '';
    
    pilots.forEach(pilot => {
        const tr = document.createElement('tr');
        const tdLabel = document.createElement('td');
        tdLabel.textContent = pilot.id;
        tr.appendChild(tdLabel);

        const tdRow = document.createElement('td');
        tdRow.colSpan = visibleDays;
        tdRow.style.position = 'relative';

        pilot.blocks.forEach((block, idx) => {
            const bar = document.createElement('div');
            bar.className = 'bar';
            bar.dataset.role = block.role;
            bar.dataset.pilot = pilot.id;
            bar.dataset.blockIndex = idx;
            bar.id = `bar-${pilot.id}-${idx}`;
            
            // Position with snapping
            const left = snapToGrid(block.start * pxPerDay);
            const width = Math.max(pxPerDay, block.length * pxPerDay);
            bar.style.left = `${left}px`;
            bar.style.width = `${width}px`;
            
            // Add resize handles
            const { leftHandle, rightHandle } = createResizeHandles();
            bar.appendChild(leftHandle);
            bar.appendChild(rightHandle);
            
            // Add event listeners
            addBarEventListeners(bar);
            
            tdRow.appendChild(bar);
        });

        tr.appendChild(tdRow);
        tbody.appendChild(tr);
    });
    
    // Update tooltips for all bars
    document.querySelectorAll('.bar').forEach(updateTooltip);
}

function addBarEventListeners(bar) {
    // Drag functionality
    bar.addEventListener('mousedown', function(e) {
        if (e.target.classList.contains('resize-handle')) return;
        
        isDragging = true;
        activeBar = this;
        dragStartX = e.clientX;
        dragStartLeft = parseInt(this.style.left || 0, 10);
        this.style.cursor = 'grabbing';
        e.preventDefault();
    });

    // Context menu
    bar.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        activeBar = this;
        const menu = document.getElementById('roleMenu');
        menu.style.left = `${e.pageX}px`;
        menu.style.top = `${e.pageY}px`;
        menu.style.display = 'block';
    });

    // Resize handles
    bar.querySelectorAll('.resize-handle').forEach(handle => {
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
    });

    // Hover tooltip updates
    bar.addEventListener('mouseenter', function() {
        updateTooltip(this);
    });
}

// Global event handlers
document.addEventListener('DOMContentLoaded', function() {
    // Global mouse move handler
    document.addEventListener('mousemove', function(e) {
        if (isDragging && activeBar) {
            const deltaX = e.clientX - dragStartX;
            let newLeft = dragStartLeft + deltaX;
            newLeft = snapToGrid(newLeft);
            
            // Constrain to table boundaries
            newLeft = Math.max(pxPerDay / 2, Math.min(newLeft, (visibleDays - 1) * pxPerDay + pxPerDay / 2));
            
            activeBar.style.left = `${newLeft}px`;
            updateTooltip(activeBar);
        } else if (isResizing && activeBar) {
            const deltaX = e.clientX - dragStartX;
            
            if (resizeMode === 'right') {
                let newRight = dragStartLeft + dragStartWidth + deltaX;
                let newWidth = snapToGrid(newRight) - parseInt(activeBar.style.left || 0, 10);
                newWidth = Math.max(pxPerDay, newWidth);
                activeBar.style.width = `${newWidth}px`;
            } else if (resizeMode === 'left') {
                let newLeft = dragStartLeft + deltaX;
                let newWidth = dragStartWidth - deltaX;
                newLeft = snapToGrid(newLeft);
                newWidth = Math.max(pxPerDay, snapToGrid(newLeft + newWidth) - newLeft);
                activeBar.style.left = `${newLeft}px`;
                activeBar.style.width = `${newWidth}px`;
            }
            updateTooltip(activeBar);
        }
    });

    // Global mouse up handler
    document.addEventListener('mouseup', function() {
        if (isDragging && activeBar) {
            activeBar.style.cursor = 'move';
        }
        isDragging = false;
        isResizing = false;
        activeBar = null;
        resizeMode = '';
    });

    // Hide context menu on click
    document.addEventListener('click', function() {
        document.getElementById('roleMenu').style.display = 'none';
    });
});

// Function moved to global scope above

// Make functions globally accessible
window.generateScheduleTable = function(data) {
    // Convert API data to blocks format
    pilots = data.map(pilot => ({
        id: pilot.id,
        blocks: convertScheduleToBlocks(pilot.schedule || [])
    }));
    
    generateHeader();
    renderSchedule();
}

window.setRole = function(role) {
    if (activeBar) {
        activeBar.dataset.role = role;
        updateTooltip(activeBar);
        activeBar = null;
    }
    document.getElementById('roleMenu').style.display = 'none';
}

// Export functionality
document.addEventListener('DOMContentLoaded', function() {
    const exportBtn = document.getElementById('exportBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            let csv = 'Pilot,Start,Length,Role\n';
            pilots.forEach(p => {
                p.blocks.forEach(b => {
                    csv += `${p.id},${b.start},${b.length},${b.role}\n`;
                });
            });
            const blob = new Blob([csv], { type: 'text/csv' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); 
            a.href = url; 
            a.download = 'schedule.csv'; 
            a.click();
            URL.revokeObjectURL(url);
        });
    }
});