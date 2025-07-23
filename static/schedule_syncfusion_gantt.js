/**
 * FLAPS - Syncfusion Gantt Chart Implementation
 * Timeline scheduling system using Syncfusion Gantt Chart library
 */

// Wrap in IIFE to prevent global variable conflicts
(function() {
    'use strict';
    
    // Wait for Syncfusion library to load completely, then register license
    function registerSyncfusionLicense() {
        const licenseKey = 'Ngo9BigBOggjHTQxAR8/V1JEaF5cXmRCeUx1RXxbf1x1ZFBMZV9bR3FPIiBoS35Rc0VkW3xfd3FWRWdaUkN1VEFd';
        
        if (typeof ej !== 'undefined' && ej.base && ej.base.registerLicense) {
            try {
                ej.base.registerLicense(licenseKey);
                console.log('✓ Syncfusion license registered successfully');
                return true;
            } catch (error) {
                console.error('✗ License registration failed:', error);
                return false;
            }
        } else {
            console.warn('⚠ Syncfusion library not ready, retrying...');
            return false;
        }
    }
    
    // Try to register license immediately, with retries if needed
    let licenseAttempts = 0;
    const maxLicenseAttempts = 5;
    
    function attemptLicenseRegistration() {
        licenseAttempts++;
        if (registerSyncfusionLicense()) {
            return; // Success
        }
        
        if (licenseAttempts < maxLicenseAttempts) {
            setTimeout(attemptLicenseRegistration, 500);
        } else {
            console.error('✗ Failed to register Syncfusion license after', maxLicenseAttempts, 'attempts');
        }
    }
    
    attemptLicenseRegistration();
    
    // Throttling utility to prevent performance issues
    function throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    // Debouncing utility for expensive operations
    function debounce(func, delay) {
        let timeoutId;
        return function(...args) {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => func.apply(this, args), delay);
        };
    }

    // Module-scoped variables
let syncfusionGantt = null;
let syncfusionPilotsData = [];
let syncfusionGanttData = [];
let syncfusionCurrentViewMode = 'timeline'; // 'timeline' or 'calendar'

// Role configuration matching FLAPS system
const ROLE_COLORS = {
    'P': { bg: '#1f2937', text: '#ffffff', name: 'PIC' },
    'S': { bg: '#3b82f6', text: '#ffffff', name: 'SIC' },
    'H': { bg: '#f97316', text: '#ffffff', name: 'Cabin Server' },
    'V': { bg: '#eab308', text: '#1f2937', name: 'Vacation' },
    'X': { bg: '#6b7280', text: '#ffffff', name: 'Off Duty' },
    'R': { bg: '#7c3aed', text: '#ffffff', name: 'Recurrent' },
    'T': { bg: '#059669', text: '#ffffff', name: 'Training' },
    'I': { bg: '#059669', text: '#ffffff', name: 'Incentive' }
};

const ROLE_NAMES = {
    'P': 'PIC (Pilot in Command)',
    'S': 'SIC (Second in Command)', 
    'H': 'Cabin Server',
    'V': 'Vacation',
    'X': 'Off Duty',
    'R': 'Recurrent Training',
    'T': 'Training',
    'I': 'Incentive'
};

// Timeline configuration options
const TIMELINE_CONFIGS = {
    day: {
        timelineViewMode: 'Day',
        timelineUnitSize: 100,
        topTier: { unit: 'Day', format: 'MMM dd' },
        bottomTier: { unit: 'Hour', format: 'h:mm a' }
    },
    week: {
        timelineViewMode: 'Week', 
        timelineUnitSize: 150,
        topTier: { unit: 'Week', format: 'MMM dd' },
        bottomTier: { unit: 'Day', format: 'dd' }
    },
    month: {
        timelineViewMode: 'Month',
        timelineUnitSize: 200,
        topTier: { unit: 'Month', format: 'MMM yyyy' },
        bottomTier: { unit: 'Week', format: 'dd' }
    },
    quarter: {
        timelineViewMode: 'Month',
        timelineUnitSize: 100,
        topTier: { unit: 'Year', format: 'yyyy' },
        bottomTier: { unit: 'Month', format: 'MMM' }
    },
    year: {
        timelineViewMode: 'Year',
        timelineUnitSize: 80,
        topTier: { unit: 'Year', format: 'yyyy' },
        bottomTier: { unit: 'Month', format: 'MMM' }
    }
};

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing FLAPS Syncfusion Gantt application...');
    initializeApplication();
});

// Main initialization function with performance optimization
async function initializeApplication() {
    console.log('🚀 Starting FLAPS application initialization...');
    
    // Add loading indicator
    const loadingDiv = document.createElement('div');
    loadingDiv.id = 'loading-indicator';
    loadingDiv.innerHTML = `
        <div style="position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); 
                    background: rgba(0,0,0,0.8); color: white; padding: 20px; border-radius: 10px; z-index: 9999;">
            <div style="text-align: center;">
                <div class="spinner-border text-primary" role="status" style="margin-bottom: 10px;">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <div>Loading FLAPS Timeline...</div>
            </div>
        </div>`;
    document.body.appendChild(loadingDiv);
    
    try {
        // Timeout protection for entire initialization
        const initPromise = performInitialization();
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Application initialization timeout after 20 seconds')), 20000)
        );
        
        await Promise.race([initPromise, timeoutPromise]);
        
        console.log('✅ FLAPS application initialized successfully');
        
    } catch (error) {
        console.error('❌ Error loading application:', error);
        showNotification('Loading failed, switching to FullCalendar backup', 'warning');
        
        // Fallback to FullCalendar
        try {
            await loadFullCalendarFallback();
        } catch (fallbackError) {
            console.error('❌ Fallback also failed:', fallbackError);
            showNotification('Both timeline systems failed to load', 'error');
        }
    } finally {
        // Remove loading indicator
        const loading = document.getElementById('loading-indicator');
        if (loading) {
            loading.remove();
        }
    }
}

