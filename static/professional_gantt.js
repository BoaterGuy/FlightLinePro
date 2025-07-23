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
    
    // Initialize filter badges
    initializeFilters();
    
    // Load data and initialize chart
    loadScheduleData();
});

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
 * Transform database data for Gantt chart consumption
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
                parentId: null,
                subtasks: []
            };
        }
        
        // Add schedule block as subtask
        pilots[pilotKey].subtasks.push({
            TaskID: `${item.pilotId}_${item.blockId || Date.now()}_${Math.random()}`,
            TaskName: `${item.code} - ${DUTY_TYPES[item.code]?.name || item.code}`,
            StartDate: new Date(item.startDate),
            EndDate: new Date(item.endDate),
            Duration: calculateDuration(item.startDate, item.endDate),
            parentId: item.pilotId,
            duty_code: item.code,
            pilot_id: item.pilotId,
            block_id: item.blockId,
            flight_number: item.flightNumber,
            aircraft_tail: item.aircraftTail,
            notes: item.notes,
            created_by: item.createdBy,
            created_at: item.createdAt
        });
    });
    
    // Convert to array format
    const result = [];
    Object.values(pilots).forEach(pilot => {
        result.push(pilot);
        result.push(...pilot.subtasks);
    });
    
    return result;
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
            duration: 'Duration',
            parentID: 'parentId'
        },
        columns: [
            { field: 'TaskName', headerText: 'Pilot / Assignment', width: 300 }
        ],
        treeColumnIndex: 0,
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
        
        // Custom taskbar template for color coding
        taskbarTemplate: function(args) {
            if (args.ganttProperties && args.ganttProperties.taskData && args.ganttProperties.taskData.duty_code) {
                const dutyConfig = DUTY_TYPES[args.ganttProperties.taskData.duty_code];
                if (dutyConfig) {
                    return `
                        <div style="
                            background-color: ${dutyConfig.color};
                            color: ${dutyConfig.textColor};
                            padding: 2px 8px;
                            border-radius: 4px;
                            font-weight: 500;
                            font-size: 12px;
                            height: 100%;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            white-space: nowrap;
                            overflow: hidden;
                            text-overflow: ellipsis;
                        ">
                            ${args.ganttProperties.taskData.duty_code}
                        </div>
                    `;
                }
            }
            return '';
        },
        
        // Tooltip configuration
        tooltipSettings: {
            showTooltip: true,
            taskbar: function(args) {
                const data = args.data;
                if (data.duty_code) {
                    const dutyConfig = DUTY_TYPES[data.duty_code];
                    return `
                        <div style="padding: 8px;">
                            <strong>${dutyConfig?.name || data.duty_code}</strong><br>
                            <strong>Duration:</strong> ${data.StartDate?.toLocaleDateString()} - ${data.EndDate?.toLocaleDateString()}<br>
                            <strong>Days:</strong> ${data.Duration}<br>
                            ${data.flight_number ? `<strong>Flight:</strong> ${data.flight_number}<br>` : ''}
                            ${data.aircraft_tail ? `<strong>Aircraft:</strong> ${data.aircraft_tail}<br>` : ''}
                            ${data.notes ? `<strong>Notes:</strong> ${data.notes}` : ''}
                        </div>
                    `;
                }
                return '';
            }
        },
        
        // Context menu for right-click operations
        enableContextMenu: true,
        contextMenuItems: [
            'AutoFitAll',
            'AutoFit',
            { text: 'Change Code', target: '.e-content', id: 'changeCode' },
            { text: 'Edit Details', target: '.e-content', id: 'editDetails' },
            { text: 'Delete Assignment', target: '.e-content', id: 'deleteAssignment' }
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
}

/**
 * Handle context menu clicks
 */
function handleContextMenuClick(args) {
    const taskData = args.rowData;
    
    switch (args.item.id) {
        case 'changeCode':
            showChangeCodeDialog(taskData);
            break;
        case 'editDetails':
            showEditDetailsDialog(taskData);
            break;
        case 'deleteAssignment':
            if (confirm('Are you sure you want to delete this assignment?')) {
                deleteAssignment(taskData);
            }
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
    // Prevent editing parent tasks (pilots)
    if (!args.data.duty_code) {
        args.cancel = true;
    }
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
        const response = await fetch(`/api/schedule-blocks/${taskData.block_id}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        // Remove from Gantt chart
        ganttChart.deleteRecord(taskData);
        
        console.log('✅ Assignment deleted successfully');
        
    } catch (error) {
        console.error('❌ Error deleting assignment:', error);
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
 * Show/hide loading overlay
 */
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    overlay.style.display = show ? 'flex' : 'none';
}