// FullCalendar Schedule Management for FLAPS
// Modern replacement for vis-timeline with better performance

const YEAR = new Date().getFullYear();
let calendar = null;
let pilotsData = [];

// Role to color mapping for FullCalendar events
const ROLE_COLORS = {
    'P': { bg: '#1f2937', border: '#374151', text: '#e2e8f0' }, // PIC - Dark gray
    'S': { bg: '#3b82f6', border: '#2563eb', text: '#ffffff' }, // SIC - Blue
    'H': { bg: '#f97316', border: '#ea580c', text: '#ffffff' }, // Cabin Server - Orange
    'V': { bg: '#eab308', border: '#ca8a04', text: '#000000' }, // Vacation - Yellow
    'X': { bg: '#6b7280', border: '#4b5563', text: '#e2e8f0' }, // Off Duty - Gray
    'R': { bg: '#7c3aed', border: '#6d28d9', text: '#ffffff' }, // Recurrent - Purple
    'T': { bg: '#059669', border: '#047857', text: '#ffffff' }, // Training - Green
    'I': { bg: '#10b981', border: '#047857', text: '#ffffff' }  // Incentive - Light Green
};

// Role display names
const ROLE_NAMES = {
    'P': 'PIC',
    'S': 'SIC', 
    'H': 'Cabin Server',
    'V': 'Vacation',
    'X': 'Off Duty',
    'R': 'Recurrent',
    'T': 'Training',
    'I': 'Incentive'
};

// Initialize FullCalendar when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing FullCalendar timeline...');
    loadScheduleData();
});

// Load schedule data from API
async function loadScheduleData() {
    try {
        const response = await fetch('/api/timeline');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Loaded schedule data:', data);
        console.log('First pilot example:', data[0]);
        
        // Validate data structure
        if (!Array.isArray(data)) {
            throw new Error('Expected array of pilots, got: ' + typeof data);
        }
        
        pilotsData = data;
        initializeCalendar();
        updatePerformanceTables();
        
    } catch (error) {
        console.error('Error loading schedule data:', error);
        showError('Failed to load schedule data: ' + error.message);
    }
}

// Initialize FullCalendar with timeline view
function initializeCalendar() {
    const calendarEl = document.getElementById('timeline');
    
    if (!calendarEl) {
        console.error('Timeline container not found!');
        return;
    }
    
    // Check if FullCalendar is loaded
    if (typeof FullCalendar === 'undefined') {
        console.error('FullCalendar library not loaded!');
        showError('FullCalendar library failed to load');
        return;
    }
    
    try {
        // Convert pilots data to FullCalendar resources
        const resources = pilotsData.map(pilot => {
            console.log('Processing pilot:', pilot);
            if (!pilot || !pilot.name) {
                console.error('Invalid pilot data:', pilot);
                return null;
            }
            return {
                id: pilot.id.toString(),
                title: `${pilot.name} (${pilot.crew_role || pilot.role || 'Unknown'})`
            };
        }).filter(Boolean);
        
        // Convert schedule blocks to FullCalendar events
        const events = convertScheduleToEvents();
        
        console.log('Initializing FullCalendar with', events.length, 'events and', resources.length, 'resources');
        
        calendar = new FullCalendar.Calendar(calendarEl, {
            schedulerLicenseKey: 'CC-Attribution-NonCommercial-NoDerivatives',
            initialView: 'resourceTimelineMonth',
            
            headerToolbar: {
                left: 'prev,next today',
                center: 'title', 
                right: 'resourceTimelineDay,resourceTimelineWeek,resourceTimelineMonth'
            },
            
            resources: resources,
            events: events,
            
            // Timeline configuration
            slotDuration: { days: 1 },
            slotMinWidth: 40,
            resourceAreaWidth: 200,
            
            // Date range
            validRange: {
                start: new Date(YEAR, 0, 1),
                end: new Date(YEAR + 1, 0, 1)
            },
            
            // Interactivity
            editable: true,
            selectable: true,
            
            // Event handling
            eventClick: handleEventClick,
            eventDrop: handleEventDrop,
            eventResize: handleEventResize,
            select: handleSelect,
            
            // Rendering
            eventContent: renderEventContent,
            
            // Responsive
            height: 500,
            aspectRatio: 2.5
        });
        
        calendar.render();
        console.log('FullCalendar successfully initialized');
        
    } catch (error) {
        console.error('Error initializing FullCalendar:', error);
        showError('Failed to initialize timeline: ' + error.message);
    }
}