// Separate function for the actual initialization logic
async function performInitialization() {
    // Check if Syncfusion is loaded
    if (typeof ej === 'undefined') {
        console.warn('⚠️ Syncfusion library not loaded, using FullCalendar');
        await loadFullCalendarFallback();
        return;
    }

    console.log('📊 Loading pilot data...');
    // Load pilot data with timeout
    const dataPromise = loadPilotsData();
    const dataTimeout = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Data loading timeout')), 10000)
    );
    
    await Promise.race([dataPromise, dataTimeout]);
    console.log('✅ Pilot data loaded successfully');
    
    console.log('🎛️ Initializing Syncfusion Gantt...');
    // Initialize Syncfusion Gantt with protection
    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error('Gantt initialization timeout'));
        }, 15000);
        
        try {
            // Use setTimeout to prevent blocking
            setTimeout(() => {
                try {
                    initializeSyncfusionGantt();
                    clearTimeout(timeout);
                    resolve();
                } catch (error) {
                    clearTimeout(timeout);
                    reject(error);
                }
            }, 100);
            
        } catch (error) {
            clearTimeout(timeout);
            reject(error);
        }
    });
    
    console.log('✅ Syncfusion Gantt initialized');
    
    // Initialize performance tables (non-blocking)
    setTimeout(() => {
        try {
            updatePerformanceTables();
            console.log('✅ Performance tables updated');
        } catch (error) {
            console.warn('⚠️ Performance tables failed to update:', error);
        }
    }, 500);
}

// Load pilots data from API
async function loadPilotsData() {
    try {
        const response = await fetch('/api/timeline');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        syncfusionPilotsData = data;
        
        // Convert pilot schedule data to Gantt format
        syncfusionGanttData = convertPilotsToGanttData(syncfusionPilotsData);
        
        console.log('Pilots data loaded:', syncfusionPilotsData.length, 'pilots');
        console.log('Gantt data converted:', syncfusionGanttData.length, 'tasks');
        
    } catch (error) {
        console.error('Error loading pilots data:', error);
        throw error;
    }
}

// Convert pilots data to Syncfusion Gantt format with role grouping
function convertPilotsToGanttData(pilots) {
    const tasks = [];
    let taskId = 1;
    
    const today = new Date();
    
    // Role grouping patterns - Step 1: Days Worked line restricted
    const roleGroups = {
        'Days Worked (P, S, I)': ['P', 'S', 'I'],
        'Line 2 (T, R)': ['T', 'R'],
        'Line 3 (X, V)': ['X', 'V']
    };
    
    pilots.forEach((pilot, pilotIndex) => {
        // Add pilot as a parent task
        const pilotTask = {
            TaskID: taskId++,
            TaskName: pilot.name,
            StartDate: new Date(today),
            EndDate: new Date(today.getTime() + (365 * 24 * 60 * 60 * 1000)), // 1 year from today
            Progress: 0,
            subtasks: []
        };
        
        // Create subtasks for each role group
        Object.entries(roleGroups).forEach(([groupName, roles]) => {
            const groupTask = {
                TaskID: taskId++,
                TaskName: groupName,
                StartDate: new Date(today),
                EndDate: new Date(today.getTime() + (365 * 24 * 60 * 60 * 1000)),
                Progress: 0,
                subtasks: []
            };
            
            // Process pilot's schedule for this role group
            const roleBlocks = extractRoleBlocks(pilot.schedule, roles, today);
            
            roleBlocks.forEach(block => {
                groupTask.subtasks.push(createGanttTask(taskId++, block, pilot.name, groupName));
            });
            
            // Only add group if it has blocks
            if (groupTask.subtasks.length > 0) {
                pilotTask.subtasks.push(groupTask);
            }
        });
        
        tasks.push(pilotTask);
    });
    
    return tasks;
}

// Extract role blocks for specific roles
function extractRoleBlocks(schedule, targetRoles, today) {
    const blocks = [];
    let currentBlock = null;
    
    for (let dayIndex = 0; dayIndex < schedule.length; dayIndex++) {
        const scheduleCode = schedule[dayIndex];
        const currentDate = new Date(today.getTime() + (dayIndex * 24 * 60 * 60 * 1000));
        
        if (scheduleCode && targetRoles.includes(scheduleCode)) {
            if (!currentBlock || currentBlock.role !== scheduleCode) {
                // Save previous block if exists
                if (currentBlock) {
                    blocks.push(currentBlock);
                }
                
                // Start new block
                currentBlock = {
                    role: scheduleCode,
                    startDate: new Date(currentDate),
                    endDate: new Date(currentDate)
                };
            } else {
                // Extend current block
                currentBlock.endDate = new Date(currentDate);
            }
        } else {
            // Save current block if exists when hitting non-target day
            if (currentBlock) {
                blocks.push(currentBlock);
                currentBlock = null;
            }
        }
    }
    
    // Save final block if exists
    if (currentBlock) {
        blocks.push(currentBlock);
    }
    
    return blocks;
}

// Create individual Gantt task from schedule block
function createGanttTask(taskId, block, pilotName, groupName) {
    const roleColor = ROLE_COLORS[block.role] || ROLE_COLORS['X'];
    const roleName = ROLE_NAMES[block.role] || block.role;
    
    // Calculate duration in days
    const duration = Math.max(1, Math.ceil((block.endDate - block.startDate) / (24 * 60 * 60 * 1000)) + 1);
    
    return {
        TaskID: taskId,
        TaskName: roleName,
        StartDate: new Date(block.startDate),
        EndDate: new Date(block.endDate.getTime() + (24 * 60 * 60 * 1000)), // Add 1 day to end date
        Duration: duration,
        Progress: 100,
        Role: block.role,
        Pilot: pilotName,
        GroupName: groupName,
        BaselineStartDate: new Date(block.startDate),
        BaselineEndDate: new Date(block.endDate.getTime() + (24 * 60 * 60 * 1000)),
        // Custom properties for styling
        TaskbarColor: roleColor.bg,
        TaskbarBorderColor: roleColor.bg,
        TaskbarTextColor: roleColor.text
    };
}

