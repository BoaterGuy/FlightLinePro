// Interactive Flight Schedule - Focused Implementation
class FlightSchedule {
    constructor() {
        this.pxPerDay = 40;
        this.visibleDays = 31;
        this.startDate = new Date(2025, 7, 1); // August 1, 2025
        this.activeBar = null;
        this.pilots = [];
    }

    // Convert pilot schedule array to visual blocks
    convertScheduleToBlocks(schedule) {
        const blocks = [];
        let currentBlock = null;
        
        for (let day = 0; day < Math.min(schedule.length, this.visibleDays); day++) {
            const status = schedule[day] || '';
            
            // Create blocks for any non-empty status (duty assignments)
            if (status && status !== '') {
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

    // Get color for role
    getBarColor(role) {
        const colors = {
            'P': '#007bff',  // Blue for Pilot
            'S': '#28a745',  // Green for Second
            'H': '#ff9900',  // Orange for Server
            'X': '#6c757d',  // Gray for Off
            'V': '#dc3545',  // Red for Vacation
            'T': '#6610f2',  // Purple for Travel
            'R': '#20c997',  // Teal for Recurrent
            'I': '#fd7e14'   // Orange for Incentive
        };
        return colors[role] || '#6c757d';
    }

    // Generate the schedule table
    generateTable(data) {
        this.pilots = data.map(pilot => ({
            id: pilot.id,
            name: pilot.name,
            blocks: this.convertScheduleToBlocks(pilot.schedule || [])
        }));

        // Generate header
        const headerRow = document.querySelector('#scheduleTable thead tr:nth-child(2)');
        headerRow.innerHTML = '<th>Pilot</th>';
        
        for (let i = 0; i < this.visibleDays; i++) {
            const d = new Date(this.startDate);
            d.setDate(d.getDate() + i);
            const th = document.createElement('th');
            th.innerHTML = `${d.getDate()}<br>${d.toLocaleDateString('en-US', {weekday: 'short'})}`;
            headerRow.appendChild(th);
        }

        // Generate table body
        const tbody = document.getElementById('scheduleTableBody');
        tbody.innerHTML = '';

        this.pilots.forEach(pilot => {
            const tr = document.createElement('tr');
            
            // Pilot name cell
            const tdLabel = document.createElement('td');
            tdLabel.textContent = pilot.id;
            tr.appendChild(tdLabel);

            // Schedule row with bars
            const tdRow = document.createElement('td');
            tdRow.colSpan = this.visibleDays;
            tdRow.style.position = 'relative';
            tdRow.style.height = '40px';

            // Create bars for each block
            pilot.blocks.forEach((block, idx) => {
                const bar = document.createElement('div');
                bar.className = 'bar';
                bar.dataset.role = block.role;
                bar.dataset.pilot = pilot.id;
                bar.dataset.blockIndex = idx;
                bar.id = `bar-${pilot.id}-${idx}`;
                
                // Position and style
                const left = block.start * this.pxPerDay;
                const width = block.length * this.pxPerDay;
                bar.style.left = `${left}px`;
                bar.style.width = `${width}px`;
                bar.style.top = '16px';
                bar.style.height = '8px';
                bar.style.backgroundColor = this.getBarColor(block.role);
                bar.style.borderRadius = '4px';
                bar.style.position = 'absolute';
                bar.style.cursor = 'move';
                bar.style.border = '1px solid rgba(0,0,0,0.2)';
                
                // Create resize handles
                const resizeLeft = document.createElement('div');
                resizeLeft.className = 'resize-left';
                resizeLeft.style.position = 'absolute';
                resizeLeft.style.left = '0px';
                resizeLeft.style.top = '0px';
                resizeLeft.style.width = '4px';
                resizeLeft.style.height = '100%';
                resizeLeft.style.cursor = 'ew-resize';
                resizeLeft.style.backgroundColor = 'transparent';
                
                const resizeRight = document.createElement('div');
                resizeRight.className = 'resize-right';
                resizeRight.style.position = 'absolute';
                resizeRight.style.right = '0px';
                resizeRight.style.top = '0px';
                resizeRight.style.width = '4px';
                resizeRight.style.height = '100%';
                resizeRight.style.cursor = 'ew-resize';
                resizeRight.style.backgroundColor = 'transparent';
                
                // Create drag handle (center area)
                const dragHandle = document.createElement('div');
                dragHandle.className = 'drag-handle';
                dragHandle.style.position = 'absolute';
                dragHandle.style.left = '4px';
                dragHandle.style.right = '4px';
                dragHandle.style.top = '0px';
                dragHandle.style.height = '100%';
                dragHandle.style.cursor = 'move';
                dragHandle.style.backgroundColor = 'transparent';
                
                // Add context menu to drag handle
                dragHandle.addEventListener('contextmenu', (e) => this.showContextMenu(e, bar));
                
                // Also add context menu to the bar itself as backup
                bar.addEventListener('contextmenu', (e) => this.showContextMenu(e, bar));
                
                bar.appendChild(resizeLeft);
                bar.appendChild(resizeRight);
                bar.appendChild(dragHandle);
                
                tdRow.appendChild(bar);
            });

            tr.appendChild(tdRow);
            tbody.appendChild(tr);
        });

        // Initialize interactivity
        this.initializeInteractivity();
    }

    // Update tooltip
    updateTooltip(bar) {
        const leftPx = parseInt(bar.style.left || 0, 10);
        const widthPx = parseInt(bar.style.width || 0, 10);
        const startIndex = Math.round(leftPx / this.pxPerDay);
        const count = Math.round(widthPx / this.pxPerDay);
        const endIndex = startIndex + count - 1;
        
        const sd = new Date(this.startDate);
        sd.setDate(sd.getDate() + startIndex);
        const ed = new Date(this.startDate);
        ed.setDate(ed.getDate() + endIndex);
        
        const fmt = d => `${d.toLocaleString('en-US', {month: 'short'})} ${d.getDate()}`;
        const name = bar.dataset.pilot || 'Unknown';
        bar.title = `${name}: ${fmt(sd)}–${fmt(ed)}`;
    }

    // Initialize drag and resize
    initializeInteractivity() {
        if (typeof interact !== 'undefined') {
            interact('.bar')
                .draggable({
                    // Only allow dragging from the center area, not the edges
                    allowFrom: '.drag-handle',
                    inertia: false,
                    autoScroll: true,
                    modifiers: [
                        interact.modifiers.restrictRect({
                            restriction: 'parent',
                            endOnly: true
                        })
                    ],
                    listeners: {
                        start: (event) => {
                            const bar = event.target;
                            bar.classList.add('dragging');
                            // Store initial position
                            bar.dataset.initialLeft = bar.style.left;
                        },
                        move: (event) => {
                            const bar = event.target;
                            // Get current position and add the delta
                            const currentLeft = parseInt(bar.style.left || 0, 10);
                            let newLeft = currentLeft + event.dx;
                            
                            // Snap to grid
                            newLeft = Math.round(newLeft / this.pxPerDay) * this.pxPerDay;
                            newLeft = Math.max(0, newLeft);
                            
                            // Apply the new position
                            bar.style.left = `${newLeft}px`;
                            this.updateTooltip(bar);
                        },
                        end: (event) => {
                            const bar = event.target;
                            bar.classList.remove('dragging');
                            // Final snap to grid
                            const currentLeft = parseInt(bar.style.left || 0, 10);
                            const snappedLeft = Math.round(currentLeft / this.pxPerDay) * this.pxPerDay;
                            bar.style.left = `${Math.max(0, snappedLeft)}px`;
                            this.updateTooltip(bar);
                            delete bar.dataset.initialLeft;
                        }
                    }
                })
                .resizable({
                    edges: {left: '.resize-left', right: '.resize-right'},
                    modifiers: [
                        interact.modifiers.restrictEdges({outer: 'parent'}),
                        interact.modifiers.restrictSize({min: {width: this.pxPerDay}})
                    ],
                    listeners: {
                        start: (event) => {
                            event.target.classList.add('resizing');
                        },
                        move: (event) => {
                            const bar = event.target;
                            let left = parseInt(bar.style.left || 0, 10) + event.deltaRect.left;
                            let width = event.rect.width;
                            
                            // Snap to grid
                            left = Math.round(left / this.pxPerDay) * this.pxPerDay;
                            width = Math.round(width / this.pxPerDay) * this.pxPerDay;
                            
                            // Ensure minimum width and valid position
                            left = Math.max(0, left);
                            width = Math.max(this.pxPerDay, width);
                            
                            bar.style.left = `${left}px`;
                            bar.style.width = `${width}px`;
                            this.updateTooltip(bar);
                        },
                        end: (event) => {
                            event.target.classList.remove('resizing');
                        }
                    }
                });

            // Update tooltips for all bars
            document.querySelectorAll('.bar').forEach(bar => this.updateTooltip(bar));
        }
    }

    // Show context menu
    showContextMenu(e, bar) {
        e.preventDefault();
        e.stopPropagation();
        this.activeBar = bar;
        const menu = document.getElementById('roleMenu');
        
        // Hide any existing menu first
        menu.style.display = 'none';
        
        // Force styling to ensure visibility
        menu.style.position = 'fixed';
        menu.style.zIndex = '9999';
        menu.style.backgroundColor = '#ffffff';
        menu.style.border = '1px solid #ccc';
        menu.style.borderRadius = '0.375rem';
        menu.style.boxShadow = '0 0.5rem 1rem rgba(0,0,0,0.25)';
        menu.style.minWidth = '140px';
        menu.style.padding = '4px 0';
        
        // Position the menu
        menu.style.left = `${e.clientX}px`;
        menu.style.top = `${e.clientY}px`;
        menu.style.display = 'block';
        
        // Adjust position if menu would go off screen
        setTimeout(() => {
            const rect = menu.getBoundingClientRect();
            if (rect.right > window.innerWidth) {
                menu.style.left = `${e.clientX - rect.width}px`;
            }
            if (rect.bottom > window.innerHeight) {
                menu.style.top = `${e.clientY - rect.height}px`;
            }
        }, 0);
    }

    // Set role
    setRole(role) {
        if (this.activeBar) {
            this.activeBar.dataset.role = role;
            this.activeBar.style.backgroundColor = this.getBarColor(role);
            this.updateTooltip(this.activeBar);
            this.activeBar = null;
        }
        document.getElementById('roleMenu').style.display = 'none';
    }

    // Export to CSV
    exportToCSV() {
        let csv = 'Pilot,Left,Width,Role\n';
        document.querySelectorAll('.bar').forEach(bar => {
            const pilot = bar.dataset.pilot || 'Unknown';
            const left = bar.style.left;
            const width = parseInt(bar.style.width, 10);
            const role = bar.dataset.role;
            csv += `${pilot},${left},${width},${role}\n`;
        });
        
        const blob = new Blob([csv], {type: 'text/csv'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'schedule.csv';
        a.click();
        URL.revokeObjectURL(url);
    }
}

// Global instance
window.flightSchedule = new FlightSchedule();

// Global functions for context menu
function setRole(role) {
    window.flightSchedule.setRole(role);
}

function exportToCSV() {
    window.flightSchedule.exportToCSV();
}

// Hide context menu on outside click
window.addEventListener('click', (e) => {
    const menu = document.getElementById('roleMenu');
    if (menu && !menu.contains(e.target)) {
        menu.style.display = 'none';
    }
});

// Also hide context menu on escape key
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.getElementById('roleMenu').style.display = 'none';
    }
});