// Convert schedule blocks to FullCalendar events format
function convertScheduleToEvents() {
    const events = [];
    
    pilotsData.forEach(pilot => {
        if (!pilot || !pilot.schedule) {
            console.error('Invalid pilot or schedule data:', pilot);
            return;
        }
        
        const blocks = convertScheduleToBlocks(pilot.schedule);
        
        blocks.forEach((block, index) => {
            const startDate = new Date(YEAR, 0, 1);
            startDate.setDate(startDate.getDate() + block.start);
            
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + block.length);
            
            const roleColor = ROLE_COLORS[block.role] || ROLE_COLORS['X'];
            
            events.push({
                id: `${pilot.id}-${index}`,
                resourceId: pilot.id.toString(),
                title: ROLE_NAMES[block.role] || block.role,
                start: startDate.toISOString().split('T')[0],
                end: endDate.toISOString().split('T')[0],
                backgroundColor: roleColor.bg,
                borderColor: roleColor.border,
                textColor: roleColor.text,
                className: `role-${block.role}`,
                extendedProps: {
                    pilotId: pilot.id,
                    pilotName: pilot.name || 'Unknown',
                    role: block.role,
                    blockIndex: index,
                    duration: block.length
                }
            });
        });
    });
    
    return events;
}

// Convert schedule array to blocks format (same as vis-timeline version)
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

// Custom event rendering for better visual presentation
function renderEventContent(arg) {
    const duration = arg.event.extendedProps.duration;
    const role = arg.event.extendedProps.role;
    
    return {
        html: `
            <div style="
                padding: 2px 6px;
                font-weight: 500;
                font-size: 11px;
                text-overflow: ellipsis;
                overflow: hidden;
                white-space: nowrap;
            ">
                ${arg.event.title} ${duration > 1 ? `(${duration}d)` : ''}
            </div>
        `
    };
}

// Handle event click (selection)
function handleEventClick(info) {
    console.log('Event clicked:', info.event.extendedProps);
    
    // Highlight selected event
    document.querySelectorAll('.fc-event').forEach(el => {
        el.classList.remove('event-selected');
    });
    info.el.classList.add('event-selected');
}

// Handle event drag and drop
async function handleEventDrop(info) {
    console.log('Event dropped:', info);
    
    const event = info.event;
    const pilotId = event.extendedProps.pilotId;
    const newStart = event.start;
    const duration = event.extendedProps.duration;
    
    try {
        // Update the schedule data
        await updateScheduleBlock(pilotId, newStart, duration, event.extendedProps.role);
        console.log('Event move successful');
        
    } catch (error) {
        console.error('Error moving event:', error);
        info.revert(); // Revert the change if update fails
        showError('Failed to update schedule: ' + error.message);
    }
}

// Handle event resize
async function handleEventResize(info) {
    console.log('Event resized:', info);
    
    const event = info.event;
    const pilotId = event.extendedProps.pilotId;
    const start = event.start;
    const end = event.end;
    const newDuration = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    
    try {
        // Update the schedule data
        await updateScheduleBlock(pilotId, start, newDuration, event.extendedProps.role);
        console.log('Event resize successful');
        
    } catch (error) {
        console.error('Error resizing event:', error);
        info.revert(); // Revert the change if update fails
        showError('Failed to update schedule: ' + error.message);
    }
}

