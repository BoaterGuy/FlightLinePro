/**
 * Horizontal Timeline Gantt for FLAPS Crew Scheduling
 * Creates horizontal timeline bars for multiple assignments rather than vertical rows
 */

// Color scheme for duty codes
const CODE_COLORS = {
    'P': { bg: '#1e40af', text: '#ffffff', name: 'PIC (Pilot in Command)' },
    'S': { bg: '#60a5fa', text: '#1e293b', name: 'SIC (Second in Command)' },
    'I': { bg: '#16a34a', text: '#ffffff', name: 'Incentive Pay' },
    'T': { bg: '#7c3aed', text: '#ffffff', name: 'Training' },
    'R': { bg: '#581c87', text: '#ffffff', name: 'Recurrent Training' },
    'X': { bg: '#6b7280', text: '#ffffff', name: 'Off Duty' },
    'V': { bg: '#fbbf24', text: '#1e293b', name: 'Vacation' },
    'H': { bg: '#dc2626', text: '#ffffff', name: 'Holiday' }
};

/**
 * Transform schedule data to horizontal Gantt format
 * Each pilot gets exactly 3 rows: Work Line, Training Line, Requested Off Line
 * Multiple assignments of same type appear as separate bars on the same row
 */
function transformToHorizontalGantt(scheduleData) {
    console.log('🔄 Transforming schedule data for horizontal timeline view...');
    
    // Group data by pilot
    const pilotGroups = groupByPilot(scheduleData);
    const ganttTasks = [];
    let taskId = 1;
    
    // Create tasks for each pilot
    Object.values(pilotGroups).forEach(pilotData => {
        const pilotTaskId = taskId++;
        
        // Create pilot parent task
        const pilotTask = createPilotParentTask(pilotTaskId, pilotData);
        
        // Create the three fixed line categories
        const workLineId = taskId++;
        const trainingLineId = taskId++;
        const requestedOffLineId = taskId++;
        
        // Work Line: P, S, I assignments as separate horizontal bars
        const workLineTask = createHorizontalLineTask(workLineId, "🔵 Work Line", pilotTaskId);
        workLineTask.subtasks = createHorizontalBars(pilotData.records, ['P', 'S', 'I'], taskId);
        taskId += workLineTask.subtasks.length;
        
        // Training Line: T, R assignments as separate horizontal bars
        const trainingLineTask = createHorizontalLineTask(trainingLineId, "🟣 Training Line", pilotTaskId);
        trainingLineTask.subtasks = createHorizontalBars(pilotData.records, ['T', 'R'], taskId);
        taskId += trainingLineTask.subtasks.length;
        
        // Requested Off Line: X, V assignments as separate horizontal bars
        const requestedOffLineTask = createHorizontalLineTask(requestedOffLineId, "⚫ Requested Off Line", pilotTaskId);
        requestedOffLineTask.subtasks = createHorizontalBars(pilotData.records, ['X', 'V'], taskId);
        taskId += requestedOffLineTask.subtasks.length;
        
        // Add line tasks to pilot
        pilotTask.subtasks = [workLineTask, trainingLineTask, requestedOffLineTask];
        ganttTasks.push(pilotTask);
    });
    
    console.log(`✅ Generated ${ganttTasks.length} pilots with horizontal timeline structure`);
    return ganttTasks;
}

/**
 * Group schedule records by pilot
 */
function groupByPilot(scheduleData) {
    const groups = {};
    
    scheduleData.forEach(record => {
        if (!groups[record.pilotId]) {
            groups[record.pilotId] = {
                pilotId: record.pilotId,
                name: record.name,
                records: []
            };
        }
        groups[record.pilotId].records.push(record);
    });
    
    return groups;
}

/**
 * Create pilot parent task
 */
