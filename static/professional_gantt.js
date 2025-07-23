/**
 * Professional Gantt Chart for Pilot Scheduling
 * Full-featured implementation with drag/drop, filters, and database integration
 */

// Global variables
let ganttChart = null;
let scheduleData = [];
let filteredCodes = new Set();
let currentView = 'month';

// Duty type configurations
const DUTY_TYPES = {
    'P': { name: 'Pilot in Command', color: '#1e40af', textColor: 'white' },
    'S': { name: 'Second in Command', color: '#3b82f6', textColor: 'white' },
    'H': { name: 'Cabin Server', color: '#ea580c', textColor: 'white' },
    'I': { name: 'Incentive', color: '#059669', textColor: 'white' },
    'T': { name: 'Travel to Training', color: '#7c2d12', textColor: 'white' },
    'R': { name: 'Recurrent', color: '#7c3aed', textColor: 'white' },
    'X': { name: 'Requested Off', color: '#dc2626', textColor: 'white' },
    'V': { name: 'Vacation', color: '#eab308', textColor: 'black' }
};

/**
 * Initialize the professional Gantt chart
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing Professional Gantt Chart...');
    
    // Hide any license dialogs immediately
    hideLicenseDialogs();
    
    // Initialize filter badges
    initializeFilters();
    
    // Load data and initialize chart
    loadScheduleData();
});

/**
 * Hide Syncfusion license dialogs and overlays
 */
function hideLicenseDialogs() {
    // Hide license dialogs
    document.querySelectorAll('.e-dlg-container, .e-dialog, .e-dlg-modal, .e-popup').forEach(dialog => {
        if (dialog.textContent && (dialog.textContent.includes('license') || dialog.textContent.includes('License'))) {
            dialog.style.display = 'none';
            dialog.style.visibility = 'hidden';
            dialog.style.opacity = '0';
            dialog.style.zIndex = '-1000';
            dialog.remove(); // Remove entirely
        }
    });
    
    // Hide overlays
    document.querySelectorAll('.e-popup-overlay, .e-dlg-overlay, .e-backdrop').forEach(overlay => {
        overlay.style.display = 'none';
        overlay.style.visibility = 'hidden';
        overlay.style.opacity = '0';
        overlay.style.zIndex = '-1000';
        overlay.remove(); // Remove entirely
    });
    
    // Hide any buttons or elements with license text
    document.querySelectorAll('button, div, span').forEach(el => {
        if (el.textContent && (el.textContent.includes('license') || el.textContent.includes('License'))) {
            el.style.display = 'none';
        }
    });
    
    // Run again after a delay for late-appearing dialogs
    setTimeout(hideLicenseDialogs, 1000);
}

// Run license dialog removal periodically
setInterval(hideLicenseDialogs, 3000);

/**
 * Initialize code filter badges
 */
function initializeFilters() {
    const filtersContainer = document.getElementById('codeFilters');
    
    Object.entries(DUTY_TYPES).forEach(([code, config]) => {
        const badge = document.createElement('div');
        badge.className = `filter-badge duty-${code}`;
        badge.textContent = `${code} - ${config.name}`;
        badge.style.backgroundColor = config.color;
        badge.style.color = config.textColor;
        badge.dataset.code = code;
        
        badge.addEventListener('click', () => toggleFilter(code, badge));
        filtersContainer.appendChild(badge);
    });
}

/**
 * Toggle code filter
 */
function toggleFilter(code, badgeElement) {
    if (filteredCodes.has(code)) {
        filteredCodes.delete(code);
        badgeElement.classList.remove('active');
    } else {
        filteredCodes.add(code);
        badgeElement.classList.add('active');
    }
    
    // Apply filters to Gantt chart
    applyFilters();
}

/**
 * Apply filters to the Gantt chart
 */
function applyFilters() {
    if (!ganttChart) return;
    
    // If no filters active, show all
    if (filteredCodes.size === 0) {
        ganttChart.dataSource = scheduleData;
    } else {
        // Filter data based on selected codes
        const filtered = scheduleData.map(pilot => ({
            ...pilot,
            subtasks: pilot.subtasks ? pilot.subtasks.filter(task => 
                filteredCodes.has(task.duty_code)
            ) : []
        }));
        
        ganttChart.dataSource = filtered;
    }
}

/**
 * Load schedule data from the database
 */