// Initialize Syncfusion Gantt Chart
function initializeSyncfusionGantt() {
    console.log('🚀 Initializing Syncfusion Gantt...');
    console.log('🔍 Checking Syncfusion availability:', {
        ej: typeof ej,
        ejGantt: typeof ej?.gantt?.Gantt,
        ejBase: typeof ej?.base,
        licenseKey: 'Ngo9BigBOggjHTQxAR8/V1JEaF5cXmRCeUx1RXxbf1x1ZFBMZV9bR3FPIiBoS35Rc0VkW3xfd3FWRWdaUkN1VEFd'
    });
    
    const ganttContainer = document.getElementById('syncfusion-gantt');
    if (!ganttContainer) {
        console.error('❌ Syncfusion Gantt container not found');
        return;
    }
    
    if (typeof ej === 'undefined') {
        console.error('❌ Syncfusion library not loaded - ej is undefined');
        return;
    }
    
    if (!ej.gantt || !ej.gantt.Gantt) {
        console.error('❌ Syncfusion Gantt component not available');
        return;
    }
    
    // Get current timeline config (default to month)
    const timelineConfig = TIMELINE_CONFIGS.month;
    
    try {
        console.log('📊 Creating Syncfusion Gantt instance...');
        
        syncfusionGantt = new ej.gantt.Gantt({
            dataSource: syncfusionGanttData,
            height: '600px',
            width: '100%',
            taskFields: {
                id: 'TaskID',
                name: 'TaskName',
                startDate: 'StartDate',
                endDate: 'EndDate',
                duration: 'Duration',
                progress: 'Progress',
                child: 'subtasks',
                baselineStartDate: 'BaselineStartDate',
                baselineEndDate: 'BaselineEndDate'
            },
            timelineSettings: {
                timelineViewMode: timelineConfig.timelineViewMode,
                timelineUnitSize: timelineConfig.timelineUnitSize,
                topTier: timelineConfig.topTier,
                bottomTier: timelineConfig.bottomTier
            },
            columns: [
                { field: 'TaskName', headerText: 'Crew Member / Role Line', width: 380, minWidth: 380 }
            ],
            gridLines: 'Both',
            allowSelection: true,
            allowResizing: false, // Disable resizing for performance
            allowReordering: false, // Disable reordering for performance
            enableContextMenu: true,
            contextMenuItems: ['TaskInformation', 'DeleteTask', 'Add'],
            enableUndoRedo: false, // Disable undo/redo for performance
            showColumnMenu: false,
            allowFiltering: false,
            allowSorting: false,
            allowRowDragAndDrop: false, // Disable row drag to prevent cross-line moves
            editSettings: {
                allowAdding: true,
                allowEditing: true,
                allowDeleting: true,
                allowTaskbarEditing: true,
                showDeleteConfirmDialog: false, // Disable confirm dialog for performance
                mode: 'Auto'
            },
            allowTaskbarEditing: true,
            allowTaskbarDragAndDrop: true,
            projectStartDate: new Date(),
            projectEndDate: new Date(new Date().getTime() + (365 * 24 * 60 * 60 * 1000)),
            includeWeekend: true,
            labelSettings: {
                leftLabel: 'TaskName'
            },
            splitterSettings: {
                columnIndex: 1,
                position: '380px'
            },
            treeColumnIndex: 0,
            // Performance optimizations
            enableVirtualization: false, // Disable virtualization as it can cause hanging
            enableTimelineVirtualization: false,
            enableImmutableMode: false,
            allowKeyboard: true,
            // Event handlers - throttled for performance
            taskbarEditing: throttle(onTaskbarEditing, 100),
            taskbarEdited: throttle(onTaskbarEdited, 200),
            contextMenuClick: onContextMenuClick,
            contextMenuOpen: onContextMenuOpen,
            actionComplete: debounce(onActionComplete, 300),
            // Custom CSS classes
            rowDataBound: throttle(onRowDataBound, 50),
            queryTaskbarInfo: throttle(onQueryTaskbarInfo, 50)
        });
        
        // Append to DOM with performance monitoring
        console.log('📍 Appending Gantt to DOM...');
        syncfusionGantt.appendTo('#syncfusion-gantt');
        
        console.log('✅ Syncfusion Gantt appended successfully');
        
        // Apply additional enhancements with delay to prevent hanging
        setTimeout(() => {
            try {
                console.log('🎨 Enhancing text readability...');
                enhanceTextReadability();
                
                console.log('⌨️ Setting up keyboard shortcuts...');
                setupKeyboardShortcuts();
                
                console.log('🚀 All enhancements applied successfully');
            } catch (error) {
                console.warn('⚠️ Enhancement setup failed:', error);
            }
        }, 1000); // Increased delay to prevent immediate performance issues
        
        console.log('Syncfusion Gantt initialized successfully');
        
    } catch (error) {
        console.error('Error initializing Syncfusion Gantt:', error);
        throw error;
    }
}

// Event handlers - Complete interactive functionality
function onTaskbarEditing(args) {
    console.log('🔧 Taskbar editing:', args);
    
    // Prevent editing of pilot parent tasks and line group tasks
    if (args.data.subtasks && args.data.subtasks.length > 0) {
        args.cancel = true;
        showNotification('Cannot edit pilot or line group entries', 'warning');
        return;
    }
    
    // Step 1 "Days Worked" validation - only allow P, S, I on line 1
    const taskName = args.data.TaskName;
    if (taskName && taskName.includes('Line 1:')) {
        const currentRole = getRoleFromTaskName(taskName);
        console.log('📋 Line 1 role validation:', currentRole);
        
        // Allow only P (PIC), S (SIC), I (Incentive) on Line 1
        const allowedLine1Roles = ['P', 'S', 'I'];
        if (currentRole && !allowedLine1Roles.includes(currentRole)) {
            args.cancel = true;
            showNotification(`Line 1 restricted to P (PIC), S (SIC), I (Incentive) roles only. Current: ${currentRole}`, 'error');
            return;
        }
    }
    
    // For assignment tasks, validate they stay within their designated line
    if (args.data.Role && args.data.GroupName) {
        // Allow position and duration changes, but validate role restrictions
        const allowedRoles = getRolesByGroup(args.data.GroupName);
        if (!allowedRoles.includes(args.data.Role)) {
            args.cancel = true;
            showNotification(`${args.data.Role} not allowed in ${args.data.GroupName}`, 'error');
            return;
        }
    }
}

// Get allowed roles for a specific group
function getRolesByGroup(groupName) {
    const groupRoles = {
        'Days Worked (P, S, I)': ['P', 'S', 'I'],
        'Line 2 (T, R)': ['T', 'R'],
        'Line 3 (X, V)': ['X', 'V']
    };
    return groupRoles[groupName] || [];
}

function onTaskbarEdited(args) {
    console.log('Taskbar edited:', args);
    
    // Prevent cascading updates during batch operations
    if (syncfusionGantt.isUpdating) {
        return;
    }
    
    try {
        // Mark as updating to prevent cascading
        syncfusionGantt.isUpdating = true;
        
        // Simple data sync without triggering additional events
        if (args.data && args.data.Role) {
            console.log(`Updated ${args.data.TaskName}: Start=${args.data.StartDate}, End=${args.data.EndDate}, Duration=${args.data.Duration}`);
            
            // Update the underlying data structure (simplified)
            updatePilotScheduleData(args.data);
            
            // Show success notification
            showNotification(`${args.data.TaskName} updated`, 'success');
        }
        
    } catch (error) {
        console.error('Error in onTaskbarEdited:', error);
        showNotification('Update failed', 'error');
    } finally {
        // Always clear the updating flag
        setTimeout(() => {
            syncfusionGantt.isUpdating = false;
        }, 100);
    }
}