function createPilotParentTask(taskId, pilotData) {
    // Calculate date range from all records
    const dates = pilotData.records.map(r => new Date(r.date));
    const startDate = new Date(Math.min(...dates));
    const endDate = new Date(Math.max(...dates));
    
    return {
        TaskID: taskId,
        TaskName: `👨‍✈️ ${pilotData.name}`,
        StartDate: startDate,
        EndDate: endDate,
        Duration: calculateDaysBetween(startDate, endDate),
        Progress: 0,
        subtasks: [],
        isParent: true,
        pilotId: pilotData.pilotId
    };
}

/**
 * Create horizontal line task (container for timeline bars)
 */
function createHorizontalLineTask(taskId, lineName, parentId) {
    return {
        TaskID: taskId,
        TaskName: lineName,
        StartDate: new Date(),
        EndDate: new Date(),
        Duration: 0,
        Progress: 0,
        subtasks: [],
        parentID: parentId,
        isLineCategory: true
    };
}

/**
 * Create horizontal timeline bars for assignments
 * Multiple PIC assignments = multiple horizontal bars on Work Line
 * Multiple SIC assignments = multiple horizontal bars on Work Line
 * etc.
 */
function createHorizontalBars(records, allowedCodes, startTaskId) {
    // Filter records for this line's codes
    const lineRecords = records.filter(r => allowedCodes.includes(r.code));
    
    if (lineRecords.length === 0) return [];
    
    // Group consecutive days by code into separate bars
    const consecutiveBlocks = createConsecutiveBlocks(lineRecords);
    
    // Convert each block to a horizontal timeline bar
    return consecutiveBlocks.map((block, index) => ({
        TaskID: startTaskId + index,
        TaskName: `${block.code} Assignment`,
        StartDate: new Date(block.startDate),
        EndDate: new Date(block.endDate),
        Duration: block.duration,
        Progress: 100,
        code: block.code,
        TaskbarColor: CODE_COLORS[block.code].bg,
        TaskbarTextColor: CODE_COLORS[block.code].text,
        isTimelineBar: true
    }));
}

/**
 * Group consecutive days with same code into timeline blocks
 */
function createConsecutiveBlocks(records) {
    if (records.length === 0) return [];
    
    // Sort records by date
    records.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    const blocks = [];
    let currentBlock = null;
    
    records.forEach(record => {
        const recordDate = new Date(record.date);
        
        if (!currentBlock || 
            currentBlock.code !== record.code || 
            !isConsecutiveDay(new Date(currentBlock.endDate), recordDate)) {
            
            // Save previous block
            if (currentBlock) {
                blocks.push(currentBlock);
            }
            
            // Start new block
            currentBlock = {
                code: record.code,
                startDate: record.date,
                endDate: record.date,
                duration: 1
            };
        } else {
            // Extend current block
            currentBlock.endDate = record.date;
            currentBlock.duration++;
        }
    });
    
    // Save final block
    if (currentBlock) {
        blocks.push(currentBlock);
    }
    
    return blocks;
}

/**
 * Check if two dates are consecutive days
 */
function isConsecutiveDay(date1, date2) {
    const oneDayMs = 24 * 60 * 60 * 1000;
    const diffMs = Math.abs(date2 - date1);
    return diffMs === oneDayMs;
}

/**
 * Calculate days between two dates
 */
function calculateDaysBetween(startDate, endDate) {
    const timeDiff = endDate.getTime() - startDate.getTime();
    return Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
}

/**
 * Generate optimized Gantt configuration for horizontal timeline
 */