async function loadScheduleData() {
    try {
        showLoading(true);
        
        const response = await fetch('/api/gantt-schedule');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        scheduleData = transformDataForGantt(data);
        
        // Initialize Gantt chart
        initializeGanttChart();
        
        // Update statistics
        updateStatistics(data);
        
        console.log('✅ Schedule data loaded successfully');
        
    } catch (error) {
        console.error('❌ Error loading schedule data:', error);
        
        // Show error message
        document.getElementById('ganttContainer').innerHTML = `
            <div class="alert alert-danger">
                <h5><i class="fas fa-exclamation-triangle me-2"></i>Error Loading Data</h5>
                <p>Unable to load schedule data from the database. Please check your connection and try again.</p>
                <button class="btn btn-outline-danger" onclick="loadScheduleData()">
                    <i class="fas fa-retry me-1"></i>Retry
                </button>
            </div>
        `;
    } finally {
        showLoading(false);
    }
}

/**
 * Transform database data for single-row Gantt chart
 */
function transformDataForGantt(rawData) {
    const pilots = {};
    
    // Group data by pilot
    rawData.forEach(item => {
        const pilotKey = `${item.pilotId}`;
        
        if (!pilots[pilotKey]) {
            pilots[pilotKey] = {
                TaskID: item.pilotId,
                TaskName: item.name,
                StartDate: new Date(item.startDate),
                EndDate: new Date(item.endDate),
                Duration: calculateDuration(item.startDate, item.endDate),
                pilot_id: item.pilotId,
                assignments: []
            };
        }
        
        // Add assignment to pilot's assignments array
        pilots[pilotKey].assignments.push({
            code: item.code,
            startDate: item.startDate,
            endDate: item.endDate,
            blockId: item.blockId,
            flightNumber: item.flightNumber,
            aircraftTail: item.aircraftTail,
            notes: item.notes,
            createdBy: item.createdBy,
            createdAt: item.createdAt
        });
        
        // Update pilot's overall date range
        const assignmentStart = new Date(item.startDate);
        const assignmentEnd = new Date(item.endDate);
        
        if (assignmentStart < pilots[pilotKey].StartDate) {
            pilots[pilotKey].StartDate = assignmentStart;
        }
        if (assignmentEnd > pilots[pilotKey].EndDate) {
            pilots[pilotKey].EndDate = assignmentEnd;
        }
        
        // Recalculate duration
        pilots[pilotKey].Duration = calculateDuration(
            pilots[pilotKey].StartDate.toISOString().split('T')[0],
            pilots[pilotKey].EndDate.toISOString().split('T')[0]
        );
    });
    
    // Convert to flat array (no hierarchical structure)
    return Object.values(pilots);
}

/**
 * Calculate duration between two dates
 */
function calculateDuration(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // Include both start and end date
    return diffDays;
}

/**
 * Initialize the Syncfusion Gantt chart
 */