// Simplified data update function to prevent cascading updates
function updatePilotScheduleData(taskData) {
    if (!taskData || !taskData.Role || !taskData.Pilot) {
        return;
    }
    
    try {
        // Find the pilot in our data structure
        const pilot = syncfusionPilotsData.find(p => p.name === taskData.Pilot);
        if (!pilot) {
            console.warn('Pilot not found:', taskData.Pilot);
            return;
        }
        
        // Calculate day indices from dates
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const startDate = new Date(taskData.StartDate);
        startDate.setHours(0, 0, 0, 0);
        
        const endDate = new Date(taskData.EndDate);
        endDate.setHours(0, 0, 0, 0);
        
        const startDayIndex = Math.floor((startDate - today) / (24 * 60 * 60 * 1000));
        const endDayIndex = Math.floor((endDate - today) / (24 * 60 * 60 * 1000));
        
        // Update the pilot's schedule for the affected days
        for (let dayIndex = startDayIndex; dayIndex <= endDayIndex; dayIndex++) {
            if (dayIndex >= 0 && dayIndex < pilot.schedule.length) {
                pilot.schedule[dayIndex] = taskData.Role;
            }
        }
        
        console.log(`Updated pilot ${pilot.name} schedule from day ${startDayIndex} to ${endDayIndex} with role ${taskData.Role}`);
        
    } catch (error) {
        console.error('Error updating pilot schedule data:', error);
    }
}

function onContextMenuClick(args) {
    console.log('Context menu clicked:', args);
    
    const selectedTask = syncfusionGantt.getSelectedRecords()[0];
    
    if (args.item.id && args.item.id.startsWith('change-to-') && selectedTask) {
        const newRole = args.item.id.replace('change-to-', '');
        changeTaskRole(selectedTask, newRole);
    } else if (args.item.id === 'copy-assignment' && selectedTask) {
        copyAssignment(selectedTask);
    } else if (args.item.id === 'delete-assignment' && selectedTask) {
        deleteAssignment(selectedTask);
    } else if (args.item.id === 'paste-assignment') {
        pasteAssignment(selectedTask);
    }
}

// Copy assignment functionality
function copyAssignment(task) {
    if (!task || !task.Role) {
        showNotification('Cannot copy - not a valid assignment', 'warning');
        return;
    }
    
    // Store assignment in global clipboard
    window.assignmentClipboard = {
        role: task.Role,
        duration: task.Duration,
        groupName: task.GroupName,
        taskName: task.TaskName
    };
    
    showNotification(`Copied ${task.TaskName} assignment`, 'success');
}

// Delete assignment functionality
function deleteAssignment(task) {
    if (!task || !task.Role) {
        showNotification('Cannot delete - not a valid assignment', 'warning');
        return;
    }
    
    if (confirm(`Delete ${task.TaskName} assignment?`)) {
        syncfusionGantt.deleteRecord(task);
        showNotification(`Deleted ${task.TaskName} assignment`, 'success');
    }
}

// Paste assignment functionality
function pasteAssignment(targetTask) {
    if (!window.assignmentClipboard) {
        showNotification('No assignment copied', 'warning');
        return;
    }
    
    const clipboard = window.assignmentClipboard;
    const today = new Date();
    
    // Create new assignment based on clipboard data
    const newAssignment = {
        TaskID: generateUniqueId(),
        TaskName: `${clipboard.groupName}: ${clipboard.role}`,
        StartDate: today,
        EndDate: new Date(today.getTime() + (clipboard.duration * 24 * 60 * 60 * 1000)),
        Duration: clipboard.duration,
        Role: clipboard.role,
        GroupName: clipboard.groupName,
        parentID: targetTask ? targetTask.parentID : null
    };
    
    syncfusionGantt.addRecord(newAssignment, 'Below', targetTask ? targetTask.index : 0);
    showNotification(`Pasted ${newAssignment.TaskName} assignment`, 'success');
}

// Change task role functionality
function changeTaskRole(task, newRole) {
    if (!task || !task.Role) {
        showNotification('Cannot change role - not a valid assignment', 'warning');
        return;
    }
    
    // Validate role change based on group restrictions
    if (task.GroupName) {
        const allowedRoles = getRolesByGroup(task.GroupName);
        if (!allowedRoles.includes(newRole)) {
            showNotification(`${newRole} not allowed in ${task.GroupName}`, 'error');
            return;
        }
    }
    
    // Update task with new role
    task.Role = newRole;
    task.TaskName = `${task.GroupName}: ${newRole}`;
    
    syncfusionGantt.updateRecordByID(task);
    showNotification(`Changed role to ${newRole}`, 'success');
}

// Context menu customization
function onContextMenuOpen(args) {
    console.log('Context menu open:', args);
    
    const selectedTask = syncfusionGantt.getSelectedRecords()[0];
    
    // Only show custom menu for assignment tasks (not pilots or line groups)
    if (!selectedTask || !selectedTask.Role) {
        return;
    }
    
    // Clear default items and add custom role change options
    args.contextMenuItems = [];
    
    // Get allowed roles for this group
    const allowedRoles = selectedTask.GroupName ? getRolesByGroup(selectedTask.GroupName) : [];
    
    if (allowedRoles.length > 0) {
        args.contextMenuItems.push({ text: 'Change Role To:', id: 'role-header', iconCss: 'e-icons e-edit' });
        
        allowedRoles.forEach(role => {
            if (role !== selectedTask.Role) {
                args.contextMenuItems.push({
                    text: `${role} (${getRoleFullName(role)})`,
                    id: `change-to-${role}`,
                    iconCss: 'e-icons e-check'
                });
            }
        });
        
        args.contextMenuItems.push({ separator: true });
    }
    
    // Add copy/paste/delete options
    args.contextMenuItems.push(
        { text: 'Copy Assignment', id: 'copy-assignment', iconCss: 'e-icons e-copy' },
        { text: 'Paste Assignment', id: 'paste-assignment', iconCss: 'e-icons e-paste' },
        { text: 'Delete Assignment', id: 'delete-assignment', iconCss: 'e-icons e-delete' }
    );
}

// Helper function to get full role names
function getRoleFullName(role) {
    const roleNames = {
        'P': 'PIC (Pilot in Command)',
        'S': 'SIC (Second in Command)',
        'I': 'Incentive',
        'H': 'Cabin Server',
        'T': 'Training',
        'R': 'Recurrent',
        'X': 'Off Duty',
        'V': 'Vacation'
    };
    return roleNames[role] || role;
}

// Helper function to extract role from task name
function getRoleFromTaskName(taskName) {
    const match = taskName.match(/:\s*([A-Z])/);
    return match ? match[1] : null;
}

