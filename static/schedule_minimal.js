// Minimal Interactive Schedule - Clean Implementation
let pilots = [];
let visibleDays = 31;
let pxPerDay = 40;

// Sample data for immediate testing
function initSampleData() {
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

// Role styling function
function getBarStyles(role) {
    const styles = {
        position: 'absolute',
        height: '28px',
        top: '6px',
        borderRadius: '4px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        fontWeight: 'bold',
        fontSize: '0.8rem',
        cursor: 'grab',
        zIndex: '5'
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

    // Calculate pixel per day based on container
    const container = document.querySelector('.scroll-container');
    if (container) {
        pxPerDay = Math.max(30, Math.floor((container.clientWidth - 120) / visibleDays));
    }

    // Build header
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    
    // Pilot column header
    const pilotHeader = document.createElement('th');
    pilotHeader.textContent = 'Pilot';
    pilotHeader.style.cssText = 'width: 120px; position: sticky; left: 0; background: var(--glass-bg); z-index: 10;';
    headerRow.appendChild(pilotHeader);
    
    // Date headers
    for (let i = 0; i < visibleDays; i++) {
        const date = new Date();
        date.setDate(date.getDate() + i);
        const dayStr = date.toLocaleDateString('en-US', {month: 'numeric', day: 'numeric'});
        const weekday = date.toLocaleDateString('en-US', {weekday: 'short'});
        
        const th = document.createElement('th');
        th.innerHTML = `${dayStr}<br>${weekday}`;
        th.style.cssText = `width: ${pxPerDay}px; font-size: 0.8em;`;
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
        nameCell.style.width = '120px';
        nameCell.style.position = 'sticky';
        nameCell.style.left = '0';
        nameCell.style.background = 'var(--glass-bg)';
        nameCell.style.fontWeight = 'bold';
        nameCell.style.zIndex = '10';
        row.appendChild(nameCell);
        
        // Schedule container cell
        const scheduleCell = document.createElement('td');
        scheduleCell.colSpan = visibleDays;
        scheduleCell.style.position = 'relative';
        scheduleCell.style.height = '40px';
        scheduleCell.style.width = `${visibleDays * pxPerDay}px`;
        
        // Add blocks
        if (pilot.blocks) {
            pilot.blocks.forEach(block => {
                const bar = document.createElement('div');
                bar.className = 'schedule-bar';
                bar.textContent = block.role;
                bar.dataset.pilot = pilot.id;
                bar.dataset.role = block.role;
                
                // Position and size
                bar.style.left = `${block.start * pxPerDay}px`;
                bar.style.width = `${block.length * pxPerDay}px`;
                
                // Apply role-based styling
                applyStyles(bar, getBarStyles(block.role));
                
                scheduleCell.appendChild(bar);
            });
        }
        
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

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('Minimal schedule initializing...');
    
    // Start with sample data immediately
    initSampleData();
    renderSchedule(); // Critical: Call renderSchedule to draw the table
    setViewWindow(31);
    
    // Hook up view buttons
    const view1monthBtn = document.getElementById('view-1month');
    const view2monthsBtn = document.getElementById('view-2months');
    const viewQuarterBtn = document.getElementById('view-quarter');
    
    if (view1monthBtn) view1monthBtn.addEventListener('click', () => setViewWindow(31));
    if (view2monthsBtn) view2monthsBtn.addEventListener('click', () => setViewWindow(62));
    if (viewQuarterBtn) viewQuarterBtn.addEventListener('click', () => setViewWindow(92));
    
    console.log('View buttons hooked up');
    
    // Try to load real data after a delay
    setTimeout(loadScheduleData, 1000);
});