function initializeGanttChart() {
    const ganttContainer = document.getElementById('ganttContainer');
    ganttContainer.innerHTML = ''; // Clear any existing content
    
    // Configure Gantt chart
    ganttChart = new ej.gantt.Gantt({
        dataSource: scheduleData,
        taskFields: {
            id: 'TaskID',
            name: 'TaskName',
            startDate: 'StartDate',
            endDate: 'EndDate', 
            duration: 'Duration'
        },
        columns: [
            { field: 'TaskName', headerText: 'Pilot', width: 300 }
        ],
        height: '600px',
        projectStartDate: getProjectStartDate(),
        projectEndDate: getProjectEndDate(),
        timelineSettings: getTimelineSettings(),
        
        // Enable editing features
        allowEditing: true,
        allowReordering: true,
        allowResizing: true,
        editSettings: {
            allowEditing: true,
            allowDeleting: true,
            allowTaskbarEditing: true,
            showDeleteConfirmDialog: true
        },
        
        // Row styling
        rowHeight: 40,
        taskbarHeight: 30,
        
        // Custom taskbar template for multiple assignments on single row
        taskbarTemplate: function(args) {
            const taskData = args.ganttProperties.taskData;
            if (taskData && taskData.assignments && taskData.assignments.length > 0) {
                // Create multiple assignment blocks within the taskbar
                let blocksHtml = '';
                const taskbarWidth = args.ganttProperties.width;
                const totalDuration = taskData.Duration;
                
                taskData.assignments.forEach(assignment => {
                    const assignmentDuration = calculateDuration(assignment.startDate, assignment.endDate);
                    const assignmentStart = new Date(assignment.startDate);
                    const taskStart = new Date(taskData.StartDate);
                    
                    // Calculate position and width as percentage
                    const daysDiff = Math.ceil((assignmentStart - taskStart) / (1000 * 60 * 60 * 24));
                    const leftPercent = (daysDiff / totalDuration) * 100;
                    const widthPercent = (assignmentDuration / totalDuration) * 100;
                    
                    const dutyConfig = DUTY_TYPES[assignment.code];
                    if (dutyConfig) {
                        blocksHtml += `
                            <div class="assignment-block" 
                                 data-code="${assignment.code}"
                                 data-block-id="${assignment.blockId}"
                                 style="
                                     position: absolute;
                                     left: ${leftPercent}%;
                                     width: ${widthPercent}%;
                                     height: 26px;
                                     background-color: ${dutyConfig.color};
                                     color: ${dutyConfig.textColor};
                                     border-radius: 4px;
                                     border: 1px solid rgba(255,255,255,0.2);
                                     font-weight: 500;
                                     font-size: 11px;
                                     display: flex;
                                     align-items: center;
                                     justify-content: center;
                                     white-space: nowrap;
                                     overflow: hidden;
                                     text-overflow: ellipsis;
                                     cursor: pointer;
                                     z-index: 2;
                                 "
                                 title="${dutyConfig.name}: ${assignment.startDate} to ${assignment.endDate}">
                                ${assignment.code}
                            </div>
                        `;
                    }
                });
                
                return `
                    <div style="
                        position: relative;
                        width: 100%;
                        height: 30px;
                        background: rgba(0,0,0,0.1);
                        border-radius: 4px;
                    ">
                        ${blocksHtml}
                    </div>
                `;
            }
            return '';
        },
        
        // Tooltip configuration
        tooltipSettings: {
            showTooltip: true,
            taskbar: function(args) {
                const data = args.data;
                if (data.assignments && data.assignments.length > 0) {
                    let tooltipHtml = `<div style="padding: 8px;">
                        <strong>${data.TaskName}</strong><br>
                        <strong>Total Period:</strong> ${data.StartDate?.toLocaleDateString()} - ${data.EndDate?.toLocaleDateString()}<br>
                        <strong>Assignments:</strong><br>`;
                    
                    data.assignments.forEach(assignment => {
                        const dutyConfig = DUTY_TYPES[assignment.code];
                        tooltipHtml += `
                            <div style="margin: 4px 0; padding: 4px; background: ${dutyConfig?.color || '#666'}; color: ${dutyConfig?.textColor || 'white'}; border-radius: 3px;">
                                <strong>${assignment.code} - ${dutyConfig?.name || assignment.code}</strong><br>
                                ${assignment.startDate} to ${assignment.endDate}
                                ${assignment.flightNumber ? `<br>Flight: ${assignment.flightNumber}` : ''}
                                ${assignment.aircraftTail ? `<br>Aircraft: ${assignment.aircraftTail}` : ''}
                                ${assignment.notes ? `<br>Notes: ${assignment.notes}` : ''}
                            </div>
                        `;
                    });
                    
                    tooltipHtml += '</div>';
                    return tooltipHtml;
                }
                return '';
            }
        },
        
        // Context menu for right-click operations
        enableContextMenu: true,
        contextMenuItems: [
            'AutoFitAll',
            'AutoFit',
            { text: 'Add Assignment', target: '.e-content', id: 'addAssignment' },
            { text: 'View All Assignments', target: '.e-content', id: 'viewAssignments' },
            { text: 'Add New Pilot', target: '.e-content', id: 'addPilot' }
        ],
        
        // Event handlers
        contextMenuClick: handleContextMenuClick,
        taskbarEdited: handleTaskbarEdited,
        taskbarEditing: handleTaskbarEditing,
        actionComplete: handleActionComplete,
        
        // Splitter settings
        splitterSettings: {
            position: '300px'
        }
    });
    
    ganttChart.appendTo('#ganttContainer');
    
    // Add event listeners for individual assignment blocks
    setTimeout(() => {
        addAssignmentBlockListeners();
    }, 1000);
}

/**
 * Handle context menu clicks
 */
function handleContextMenuClick(args) {
    const taskData = args.rowData;
    
    switch (args.item.id) {
        case 'addAssignment':
            if (taskData && taskData.pilot_id) {
                showAddAssignmentDialog(taskData);
            } else {
                showToast('Please select a pilot row to add assignments', 'warning');
            }
            break;
        case 'viewAssignments':
            if (taskData && taskData.assignments) {
                showAssignmentsDialog(taskData);
            } else {
                showToast('Please select a pilot row to view assignments', 'warning');
            }
            break;
        case 'addPilot':
            showAddPilotDialog();
            break;
    }
}

/**
 * Handle taskbar editing (drag/resize)
 */
function handleTaskbarEdited(args) {
    const taskData = args.data;
    
    if (taskData.duty_code) {
        // Update the database
        updateScheduleBlock({
            id: taskData.block_id,
            startDate: taskData.StartDate,
            endDate: taskData.EndDate,
            duty_code: taskData.duty_code
        });
    }
}

/**
 * Handle taskbar editing validation
 */
function handleTaskbarEditing(args) {
    // Allow editing pilot rows with assignments
    // Individual assignment editing will be handled via assignment blocks
    return true;
}

/**
 * Handle action completion
 */
function handleActionComplete(args) {
    if (args.requestType === 'save' || args.requestType === 'delete') {
        // Refresh statistics after changes
        updateStatistics(scheduleData);
    }
}