// Action complete handler - simplified to prevent infinite loops
function onActionComplete(args) {
    console.log('Action complete:', args.requestType);
    
    // Prevent cascading updates during batch operations
    if (syncfusionGantt.isUpdating) {
        return;
    }
    
    // Only handle specific action types without triggering refreshes
    if (args.requestType === 'save' || args.requestType === 'taskbarEdited') {
        console.log('Task update completed successfully');
        // Don't trigger additional updates that could cause loops
    }
}

// Generate unique ID for new tasks
function generateUniqueId() {
    return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// Lightweight pilot data update to prevent infinite loops
function updatePilotDataFromGantt(taskData) {
    console.log('Logging pilot data change:', taskData?.TaskName);
    
    // Simplified logging without triggering cascading updates
    if (taskData && taskData.Role) {
        console.log(`Task updated: ${taskData.TaskName} - Duration: ${taskData.Duration} days`);
    }
}

// Setup keyboard shortcuts for enhanced interaction
function setupKeyboardShortcuts() {
    console.log('Setting up keyboard shortcuts...');
    
    document.addEventListener('keydown', function(event) {
        // Only process shortcuts when Gantt has focus
        const ganttElement = document.getElementById('syncfusion-gantt');
        if (!ganttElement || !ganttElement.contains(document.activeElement)) {
            return;
        }
        
        const selectedTask = syncfusionGantt.getSelectedRecords()[0];
        
        switch(event.key) {
            case 'Delete':
                if (selectedTask && selectedTask.Role) {
                    deleteAssignment(selectedTask);
                    event.preventDefault();
                }
                break;
                
            case 'c':
                if (event.ctrlKey && selectedTask && selectedTask.Role) {
                    copyAssignment(selectedTask);
                    event.preventDefault();
                }
                break;
                
            case 'v':
                if (event.ctrlKey && window.assignmentClipboard) {
                    pasteAssignment(selectedTask);
                    event.preventDefault();
                }
                break;
                
            case 'z':
                if (event.ctrlKey) {
                    syncfusionGantt.undo();
                    event.preventDefault();
                }
                break;
                
            case 'y':
                if (event.ctrlKey) {
                    syncfusionGantt.redo();
                    event.preventDefault();
                }
                break;
        }
    });
    
    console.log('Keyboard shortcuts activated: Delete, Ctrl+C, Ctrl+V, Ctrl+Z, Ctrl+Y');
}

// Add double-click functionality for quick role changes
function setupDoubleClickHandlers() {
    setTimeout(() => {
        const ganttElement = document.getElementById('syncfusion-gantt');
        if (ganttElement) {
            ganttElement.addEventListener('dblclick', function(event) {
                const selectedTask = syncfusionGantt.getSelectedRecords()[0];
                if (selectedTask && selectedTask.Role) {
                    // Show quick role change dialog
                    showQuickRoleChangeDialog(selectedTask);
                }
            });
        }
    }, 1000);
}

// Quick role change dialog
function showQuickRoleChangeDialog(task) {
    const allowedRoles = task.GroupName ? getRolesByGroup(task.GroupName) : [];
    
    if (allowedRoles.length === 0) {
        showNotification('No role changes available for this assignment', 'info');
        return;
    }
    
    let roleOptions = allowedRoles
        .filter(role => role !== task.Role)
        .map(role => `${role} (${getRoleFullName(role)})`)
        .join('\n');
    
    const newRole = prompt(`Change role for ${task.TaskName}:\n\nAvailable roles:\n${roleOptions}\n\nEnter new role (single letter):`);
    
    if (newRole && allowedRoles.includes(newRole.toUpperCase())) {
        changeTaskRole(task, newRole.toUpperCase());
    } else if (newRole) {
        showNotification('Invalid role selected', 'error');
    }
}

function changeTaskRole(task, newRole) {
    if (!task || !task.Role) {
        console.log('Cannot change role - not a role task');
        return;
    }
    
    // Validate that the new role is allowed in this line
    const allowedRoles = getRolesByGroup(task.GroupName);
    if (!allowedRoles.includes(newRole)) {
        showNotification(`${newRole} not allowed in ${task.GroupName}`, 'error');
        return;
    }
    
    // Update task data
    task.Role = newRole;
    task.TaskName = ROLE_NAMES[newRole] || newRole;
    
    const roleColor = ROLE_COLORS[newRole] || ROLE_COLORS['X'];
    task.TaskbarColor = roleColor.bg;
    task.TaskbarBorderColor = roleColor.bg;
    task.TaskbarTextColor = roleColor.text;
    
    // Update the gantt chart
    syncfusionGantt.updateRecordByID(task);
    
    // Update underlying pilot data
    updatePilotDataFromGantt(task);
    
    showNotification(`Changed to ${ROLE_NAMES[newRole] || newRole}`, 'success');
}

function onContextMenuOpen(args) {
    // Clear existing custom items
    args.contextMenuItems = args.contextMenuItems.filter(item => 
        !item.id || !item.id.startsWith('change-to-')
    );
    
    // Customize context menu based on selected task and its line
    if (args.rowData && args.rowData.Role) {
        const groupName = args.rowData.GroupName;
        let allowedRoles = [];
        
        // Determine allowed roles based on the line
        if (groupName === 'Days Worked (P, S, I)') {
            allowedRoles = [
                { role: 'P', name: 'PIC (Pilot in Command)', color: '#1f2937' },
                { role: 'S', name: 'SIC (Second in Command)', color: '#3b82f6' },
                { role: 'I', name: 'Incentive Day', color: '#059669' }
            ];
        } else if (groupName === 'Line 2 (T, R)') {
            allowedRoles = [
                { role: 'T', name: 'Training', color: '#059669' },
                { role: 'R', name: 'Recurrent Training', color: '#7c3aed' }
            ];
        } else if (groupName === 'Line 3 (X, V)') {
            allowedRoles = [
                { role: 'X', name: 'Off Duty', color: '#6b7280' },
                { role: 'V', name: 'Vacation', color: '#eab308' }
            ];
        }
        
        // Add menu items for allowed roles
        allowedRoles.forEach(roleInfo => {
            if (roleInfo.role !== args.rowData.Role) { // Don't show current role
                args.contextMenuItems.push({
                    text: `Change to ${roleInfo.name}`,
                    id: `change-to-${roleInfo.role}`,
                    iconCss: 'e-icons e-edit'
                });
            }
        });
        
        // Add separator and utility options
        if (allowedRoles.length > 0) {
            args.contextMenuItems.push({ separator: true });
        }
        
        args.contextMenuItems.push(
            { text: 'Copy Assignment', id: 'copy-assignment', iconCss: 'e-icons e-copy' },
            { text: 'Delete Assignment', id: 'delete-assignment', iconCss: 'e-icons e-delete' }
        );
        
        // Add paste option if clipboard has compatible assignment
        if (window.assignmentClipboard && 
            window.assignmentClipboard.groupName === groupName) {
            args.contextMenuItems.push(
                { text: `Paste ${window.assignmentClipboard.taskName}`, 
                  id: 'paste-assignment', 
                  iconCss: 'e-icons e-paste' }
            );
        }
    } else if (args.rowData && args.rowData.subtasks && args.rowData.GroupName) {
        // Right-clicked on a line group - show paste option if compatible
        const groupName = args.rowData.TaskName;
        if (window.assignmentClipboard && 
            window.assignmentClipboard.groupName === groupName) {
            args.contextMenuItems.push(
                { text: `Paste ${window.assignmentClipboard.taskName}`, 
                  id: 'paste-assignment', 
                  iconCss: 'e-icons e-paste' }
            );
        }
    }
}

function onActionComplete(args) {
    console.log('Action completed:', args.requestType);
    
    if (args.requestType === 'save' || args.requestType === 'delete') {
        // Update performance tables after data changes
        updatePerformanceTables();
    }
    
    // Re-apply text readability enhancements after any action
    setTimeout(() => {
        enhanceTextReadability();
    }, 100);
}

function onRowDataBound(args) {
    // Apply custom styling to different row types
    if (args.data.subtasks && args.data.subtasks.length > 0) {
        if (!args.data.Pilot) {
            // Pilot parent row - make names very legible
            args.row.style.background = 'rgba(255, 255, 255, 0.15)';
            args.row.style.fontWeight = 'bold';
            args.row.style.fontSize = '16px';
            args.row.style.color = '#ffffff';
            
            // Make the task name cell more prominent
            const taskNameCell = args.row.querySelector('.e-rowcell');
            if (taskNameCell) {
                taskNameCell.style.color = '#ffffff';
                taskNameCell.style.fontWeight = 'bold';
                taskNameCell.style.fontSize = '16px';
                taskNameCell.style.padding = '8px 12px';
            }
        } else {
            // Role group row (Line 1, Line 2, Line 3)
            args.row.style.background = 'rgba(255, 255, 255, 0.08)';
            args.row.style.fontWeight = '600';
            args.row.style.fontSize = '14px';
            args.row.style.color = '#e2e8f0';
            args.row.style.fontStyle = 'italic';
        }
    } else if (args.data.Role) {
        // Individual role assignment row
        const roleColor = ROLE_COLORS[args.data.Role];
        if (roleColor) {
            args.row.style.background = `${roleColor.bg}15`; // 15% opacity
            args.row.style.borderLeft = `3px solid ${roleColor.bg}`;
        }
    }
}

function onQueryTaskbarInfo(args) {
    // Apply custom colors to taskbars based on role
    if (args.data.Role) {
        const roleColor = ROLE_COLORS[args.data.Role];
        if (roleColor) {
            args.taskbarBgColor = roleColor.bg;
            args.taskbarBorderColor = roleColor.bg;
            args.progressBarBgColor = roleColor.bg;
            args.labelColor = roleColor.text;
            
            // Custom taskbar styling
            args.taskbarHeight = 24;
            args.progressBarHeight = 24;
        }
    }
}

// Update pilot data from Gantt changes
function updatePilotDataFromGantt(taskData) {
    // Find the pilot and update their schedule
    const pilotName = taskData.Pilot;
    const pilot = syncfusionPilotsData.find(p => p.name === pilotName);
    
    if (!pilot) {
        console.error('Pilot not found:', pilotName);
        return;
    }
    
    // Calculate which days this task covers
    const today = new Date();
    const startDay = Math.floor((taskData.StartDate - today) / (24 * 60 * 60 * 1000));
    const endDay = Math.floor((taskData.EndDate - today) / (24 * 60 * 60 * 1000));
    
    // Update pilot schedule array
    for (let day = startDay; day <= endDay; day++) {
        if (day >= 0 && day < pilot.schedule.length) {
            pilot.schedule[day] = taskData.Role;
        }
    }
    
    // TODO: Send update to server
    console.log('Updated pilot schedule:', pilot.name, taskData.Role, startDay, 'to', endDay);
}

// Switch timeline view mode
function setView(viewType) {
    if (!syncfusionGantt) {
        console.error('Syncfusion Gantt not initialized');
        return;
    }
    
    const timelineConfig = TIMELINE_CONFIGS[viewType];
    if (!timelineConfig) {
        console.error('Invalid view type:', viewType);
        return;
    }
    
    // Update timeline settings
    syncfusionGantt.timelineSettings = {
        timelineViewMode: timelineConfig.timelineViewMode,
        timelineUnitSize: timelineConfig.timelineUnitSize,
        topTier: timelineConfig.topTier,
        bottomTier: timelineConfig.bottomTier
    };
    
    // Refresh the Gantt chart
    syncfusionGantt.refresh();
    
    // Update active button
    document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`view-${viewType}`)?.classList.add('active');
    
    console.log('Switched to view:', viewType);
    showNotification(`Switched to ${viewType} view`, 'info');
}