// Handle timeline selection for creating new events
function handleSelect(info) {
    console.log('Timeline selected:', info);
    
    const resourceId = info.resource.id;
    const startDate = info.start;
    const endDate = info.end;
    const duration = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    
    // Show role selection dialog
    showRoleSelectionDialog(resourceId, startDate, duration);
}

// Show role selection dialog for new events
function showRoleSelectionDialog(resourceId, startDate, duration) {
    const roles = ['P', 'S', 'H', 'V', 'X', 'R', 'T', 'I'];
    
    const modal = document.createElement('div');
    modal.innerHTML = `
        <div class="modal-backdrop">
            <div class="modal-dialog">
                <h5>Select Role</h5>
                <div class="role-buttons">
                    ${roles.map(role => `
                        <button class="role-btn" data-role="${role}" style="
                            background: ${ROLE_COLORS[role].bg};
                            color: ${ROLE_COLORS[role].text};
                            border: 1px solid ${ROLE_COLORS[role].border};
                        ">
                            ${ROLE_NAMES[role]}
                        </button>
                    `).join('')}
                </div>
                <div class="modal-actions">
                    <button class="btn-cancel">Cancel</button>
                </div>
            </div>
        </div>
    `;
    
    // Add modal styles
    modal.querySelector('.modal-backdrop').style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0,0,0,0.8); z-index: 10000;
        display: flex; align-items: center; justify-content: center;
    `;
    
    modal.querySelector('.modal-dialog').style.cssText = `
        background: var(--glass-bg); border: 1px solid var(--glass-border);
        border-radius: 16px; padding: 2rem; backdrop-filter: blur(20px);
        max-width: 400px; width: 90%;
    `;
    
    modal.querySelector('.role-buttons').style.cssText = `
        display: grid; grid-template-columns: repeat(4, 1fr);
        gap: 0.5rem; margin: 1rem 0;
    `;
    
    modal.querySelectorAll('.role-btn').forEach(btn => {
        btn.style.cssText += `
            padding: 0.5rem; border-radius: 8px; cursor: pointer;
            font-weight: 500; transition: all 0.2s ease;
        `;
        
        btn.addEventListener('click', async () => {
            const role = btn.dataset.role;
            try {
                await createScheduleBlock(resourceId, startDate, duration, role);
                document.body.removeChild(modal);
                calendar.refetchEvents(); // Refresh events
            } catch (error) {
                console.error('Error creating event:', error);
                showError('Failed to create schedule block: ' + error.message);
            }
        });
    });
    
    modal.querySelector('.btn-cancel').addEventListener('click', () => {
        document.body.removeChild(modal);
    });
    
    document.body.appendChild(modal);
}

// API functions for updating schedule data
async function updateScheduleBlock(pilotId, startDate, duration, role) {
    const dayOfYear = Math.floor((startDate - new Date(YEAR, 0, 1)) / (1000 * 60 * 60 * 24));
    
    const response = await fetch('/api/update_schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            pilot_id: pilotId,
            start_day: dayOfYear,
            duration: duration,
            role: role
        })
    });
    
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.json();
}

async function createScheduleBlock(resourceId, startDate, duration, role) {
    const pilotId = parseInt(resourceId);
    const dayOfYear = Math.floor((startDate - new Date(YEAR, 0, 1)) / (1000 * 60 * 60 * 24));
    
    const response = await fetch('/api/create_schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            pilot_id: pilotId,
            start_day: dayOfYear,
            duration: duration,
            role: role
        })
    });
    
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.json();
}

// Update performance tables (reuse existing logic)
function updatePerformanceTables() {
    updateCrewPerformanceTable();
    updatePTOBalanceTable();
}

// Crew performance table update (from original code)
function updateCrewPerformanceTable() {
    const tableBody = document.querySelector('#crewPerformanceTable tbody');
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    pilotsData.forEach(pilot => {
        const stats = calculatePilotStats(pilot.schedule);
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${pilot.name}</td>
            <td>${pilot.role}</td>
            <td><span class="badge badge-success">${stats.activeDays}</span></td>
            <td><span class="badge badge-warning">${stats.offDays}</span></td>
            <td><span class="badge badge-info">${stats.vacationDays}</span></td>
            <td><span class="badge ${getStatusBadgeClass(stats.status)}">${stats.status}</span></td>
        `;
        tableBody.appendChild(row);
    });
}