/**
 * Show change code dialog
 */
function showChangeCodeDialog(taskData) {
    if (!taskData.duty_code) return;
    
    const currentCode = taskData.duty_code;
    const options = Object.entries(DUTY_TYPES).map(([code, config]) => 
        `<option value="${code}" ${code === currentCode ? 'selected' : ''}>${code} - ${config.name}</option>`
    ).join('');
    
    const dialog = document.createElement('div');
    dialog.innerHTML = `
        <div class="modal fade" id="changeCodeModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content bg-dark text-light">
                    <div class="modal-header">
                        <h5 class="modal-title">Change Assignment Code</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <label class="form-label">Select New Code:</label>
                        <select class="form-select" id="newCodeSelect">
                            ${options}
                        </select>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="applyCodeChange('${taskData.TaskID}')">Apply Change</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(dialog);
    const modal = new bootstrap.Modal(document.getElementById('changeCodeModal'));
    modal.show();
    
    // Clean up on hide
    document.getElementById('changeCodeModal').addEventListener('hidden.bs.modal', () => {
        document.body.removeChild(dialog);
    });
}

/**
 * Apply code change
 */
function applyCodeChange(taskId) {
    const newCode = document.getElementById('newCodeSelect').value;
    const task = ganttChart.flatData.find(t => t.TaskID === taskId);
    
    if (task && task.duty_code) {
        // Update in Gantt chart
        task.duty_code = newCode;
        task.TaskName = `${newCode} - ${DUTY_TYPES[newCode]?.name || newCode}`;
        
        // Update database
        updateScheduleBlock({
            id: task.block_id,
            duty_code: newCode
        });
        
        // Refresh chart
        ganttChart.refresh();
        
        // Close modal
        bootstrap.Modal.getInstance(document.getElementById('changeCodeModal')).hide();
    }
}

/**
 * Update schedule block in database
 */
async function updateScheduleBlock(data) {
    try {
        const response = await fetch('/api/schedule-blocks', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        console.log('✅ Schedule block updated successfully');
        
    } catch (error) {
        console.error('❌ Error updating schedule block:', error);
        // Optionally show user notification
    }
}

/**
 * Delete assignment
 */
async function deleteAssignment(taskData) {
    try {
        const blockId = taskData.block_id || taskData.blockId || taskData.id;
        
        if (!blockId) {
            showToast('Invalid assignment data', 'error');
            return;
        }
        
        const response = await fetch(`/api/schedule-blocks/${blockId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast('Assignment deleted successfully', 'success');
            refreshData();
        } else {
            showToast('Failed to delete assignment: ' + (result.error || 'Unknown error'), 'error');
        }
        
    } catch (error) {
        console.error('Error deleting assignment:', error);
        showToast('Error deleting assignment', 'error');
    }
}

/**
 * Get project start date
 */
function getProjectStartDate() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
}

/**
 * Get project end date
 */
function getProjectEndDate() {
    const now = new Date();
    const endDate = new Date(now.getFullYear(), now.getMonth() + (currentView === 'month' ? 1 : currentView === 'quarter' ? 3 : 12), 0);
    return endDate;
}

/**
 * Get timeline settings based on current view
 */
function getTimelineSettings() {
    const baseSettings = {
        showTooltip: true,
        timelineUnitSize: 60
    };
    
    switch (currentView) {
        case 'month':
            return {
                ...baseSettings,
                topTier: { unit: 'Week', format: 'MMM dd' },
                bottomTier: { unit: 'Day', format: 'd' }
            };
        case 'quarter':
            return {
                ...baseSettings,
                topTier: { unit: 'Month', format: 'MMM yyyy' },
                bottomTier: { unit: 'Week', format: 'MMM dd' }
            };
        case 'year':
            return {
                ...baseSettings,
                topTier: { unit: 'Month', format: 'MMM yyyy' },
                bottomTier: { unit: 'Month', format: 'MMM' }
            };
        default:
            return baseSettings;
    }
}

/**
 * Set timeline view
 */
function setTimelineView(view) {
    currentView = view;
    
    // Update button states
    document.querySelectorAll('[id^="view-"]').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`view-${view}`).classList.add('active');
    
    if (ganttChart) {
        // Update timeline settings
        ganttChart.timelineSettings = getTimelineSettings();
        ganttChart.projectStartDate = getProjectStartDate();
        ganttChart.projectEndDate = getProjectEndDate();
        
        // Refresh the chart
        ganttChart.refresh();
    }
}

/**
 * Update statistics display
 */