// Zoom functionality
function zoomIn() {
    if (!syncfusionGantt) return;
    
    const currentSize = syncfusionGantt.timelineSettings.timelineUnitSize;
    const newSize = Math.min(currentSize * 1.2, 300);
    
    syncfusionGantt.timelineSettings.timelineUnitSize = newSize;
    syncfusionGantt.refresh();
    
    showNotification('Zoomed in', 'info');
}

function zoomOut() {
    if (!syncfusionGantt) return;
    
    const currentSize = syncfusionGantt.timelineSettings.timelineUnitSize;
    const newSize = Math.max(currentSize * 0.8, 20);
    
    syncfusionGantt.timelineSettings.timelineUnitSize = newSize;
    syncfusionGantt.refresh();
    
    showNotification('Zoomed out', 'info');
}

// Fallback to FullCalendar if Syncfusion fails
async function loadFullCalendarFallback() {
    console.log('Loading FullCalendar fallback...');
    
    // Hide Syncfusion container and show FullCalendar
    document.getElementById('syncfusion-gantt').style.display = 'none';
    document.getElementById('fullcalendar-timeline').style.display = 'block';
    
    // Load the original FullCalendar script
    const script = document.createElement('script');
    script.src = 'schedule_fullcalendar_global.js';
    document.body.appendChild(script);
    
    showNotification('Using FullCalendar timeline mode', 'info');
}