function generateHorizontalGanttConfig(ganttData) {
    const today = new Date();
    const twoMonthsLater = new Date(today.getTime() + (60 * 24 * 60 * 60 * 1000));
    
    return {
        dataSource: ganttData,
        height: '600px',
        allowSorting: false,
        allowReordering: false,
        allowSelection: true,
        allowRowDragAndDrop: false,
        showColumnMenu: false,
        allowFiltering: false,
        allowResizing: false,
        enableVirtualization: true,
        
        // Timeline settings optimized for horizontal view
        projectStartDate: today,
        projectEndDate: twoMonthsLater,
        
        // Task fields mapping
        taskFields: {
            id: 'TaskID',
            name: 'TaskName',
            startDate: 'StartDate',
            endDate: 'EndDate',
            duration: 'Duration',
            progress: 'Progress',
            child: 'subtasks',
            parentID: 'parentID'
        },
        
        // Timeline settings
        timelineSettings: {
            timelineUnitSize: 60, // 60px per day for readability
            topTier: {
                unit: 'Month',
                format: 'MMM yyyy'
            },
            bottomTier: {
                unit: 'Day',
                format: 'dd'
            }
        },
        
        // Column configuration
        columns: [
            { field: 'TaskName', headerText: 'Pilot / Assignment', width: 250 },
            { field: 'StartDate', headerText: 'Start', width: 100 },
            { field: 'EndDate', headerText: 'End', width: 100 },
            { field: 'Duration', headerText: 'Days', width: 80 }
        ],
        
        // Row height and styling
        rowHeight: 40,
        taskbarHeight: 30,
        
        // Simplified styling without template issues
        taskbarTemplate: null, // Remove problematic template
        
        // Use row data bound event for styling instead
        rowDataBound: function(args) {
            if (args.data && args.data.isTimelineBar && args.data.code) {
                const colors = CODE_COLORS[args.data.code];
                if (colors) {
                    const taskbarElement = args.row.querySelector('.e-taskbar-main');
                    if (taskbarElement) {
                        taskbarElement.style.backgroundColor = colors.bg;
                        taskbarElement.style.color = colors.text;
                    }
                }
            }
        },
        
        // Performance optimizations
        enableTimelineVirtualization: true,
        allowTaskbarDragAndDrop: false,
        allowTaskbarEditing: false,
        
        // Prevent loading issues
        actionBegin: function(args) {
            // Prevent any action that might cause hanging
            if (args.requestType === 'beforeAdd' || 
                args.requestType === 'beforeEdit' || 
                args.requestType === 'beforeDelete') {
                args.cancel = true;
            }
        }
    };
}

/**
 * Initialize horizontal Gantt chart with enhanced error handling
 */
function initializeHorizontalGantt(containerId, scheduleData) {
    console.log('🚀 Initializing horizontal timeline Gantt chart...');
    
    try {
        // Validate input data
        if (!scheduleData || !Array.isArray(scheduleData)) {
            throw new Error('Invalid schedule data provided');
        }
        
        // Transform data to horizontal timeline format
        const ganttData = transformToHorizontalGantt(scheduleData);
        
        if (!ganttData || ganttData.length === 0) {
            console.warn('⚠️ No Gantt data generated, creating placeholder');
            // Create a placeholder task to prevent initialization errors
            ganttData.push({
                TaskID: 1,
                TaskName: 'No Data Available',
                StartDate: new Date(),
                EndDate: new Date(),
                Duration: 1,
                Progress: 0
            });
        }
        
        // Generate configuration
        const config = generateHorizontalGanttConfig(ganttData);
        
        // Clear container before initialization
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = '';
        }
        
        // Initialize Gantt with timeout to prevent hanging
        setTimeout(() => {
            try {
                const gantt = new ej.gantt.Gantt(config);
                gantt.appendTo(`#${containerId}`);
                console.log('✅ Horizontal timeline Gantt chart initialized successfully');
            } catch (innerError) {
                console.error('❌ Inner error initializing Gantt:', innerError);
                // Show fallback message
                if (container) {
                    container.innerHTML = '<div class="alert alert-warning">Unable to load Gantt chart. Please refresh the page.</div>';
                }
            }
        }, 100);
        
        console.log('✅ Gantt initialization started');
        return null; // Return null since initialization is async
        
    } catch (error) {
        console.error('❌ Error initializing horizontal Gantt:', error);
        // Show error in container
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = '<div class="alert alert-danger">Error loading timeline data. Please check console for details.</div>';
        }
        return null;
    }
}

// Export functions
if (typeof window !== 'undefined') {
    window.HorizontalGantt = {
        initializeHorizontalGantt,
        transformToHorizontalGantt,
        generateHorizontalGanttConfig,
        CODE_COLORS
    };
}