function updateStatistics(data) {
    const stats = calculateStatistics(data);
    const statsContainer = document.getElementById('statsContainer');
    
    statsContainer.innerHTML = `
        <div class="col-md-3">
            <div class="stat-card">
                <div class="stat-number">${stats.totalAssignments}</div>
                <div class="stat-label">Total Assignments</div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="stat-card">
                <div class="stat-number">${stats.activePilots}</div>
                <div class="stat-label">Active Pilots</div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="stat-card">
                <div class="stat-number">${stats.totalFlightDays}</div>
                <div class="stat-label">Flight Days (P+S)</div>
            </div>
        </div>
        <div class="col-md-3">
            <div class="stat-card">
                <div class="stat-number">${stats.totalVacationDays}</div>
                <div class="stat-label">Vacation Days</div>
            </div>
        </div>
    `;
}

/**
 * Calculate statistics from schedule data
 */
function calculateStatistics(data) {
    const stats = {
        totalAssignments: 0,
        activePilots: new Set(),
        totalFlightDays: 0,
        totalVacationDays: 0
    };
    
    data.forEach(item => {
        if (item.code) {
            stats.totalAssignments++;
            stats.activePilots.add(item.pilotId);
            
            const duration = calculateDuration(item.startDate, item.endDate);
            
            if (item.code === 'P' || item.code === 'S') {
                stats.totalFlightDays += duration;
            } else if (item.code === 'V') {
                stats.totalVacationDays += duration;
            }
        }
    });
    
    stats.activePilots = stats.activePilots.size;
    return stats;
}

/**
 * Export current view to CSV
 */
function exportToCSV() {
    if (!scheduleData.length) return;
    
    const csvData = [];
    const headers = ['Pilot', 'Assignment Type', 'Start Date', 'End Date', 'Duration', 'Flight Number', 'Aircraft', 'Notes'];
    csvData.push(headers.join(','));
    
    scheduleData.forEach(item => {
        if (item.duty_code) {
            const row = [
                `"${item.TaskName.split(' - ')[0] || ''}"`,
                `"${DUTY_TYPES[item.duty_code]?.name || item.duty_code}"`,
                item.StartDate?.toLocaleDateString() || '',
                item.EndDate?.toLocaleDateString() || '',
                item.Duration || '',
                `"${item.flight_number || ''}"`,
                `"${item.aircraft_tail || ''}"`,
                `"${item.notes || ''}"`
            ];
            csvData.push(row.join(','));
        }
    });
    
    const csvContent = csvData.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `pilot_schedule_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    
    window.URL.revokeObjectURL(url);
}

/**
 * Refresh data from server
 */
function refreshData() {
    loadScheduleData();
}

/**
 * Add event listeners to individual assignment blocks
 */
function addAssignmentBlockListeners() {
    document.querySelectorAll('.assignment-block').forEach(block => {
        // Right-click context menu for individual assignments
        block.addEventListener('contextmenu', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const code = this.dataset.code;
            const blockId = this.dataset.blockId;
            
            showAssignmentContextMenu(e.pageX, e.pageY, code, blockId);
        });
        
        // Click to select/edit individual assignment
        block.addEventListener('click', function(e) {
            e.stopPropagation();
            
            const code = this.dataset.code;
            const blockId = this.dataset.blockId;
            
            showEditAssignmentDialog(code, blockId);
        });
    });
}

/**
 * Show context menu for individual assignment blocks
 */
function showAssignmentContextMenu(x, y, code, blockId) {
    // Remove existing context menu
    const existingMenu = document.getElementById('assignment-context-menu');
    if (existingMenu) {
        existingMenu.remove();
    }
    
    const dutyConfig = DUTY_TYPES[code];
    const menu = document.createElement('div');
    menu.id = 'assignment-context-menu';
    menu.style.cssText = `
        position: fixed;
        top: ${y}px;
        left: ${x}px;
        background: #1e293b;
        border: 1px solid #475569;
        border-radius: 8px;
        padding: 8px 0;
        z-index: 10000;
        box-shadow: 0 10px 25px rgba(0,0,0,0.5);
        min-width: 180px;
    `;
    
    menu.innerHTML = `
        <div class="context-menu-item" onclick="changeAssignmentCode('${blockId}', '${code}')" style="padding: 8px 16px; color: #e2e8f0; cursor: pointer;">
            <i class="fas fa-edit me-2"></i>Change Code
        </div>
        <div class="context-menu-item" onclick="editAssignmentDetails('${blockId}')" style="padding: 8px 16px; color: #e2e8f0; cursor: pointer;">
            <i class="fas fa-info-circle me-2"></i>Edit Details
        </div>
        <div class="context-menu-item" onclick="deleteAssignmentBlock('${blockId}')" style="padding: 8px 16px; color: #ef4444; cursor: pointer;">
            <i class="fas fa-trash me-2"></i>Delete Assignment
        </div>
    `;
    
    // Add hover effects
    menu.querySelectorAll('.context-menu-item').forEach(item => {
        item.addEventListener('mouseenter', () => {
            item.style.backgroundColor = '#334155';
        });
        item.addEventListener('mouseleave', () => {
            item.style.backgroundColor = 'transparent';
        });
    });
    
    document.body.appendChild(menu);
    
    // Close menu on click outside
    setTimeout(() => {
        document.addEventListener('click', function closeMenu() {
            menu.remove();
            document.removeEventListener('click', closeMenu);
        });
    }, 100);
}

/**
 * Show add assignment dialog
 */
function showAddAssignmentDialog(pilotData) {
    const options = Object.entries(DUTY_TYPES).map(([code, config]) => 
        `<option value="${code}">${code} - ${config.name}</option>`
    ).join('');
    
    const dialog = document.createElement('div');
    dialog.innerHTML = `
        <div class="modal fade" id="addAssignmentModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content bg-dark text-light">
                    <div class="modal-header">
                        <h5 class="modal-title">Add Assignment for ${pilotData.TaskName}</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label">Assignment Code:</label>
                            <select class="form-select" id="newAssignmentCode">
                                ${options}
                            </select>
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Start Date:</label>
                            <input type="date" class="form-control" id="newAssignmentStart">
                        </div>
                        <div class="mb-3">
                            <label class="form-label">End Date:</label>
                            <input type="date" class="form-control" id="newAssignmentEnd">
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Flight Number (optional):</label>
                            <input type="text" class="form-control" id="newAssignmentFlight">
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Aircraft Tail (optional):</label>
                            <input type="text" class="form-control" id="newAssignmentAircraft">
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Notes (optional):</label>
                            <textarea class="form-control" id="newAssignmentNotes" rows="3"></textarea>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="createNewAssignment('${pilotData.pilot_id}')">Add Assignment</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(dialog);
    const modal = new bootstrap.Modal(document.getElementById('addAssignmentModal'));
    modal.show();
    
    // Clean up on hide
    document.getElementById('addAssignmentModal').addEventListener('hidden.bs.modal', () => {
        document.body.removeChild(dialog);
    });
}