// View mode switching
function setViewMode(mode) {
    syncfusionCurrentViewMode = mode;
    
    const timelineBtn = document.getElementById('timeline-mode-btn');
    const calendarBtn = document.getElementById('calendar-mode-btn');
    const timelineContainer = document.getElementById('timeline-container');
    const calendarView = document.getElementById('calendar-view');
    const timelineControls = document.getElementById('timeline-controls');
    
    if (mode === 'timeline') {
        timelineBtn?.classList.add('active');
        calendarBtn?.classList.remove('active');
        if (timelineContainer) timelineContainer.style.display = 'block';
        if (calendarView) calendarView.style.display = 'none';
        if (timelineControls) timelineControls.style.display = 'block';
    } else {
        calendarBtn?.classList.add('active');
        timelineBtn?.classList.remove('active');
        if (timelineContainer) timelineContainer.style.display = 'none';
        if (calendarView) calendarView.style.display = 'block';
        if (timelineControls) timelineControls.style.display = 'none';
        
        // Initialize standard calendar if needed
        if (syncfusionPilotsData.length > 0) {
            initializeStandardCalendar();
        }
    }
}

// Performance tables (reuse from existing system)
function updatePerformanceTables() {
    if (syncfusionPilotsData.length === 0) return;
    
    // Update crew performance table
    updateCrewPerformanceTable();
    
    // Update PTO balance table
    updatePTOBalanceTable();
}

function updateCrewPerformanceTable() {
    const tbody = document.querySelector('#crewPerformanceTable tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    syncfusionPilotsData.forEach(pilot => {
        const stats = calculatePilotStats(pilot);
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td style="color: #e2e8f0;">${pilot.name}</td>
            <td style="color: #94a3b8;">${pilot.role || 'Pilot'}</td>
            <td style="color: #10b981;">${stats.activeDays}</td>
            <td style="color: #ef4444;">${stats.offDays}</td>
            <td style="color: #f59e0b;">${stats.vacationDays}</td>
            <td><span class="badge" style="background: ${stats.statusColor};">${stats.currentStatus}</span></td>
        `;
        
        tbody.appendChild(row);
    });
}

function updatePTOBalanceTable() {
    const tbody = document.querySelector('#ptoBalanceTable tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    syncfusionPilotsData.forEach(pilot => {
        const ptoStats = calculatePTOStats(pilot);
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td style="color: #e2e8f0;">${pilot.name}</td>
            <td style="color: #10b981;">${ptoStats.allocated}</td>
            <td style="color: #ef4444;">${ptoStats.used}</td>
            <td style="color: #3b82f6;">${ptoStats.available}</td>
            <td>
                <div class="progress" style="height: 20px; background: rgba(255,255,255,0.1);">
                    <div class="progress-bar" style="width: ${ptoStats.usagePercent}%; background: ${ptoStats.usageColor};">
                        ${ptoStats.usagePercent}%
                    </div>
                </div>
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

// Helper functions (reuse existing calculation logic)
function calculatePilotStats(pilot) {
    let activeDays = 0;
    let offDays = 0;
    let vacationDays = 0;
    
    pilot.schedule.forEach(day => {
        if (day === 'P' || day === 'S' || day === 'H' || day === 'R' || day === 'T') {
            activeDays++;
        } else if (day === 'X') {
            offDays++;
        } else if (day === 'V') {
            vacationDays++;
        }
    });
    
    // Determine current status (today's assignment)
    const today = new Date();
    const todayIndex = 0; // Today is index 0
    const currentCode = pilot.schedule[todayIndex] || '';
    const currentStatus = ROLE_NAMES[currentCode] || 'Available';
    const statusColor = ROLE_COLORS[currentCode]?.bg || '#6b7280';
    
    return {
        activeDays,
        offDays,
        vacationDays,
        currentStatus,
        statusColor
    };
}

function calculatePTOStats(pilot) {
    const allocated = 20; // Standard allocation
    const used = pilot.schedule.filter(day => day === 'V').length;
    const available = allocated - used;
    const usagePercent = Math.round((used / allocated) * 100);
    
    let usageColor = '#10b981'; // Green
    if (usagePercent > 80) usageColor = '#ef4444'; // Red
    else if (usagePercent > 60) usageColor = '#f59e0b'; // Yellow
    
    return {
        allocated,
        used,
        available,
        usagePercent,
        usageColor
    };
}

// Utility functions
function showNotification(message, type = 'info') {
    // Remove existing notification
    const existing = document.querySelector('.notification');
    if (existing) {
        existing.remove();
    }
    
    const colors = {
        success: '#059669',
        warning: '#d97706', 
        error: '#ef4444',
        info: '#0891b2'
    };
    
    // Create notification
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${colors[type] || colors.info};
        color: white;
        padding: 1rem;
        border-radius: 8px;
        z-index: 10000;
        max-width: 300px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        backdrop-filter: blur(10px);
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 3000);
}

// CSV Export function
function exportToCSV() {
    if (!syncfusionGantt || !syncfusionPilotsData.length) {
        showNotification('No data to export', 'warning');
        return;
    }
    
    let csvContent = 'Pilot,Role,Start Date,End Date,Duration (Days)\n';
    
    // Get all task data from Gantt
    const flatData = syncfusionGantt.flatData;
    
    flatData.forEach(task => {
        if (task.Pilot) { // Only export assignment tasks, not pilot parent tasks
            const startDate = task.StartDate ? task.StartDate.toLocaleDateString() : 'N/A';
            const endDate = task.EndDate ? task.EndDate.toLocaleDateString() : 'N/A';
            const duration = task.Duration || 1;
            
            csvContent += `"${task.Pilot}","${task.TaskName}","${startDate}","${endDate}",${duration}\n`;
        }
    });
    
    // Download CSV
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `flaps_schedule_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification('Schedule exported to CSV', 'success');
}

// Monthly view for standard calendar compatibility
function setMonthlyView() {
    setViewMode('calendar');
}

// Enhanced text readability function
function enhanceTextReadability() {
    console.log('Enhancing text readability...');
    
    // Force white text on all tree cells
    const treeCells = document.querySelectorAll('#syncfusion-gantt .e-treecell');
    treeCells.forEach(cell => {
        cell.style.color = '#ffffff';
        cell.style.fontWeight = 'bold';
        cell.style.textShadow = '2px 2px 4px rgba(0, 0, 0, 0.9)';
    });
    
    // Enhance pilot name rows specifically
    const pilotRows = document.querySelectorAll('#syncfusion-gantt .e-row[aria-level="0"]');
    pilotRows.forEach(row => {
        const cells = row.querySelectorAll('.e-treegridcell, .e-treecell');
        cells.forEach(cell => {
            cell.style.fontSize = '18px';
            cell.style.fontWeight = '900';
            cell.style.color = '#ffffff';
            cell.style.textShadow = '2px 2px 4px rgba(0, 0, 0, 0.9)';
            cell.style.background = 'linear-gradient(135deg, rgba(59, 130, 246, 0.6), rgba(37, 99, 235, 0.8))';
            cell.style.border = '2px solid rgba(59, 130, 246, 0.7)';
            cell.style.borderRadius = '6px';
            cell.style.padding = '12px 16px';
            cell.style.margin = '2px';
        });
    });
    
    // Enhance role group rows
    const roleGroupRows = document.querySelectorAll('#syncfusion-gantt .e-row[aria-level="1"]');
    roleGroupRows.forEach(row => {
        const cells = row.querySelectorAll('.e-treegridcell, .e-treecell');
        cells.forEach(cell => {
            cell.style.fontSize = '15px';
            cell.style.fontWeight = '700';
            cell.style.color = '#fbbf24';
            cell.style.textShadow = '1px 1px 3px rgba(0, 0, 0, 0.8)';
            cell.style.background = 'rgba(245, 158, 11, 0.25)';
            cell.style.borderLeft = '4px solid #fbbf24';
            cell.style.padding = '8px 12px 8px 28px';
        });
    });
    
    // Enhance individual assignment rows
    const assignmentRows = document.querySelectorAll('#syncfusion-gantt .e-row[aria-level="2"]');
    assignmentRows.forEach(row => {
        const cells = row.querySelectorAll('.e-treegridcell, .e-treecell');
        cells.forEach(cell => {
            cell.style.fontSize = '14px';
            cell.style.fontWeight = '600';
            cell.style.color = '#e5e7eb';
            cell.style.textShadow = '1px 1px 2px rgba(0, 0, 0, 0.7)';
            cell.style.background = 'rgba(255, 255, 255, 0.1)';
            cell.style.borderLeft = '3px solid #6b7280';
            cell.style.padding = '6px 10px 6px 52px';
        });
    });
    
    // Force minimum column width
    const leftColumn = document.querySelector('#syncfusion-gantt .e-gridcontent .e-table .e-columnheader:first-child');
    if (leftColumn) {
        leftColumn.style.width = '380px';
        leftColumn.style.minWidth = '380px';
    }
}

// Setup keyboard shortcuts
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 'c') {
            const selected = syncfusionGantt.getSelectedRecords()[0];
            if (selected && selected.Role) {
                e.preventDefault();
                copyAssignment(selected);
            }
        } else if (e.ctrlKey && e.key === 'v') {
            const selected = syncfusionGantt.getSelectedRecords()[0];
            if (window.assignmentClipboard) {
                e.preventDefault();
                pasteAssignment(selected);
            }
        } else if (e.key === 'Delete') {
            const selected = syncfusionGantt.getSelectedRecords()[0];
            if (selected && selected.Role) {
                e.preventDefault();
                deleteAssignment(selected);
            }
        }
    });
}