// PTO balance table update (from original code)
function updatePTOBalanceTable() {
    const tableBody = document.querySelector('#ptoBalanceTable tbody');
    if (!tableBody) return;
    
    tableBody.innerHTML = '';
    
    pilotsData.forEach(pilot => {
        const ptoStats = calculatePTOStats(pilot.schedule);
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${pilot.name}</td>
            <td>${ptoStats.allocated}</td>
            <td><span class="badge badge-warning">${ptoStats.used}</span></td>
            <td><span class="badge badge-success">${ptoStats.available}</span></td>
            <td>
                <div style="background: #374151; border-radius: 8px; overflow: hidden; height: 8px;">
                    <div style="background: #f59e0b; height: 100%; width: ${ptoStats.usagePercent}%; transition: width 0.3s ease;"></div>
                </div>
                <small style="color: #9ca3af;">${ptoStats.usagePercent}%</small>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

// Helper functions (reuse from original code)
function calculatePilotStats(schedule) {
    let activeDays = 0;
    let offDays = 0;
    let vacationDays = 0;
    
    schedule.forEach(duty => {
        if (duty === 'P' || duty === 'S' || duty === 'H' || duty === 'T' || duty === 'R' || duty === 'I') {
            activeDays++;
        } else if (duty === 'X' || duty === '') {
            offDays++;
        } else if (duty === 'V') {
            vacationDays++;
        }
    });
    
    const totalScheduledDays = activeDays + offDays + vacationDays;
    let status = 'Available';
    
    if (activeDays > 200) status = 'Overworked';
    else if (activeDays < 100) status = 'Underutilized';
    else if (vacationDays > 30) status = 'On Leave';
    
    return { activeDays, offDays, vacationDays, status };
}

function calculatePTOStats(schedule) {
    const allocated = 25; // Standard PTO allocation
    const used = schedule.filter(duty => duty === 'V').length;
    const available = Math.max(0, allocated - used);
    const usagePercent = Math.round((used / allocated) * 100);
    
    return { allocated, used, available, usagePercent };
}

function getStatusBadgeClass(status) {
    switch (status) {
        case 'Available': return 'badge-success';
        case 'Overworked': return 'badge-danger';
        case 'Underutilized': return 'badge-warning';
        case 'On Leave': return 'badge-info';
        default: return 'badge-secondary';
    }
}

// Error handling
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-notification';
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        if (errorDiv.parentNode) {
            errorDiv.parentNode.removeChild(errorDiv);
        }
    }, 5000);
}

// Add CSS for selected events and modal
const additionalStyles = `
    <style>
        .event-selected {
            box-shadow: 0 0 0 2px #60a5fa !important;
            z-index: 999 !important;
        }
        
        .fc-event {
            transition: all 0.2s ease;
            cursor: pointer;
        }
        
        .fc-event:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
        }
        
        .modal-dialog h5 {
            color: #e2e8f0;
            margin-bottom: 1rem;
            text-align: center;
        }
        
        .modal-actions {
            display: flex;
            justify-content: center;
            gap: 1rem;
            margin-top: 1rem;
        }
        
        .btn-cancel {
            background: var(--glass-bg);
            border: 1px solid var(--glass-border);
            color: #e2e8f0;
            padding: 0.5rem 1rem;
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .btn-cancel:hover {
            background: rgba(255, 255, 255, 0.1);
            border-color: #60a5fa;
        }
    </style>
`;

document.head.insertAdjacentHTML('beforeend', additionalStyles);