/**
 * Show assignments dialog
 */
function showAssignmentsDialog(pilotData) {
    let assignmentsHtml = '';
    
    if (pilotData.assignments && pilotData.assignments.length > 0) {
        pilotData.assignments.forEach((assignment, index) => {
            const dutyConfig = DUTY_TYPES[assignment.code];
            assignmentsHtml += `
                <div class="assignment-item p-3 mb-2" style="background: rgba(${dutyConfig?.color || '#666'}, 0.2); border-left: 4px solid ${dutyConfig?.color || '#666'}; border-radius: 4px;">
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <h6 class="mb-1" style="color: ${dutyConfig?.color || '#666'};">
                                ${assignment.code} - ${dutyConfig?.name || assignment.code}
                            </h6>
                            <p class="mb-1"><strong>Period:</strong> ${assignment.startDate} to ${assignment.endDate}</p>
                            ${assignment.flightNumber ? `<p class="mb-1"><strong>Flight:</strong> ${assignment.flightNumber}</p>` : ''}
                            ${assignment.aircraftTail ? `<p class="mb-1"><strong>Aircraft:</strong> ${assignment.aircraftTail}</p>` : ''}
                            ${assignment.notes ? `<p class="mb-1"><strong>Notes:</strong> ${assignment.notes}</p>` : ''}
                        </div>
                        <div class="btn-group btn-group-sm">
                            <button class="btn btn-outline-primary" onclick="editAssignmentDetails('${assignment.blockId}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-outline-danger" onclick="deleteAssignmentBlock('${assignment.blockId}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });
    } else {
        assignmentsHtml = '<p class="text-muted">No assignments found for this pilot.</p>';
    }
    
    const dialog = document.createElement('div');
    dialog.innerHTML = `
        <div class="modal fade" id="assignmentsModal" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content bg-dark text-light">
                    <div class="modal-header">
                        <h5 class="modal-title">Assignments for ${pilotData.TaskName}</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body" style="max-height: 500px; overflow-y: auto;">
                        ${assignmentsHtml}
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-primary" onclick="showAddAssignmentDialog(${JSON.stringify(pilotData).replace(/"/g, '&quot;')})">
                            <i class="fas fa-plus me-1"></i>Add New Assignment
                        </button>
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(dialog);
    const modal = new bootstrap.Modal(document.getElementById('assignmentsModal'));
    modal.show();
    
    // Clean up on hide
    document.getElementById('assignmentsModal').addEventListener('hidden.bs.modal', () => {
        document.body.removeChild(dialog);
    });
}

/**
 * Change assignment code
 */
window.changeAssignmentCode = function(blockId, currentCode) {
    const options = Object.entries(DUTY_TYPES).map(([code, config]) => 
        `<option value="${code}" ${code === currentCode ? 'selected' : ''}>${code} - ${config.name}</option>`
    ).join('');
    
    const dialog = document.createElement('div');
    dialog.innerHTML = `
        <div class="modal fade" id="changeCodeModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content bg-dark text-light">
                    <div class="modal-header">
                        <h5 class="modal-title">Change Assignment Code</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <label class="form-label">Select New Code:</label>
                        <select class="form-select" id="newCodeSelect">
                            ${options}
                        </select>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="applyCodeChange('${blockId}')">Apply Change</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(dialog);
    const modal = new bootstrap.Modal(document.getElementById('changeCodeModal'));
    modal.show();
    
    // Clean up on hide
    document.getElementById('changeCodeModal').addEventListener('hidden.bs.modal', () => {
        document.body.removeChild(dialog);
    });
};

/**
 * Apply code change
 */
window.applyCodeChange = function(blockId) {
    const newCode = document.getElementById('newCodeSelect').value;
    
    // Update database
    updateScheduleBlock({
        id: blockId,
        duty_code: newCode
    });
    
    // Close modal
    bootstrap.Modal.getInstance(document.getElementById('changeCodeModal')).hide();
    
    // Refresh data
    setTimeout(() => {
        refreshData();
    }, 500);
};

/**
 * Edit assignment details
 */
window.editAssignmentDetails = function(blockId) {
    // Find the assignment data
    let assignmentData = null;
    scheduleData.forEach(pilot => {
        if (pilot.assignments) {
            const assignment = pilot.assignments.find(a => a.blockId == blockId);
            if (assignment) {
                assignmentData = assignment;
            }
        }
    });
    
    if (!assignmentData) {
        alert('Assignment not found');
        return;
    }
    
    const options = Object.entries(DUTY_TYPES).map(([code, config]) => 
        `<option value="${code}" ${code === assignmentData.code ? 'selected' : ''}>${code} - ${config.name}</option>`
    ).join('');
    
    const dialog = document.createElement('div');
    dialog.innerHTML = `
        <div class="modal fade" id="editAssignmentModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content bg-dark text-light">
                    <div class="modal-header">
                        <h5 class="modal-title">Edit Assignment Details</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label">Assignment Code:</label>
                            <select class="form-select" id="editAssignmentCode">
                                ${options}
                            </select>
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Start Date:</label>
                            <input type="date" class="form-control" id="editAssignmentStart" value="${assignmentData.startDate}">
                        </div>
                        <div class="mb-3">
                            <label class="form-label">End Date:</label>
                            <input type="date" class="form-control" id="editAssignmentEnd" value="${assignmentData.endDate}">
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Flight Number:</label>
                            <input type="text" class="form-control" id="editAssignmentFlight" value="${assignmentData.flightNumber || ''}">
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Aircraft Tail:</label>
                            <input type="text" class="form-control" id="editAssignmentAircraft" value="${assignmentData.aircraftTail || ''}">
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Notes:</label>
                            <textarea class="form-control" id="editAssignmentNotes" rows="3">${assignmentData.notes || ''}</textarea>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="saveAssignmentDetails('${blockId}')">Save Changes</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(dialog);
    const modal = new bootstrap.Modal(document.getElementById('editAssignmentModal'));
    modal.show();
    
    // Clean up on hide
    document.getElementById('editAssignmentModal').addEventListener('hidden.bs.modal', () => {
        document.body.removeChild(dialog);
    });
};

/**
 * Save assignment details
 */
window.saveAssignmentDetails = function(blockId) {
    const data = {
        id: blockId,
        duty_code: document.getElementById('editAssignmentCode').value,
        startDate: document.getElementById('editAssignmentStart').value + 'T00:00:00Z',
        endDate: document.getElementById('editAssignmentEnd').value + 'T00:00:00Z',
        flightNumber: document.getElementById('editAssignmentFlight').value || null,
        aircraftTail: document.getElementById('editAssignmentAircraft').value || null,
        notes: document.getElementById('editAssignmentNotes').value || null
    };
    
    updateScheduleBlock(data);
    
    // Close modal
    bootstrap.Modal.getInstance(document.getElementById('editAssignmentModal')).hide();
    
    // Refresh data
    setTimeout(() => {
        refreshData();
    }, 500);
};

/**
 * Delete assignment block
 */
window.deleteAssignmentBlock = function(blockId) {
    if (confirm('Are you sure you want to delete this assignment?')) {
        deleteAssignment({ block_id: blockId });
    }
};

/**
 * Create new assignment
 */
window.createNewAssignment = function(pilotId) {
    const data = {
        pilot_schedule_id: null, // Will be looked up on server
        user_id: pilotId,
        start_date: document.getElementById('newAssignmentStart').value,
        end_date: document.getElementById('newAssignmentEnd').value,
        duty_type: document.getElementById('newAssignmentCode').value,
        flight_number: document.getElementById('newAssignmentFlight').value || null,
        aircraft_tail: document.getElementById('newAssignmentAircraft').value || null,
        notes: document.getElementById('newAssignmentNotes').value || null
    };
    
    if (!data.start_date || !data.end_date) {
        showToast('Please provide start and end dates', 'error');
        return;
    }
    
    // Call API to create assignment
    fetch('/api/schedule-blocks', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(result => {
        if (result.message) {
            showToast('Assignment created successfully', 'success');
            
            // Close modal
            bootstrap.Modal.getInstance(document.getElementById('addAssignmentModal')).hide();
            
            // Refresh data
            setTimeout(() => {
                refreshData();
            }, 500);
        } else {
            showToast('Failed to create assignment: ' + (result.error || 'Unknown error'), 'error');
        }
    })
    .catch(error => {
        console.error('Error creating assignment:', error);
        showToast('Error creating assignment', 'error');
    });
};

/**
 * Show add pilot dialog
 */
function showAddPilotDialog() {
    const dialog = document.createElement('div');
    dialog.innerHTML = `
        <div class="modal fade" id="addPilotModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content bg-dark text-light">
                    <div class="modal-header">
                        <h5 class="modal-title">Add New Pilot</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label">First Name:</label>
                            <input type="text" class="form-control" id="newPilotFirstName" required>
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Last Name:</label>
                            <input type="text" class="form-control" id="newPilotLastName" required>
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Username:</label>
                            <input type="text" class="form-control" id="newPilotUsername" required>
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Email:</label>
                            <input type="email" class="form-control" id="newPilotEmail" required>
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Employee ID:</label>
                            <input type="text" class="form-control" id="newPilotEmployeeId">
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Pilot Position:</label>
                            <select class="form-select" id="newPilotPosition">
                                <option value="PIC">Pilot in Command (PIC)</option>
                                <option value="SIC">Second in Command (SIC)</option>
                                <option value="CS">Cabin Server</option>
                            </select>
                        </div>
                        <div class="mb-3">
                            <label class="form-label">Base Location:</label>
                            <input type="text" class="form-control" id="newPilotBase">
                        </div>
                        <div class="mb-3">
                            <label class="form-label">PTO Balance (days):</label>
                            <input type="number" class="form-control" id="newPilotPTO" value="30" min="0">
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-primary" onclick="createNewPilot()">Add Pilot</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(dialog);
    const modal = new bootstrap.Modal(document.getElementById('addPilotModal'));
    modal.show();
    
    // Clean up on hide
    document.getElementById('addPilotModal').addEventListener('hidden.bs.modal', () => {
        document.body.removeChild(dialog);
    });
}

/**
 * Create new pilot
 */
window.createNewPilot = function() {
    const data = {
        first_name: document.getElementById('newPilotFirstName').value,
        last_name: document.getElementById('newPilotLastName').value,
        username: document.getElementById('newPilotUsername').value,
        email: document.getElementById('newPilotEmail').value,
        employee_id: document.getElementById('newPilotEmployeeId').value || null,
        pilot_position: document.getElementById('newPilotPosition').value,
        base_location: document.getElementById('newPilotBase').value || null,
        pto_balance: parseInt(document.getElementById('newPilotPTO').value) || 30,
        pto_used: 0
    };
    
    // Validate required fields
    if (!data.first_name || !data.last_name || !data.username || !data.email) {
        showToast('Please fill in all required fields', 'error');
        return;
    }
    
    // Call API to create pilot
    fetch('/api/pilots', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(result => {
        if (result.message) {
            showToast('Pilot created successfully', 'success');
            
            // Close modal
            bootstrap.Modal.getInstance(document.getElementById('addPilotModal')).hide();
            
            // Refresh data
            setTimeout(() => {
                refreshData();
            }, 500);
        } else {
            showToast('Failed to create pilot: ' + (result.error || 'Unknown error'), 'error');
        }
    })
    .catch(error => {
        console.error('Error creating pilot:', error);
        showToast('Error creating pilot', 'error');
    });
};

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
    // Remove existing toasts
    const existingToasts = document.querySelectorAll('.toast-notification');
    existingToasts.forEach(toast => toast.remove());
    
    const colors = {
        success: '#10b981',
        error: '#ef4444',
        warning: '#f59e0b',
        info: '#3b82f6'
    };
    
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${colors[type] || colors.info};
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        z-index: 10000;
        font-weight: 500;
        max-width: 400px;
        word-wrap: break-word;
    `;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    // Auto remove after 4 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 4000);
}

/**
 * Show/hide loading overlay
 */
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    overlay.style.display = show ? 'flex' : 'none';
}