// Syncfusion-specific view control function
function setSyncfusionView(viewType) {
    if (!syncfusionGantt) return;
    
    console.log(`Setting Syncfusion view to: ${viewType}`);
    
    switch (viewType) {
        case 'day':
            syncfusionGantt.timelineSettings.timelineViewMode = 'Day';
            syncfusionGantt.timelineSettings.timelineUnitSize = 100;
            break;
        case 'week':
            syncfusionGantt.timelineSettings.timelineViewMode = 'Week';
            syncfusionGantt.timelineSettings.timelineUnitSize = 150;
            break;
        case 'month':
            syncfusionGantt.timelineSettings.timelineViewMode = 'Month';
            syncfusionGantt.timelineSettings.timelineUnitSize = 80;
            break;
    }
    
    syncfusionGantt.refresh();
    showNotification(`Switched to ${viewType} view`, 'success');
}

// Implementation switching functions
function switchToSyncfusion() {
    console.log('Switching to Syncfusion Gantt...');
    
    // Hide FullCalendar and show Syncfusion
    document.getElementById('fullcalendar-timeline').style.display = 'none';
    document.getElementById('syncfusion-gantt').style.display = 'block';
    
    // Update toggle buttons
    document.getElementById('syncfusion-toggle').classList.add('active');
    document.getElementById('fullcalendar-toggle').classList.remove('active');
    
    // Re-initialize Syncfusion if needed
    if (!syncfusionGantt) {
        initializeSyncfusionGantt();
    }
    
    showNotification('Switched to Syncfusion Gantt Chart', 'success');
}

function switchToFullCalendar() {
    console.log('Switching to FullCalendar...');
    
    // Hide Syncfusion and show FullCalendar
    document.getElementById('syncfusion-gantt').style.display = 'none';
    document.getElementById('fullcalendar-timeline').style.display = 'block';
    
    // Update toggle buttons
    document.getElementById('fullcalendar-toggle').classList.add('active');
    document.getElementById('syncfusion-toggle').classList.remove('active');
    
    // Initialize FullCalendar if needed
    if (typeof loadFullCalendarFallback === 'function') {
        loadFullCalendarFallback();
    }
    
    showNotification('Switched to FullCalendar Timeline', 'success');
}

// Unified timeline view control
function setTimelineView(viewType) {
    // Check which implementation is active
    const syncfusionActive = document.getElementById('syncfusion-gantt').style.display !== 'none';
    
    if (syncfusionActive) {
        setSyncfusionView(viewType);
    } else {
        // Set FullCalendar view if it exists
        if (window.fullCalendar) {
            const viewMap = {
                'day': 'resourceTimelineDay',
                'week': 'resourceTimelineWeek',
                'month': 'resourceTimelineMonth'
            };
            
            if (viewMap[viewType]) {
                window.fullCalendar.changeView(viewMap[viewType]);
                showNotification(`Switched to ${viewType} view`, 'success');
            }
        }
    }
}

// Expose global functions for HTML onclick handlers
window.setView = setView;
window.setViewMode = setViewMode;
window.setSyncfusionView = setSyncfusionView;
window.setTimelineView = setTimelineView;
window.switchToSyncfusion = switchToSyncfusion;
window.switchToFullCalendar = switchToFullCalendar;
window.zoomIn = zoomIn;
window.zoomOut = zoomOut;
window.exportToCSV = exportToCSV;
window.enhanceTextReadability = enhanceTextReadability;

console.log('FLAPS Syncfusion Gantt module loaded');

})(); // End IIFE