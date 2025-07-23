/**
 * Structured Gantt Chart Implementation for Pilot Scheduling
 * Transforms flat schedule data into hierarchical Syncfusion Gantt format
 */

// Code color definitions
const CODE_COLORS = {
    'P': { bg: '#1f2937', text: '#ffffff', name: 'PIC' },           // Dark Blue
    'S': { bg: '#3b82f6', text: '#ffffff', name: 'SIC' },           // Light Blue  
    'I': { bg: '#059669', text: '#ffffff', name: 'Incentive' },     // Green
    'T': { bg: '#8b5cf6', text: '#ffffff', name: 'Training' },      // Purple
    'R': { bg: '#7c3aed', text: '#ffffff', name: 'Recurrent' },     // Deep Purple
    'X': { bg: '#6b7280', text: '#ffffff', name: 'Off Duty' },      // Gray
    'V': { bg: '#eab308', text: '#1f2937', name: 'Vacation' }       // Yellow
};

// Line categories mapping
const LINE_CATEGORIES = {
    'Work Line': ['P', 'S', 'I'],
    'Training Line': ['T', 'R'], 
    'Requested Off Line': ['X', 'V']
};

/**
 * Transform flat schedule data into Syncfusion Gantt hierarchical structure
 * @param {Array} scheduleData - Array of schedule records
 * @returns {Array} Gantt-compatible task hierarchy
 */
function transformToGanttData(scheduleData) {
    console.log('🔄 Transforming schedule data to Gantt format...');
    
    // Group data by pilot
    const pilotGroups = groupByPilot(scheduleData);
    
    // Generate hierarchical task structure
    const ganttTasks = [];
    let taskId = 1;
    
    Object.entries(pilotGroups).forEach(([pilotId, pilotData]) => {
        const pilotTask = createPilotTask(taskId++, pilotData);
        
        // Create line category tasks
        Object.entries(LINE_CATEGORIES).forEach(([lineName, codes]) => {
            const lineTask = createLineTask(taskId++, lineName, pilotTask.TaskID);
            
            // Create individual code blocks for this line
            const codeBlocks = createCodeBlocks(pilotData.records, codes, taskId);
            taskId += codeBlocks.length;
            
            if (codeBlocks.length > 0) {
                lineTask.subtasks = codeBlocks;
                pilotTask.subtasks.push(lineTask);
            }
        });
        
        if (pilotTask.subtasks.length > 0) {
            ganttTasks.push(pilotTask);
        }
    });
    
    console.log(`✅ Generated ${ganttTasks.length} pilot tasks with hierarchical structure`);
    return ganttTasks;
}

/**
 * Group schedule records by pilot
 * @param {Array} scheduleData - Flat schedule data
 * @returns {Object} Grouped data by pilot ID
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
 * @param {number} taskId - Unique task ID
 * @param {Object} pilotData - Pilot information and records
 * @returns {Object} Pilot task object
 */
function createPilotTask(taskId, pilotData) {
    // Calculate date range from all records
    const dates = pilotData.records.map(r => new Date(r.date));
    const startDate = new Date(Math.min(...dates));
    const endDate = new Date(Math.max(...dates));
    
    return {
        TaskID: taskId,
        TaskName: `👨‍✈️ ${pilotData.name} (ID: ${pilotData.pilotId})`,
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
 * Create line category task (Work, Training, Requested Off)
 * @param {number} taskId - Unique task ID
 * @param {string} lineName - Line category name
 * @param {number} parentId - Parent pilot task ID
 * @returns {Object} Line task object
 */
function createLineTask(taskId, lineName, parentId) {
    return {
        TaskID: taskId,
        TaskName: `📋 ${lineName}`,
        StartDate: new Date(),
        EndDate: new Date(),
        Duration: 0,
        Progress: 0,
        subtasks: [],
        parentID: parentId,
        isLineCategory: true,
        lineName: lineName
    };
}

/**
 * Create code blocks for specific line category
 * @param {Array} records - Pilot schedule records
 * @param {Array} allowedCodes - Codes allowed in this line
 * @param {number} startTaskId - Starting task ID
 * @returns {Array} Array of code block tasks
 */
function createCodeBlocks(records, allowedCodes, startTaskId) {
    // Filter records for this line's allowed codes
    const lineRecords = records.filter(r => allowedCodes.includes(r.code));
    
    if (lineRecords.length === 0) return [];
    
    // Group consecutive days with same code into blocks
    const blocks = createConsecutiveBlocks(lineRecords);
    
    // Convert blocks to Gantt tasks
    return blocks.map((block, index) => ({
        TaskID: startTaskId + index,
        TaskName: `${CODE_COLORS[block.code].name} (${block.code})`,
        StartDate: new Date(block.startDate),
        EndDate: new Date(block.endDate),
        Duration: block.duration,
        Progress: 100,
        code: block.code,
        TaskbarColor: CODE_COLORS[block.code].bg,
        TaskbarTextColor: CODE_COLORS[block.code].text,
        isCodeBlock: true
    }));
}

/**
 * Group consecutive days with same code into blocks
 * @param {Array} records - Schedule records for a specific line
 * @returns {Array} Array of consecutive blocks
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
 * @param {Date} date1 - First date
 * @param {Date} date2 - Second date
 * @returns {boolean} True if dates are consecutive
 */
function isConsecutiveDay(date1, date2) {
    const oneDayMs = 24 * 60 * 60 * 1000;
    const diffMs = Math.abs(date2 - date1);
    return diffMs === oneDayMs;
}

/**
 * Calculate days between two dates
 * @param {Date} startDate - Start date
 * @param {Date} endDate - End date
 * @returns {number} Number of days
 */
function calculateDaysBetween(startDate, endDate) {
    const timeDiff = endDate.getTime() - startDate.getTime();
    return Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
}

/**
 * Generate Syncfusion Gantt configuration
 * @param {Array} ganttData - Hierarchical task data
 * @returns {Object} Gantt configuration object
 */
function generateGanttConfig(ganttData) {
    const today = new Date();
    const twoMonthsLater = new Date(today.getTime() + (60 * 24 * 60 * 60 * 1000));
    
    return {
        dataSource: ganttData,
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
            parentID: 'parentID'
        },
        timelineSettings: {
            timelineViewMode: 'Day',
            timelineUnitSize: 60,  // Width per day for 2-3 months fit
            topTier: {
                unit: 'Month',
                format: 'MMM yyyy'
            },
            bottomTier: {
                unit: 'Day',
                format: 'dd'
            }
        },
        columns: [
            { 
                field: 'TaskName', 
                headerText: 'Pilot / Schedule Line', 
                width: 350,
                minWidth: 300
            }
        ],
        gridLines: 'Both',
        allowSelection: true,
        allowResizing: false,
        allowReordering: false,
        enableContextMenu: true,
        contextMenuItems: ['AutoFitAll', 'AutoFit', 'TaskInformation'],
        showColumnMenu: false,
        allowFiltering: false,
        allowSorting: false,
        allowRowDragAndDrop: false,
        editSettings: {
            allowAdding: false,
            allowEditing: true,
            allowDeleting: false,
            allowTaskbarEditing: true,
            mode: 'Auto'
        },
        allowTaskbarEditing: true,
        allowTaskbarDragAndDrop: true,
        projectStartDate: today,
        projectEndDate: twoMonthsLater,
        includeWeekend: true,
        labelSettings: {
            leftLabel: 'TaskName'
        },
        splitterSettings: {
            columnIndex: 1,
            position: '350px'
        },
        treeColumnIndex: 0,
        enableVirtualization: false,
        enableTimelineVirtualization: false,
        // Custom row styling
        rowDataBound: function(args) {
            if (args.data.isParent) {
                args.row.style.backgroundColor = '#f8fafc';
                args.row.style.fontWeight = 'bold';
            } else if (args.data.isLineCategory) {
                args.row.style.backgroundColor = '#f1f5f9';
                args.row.style.fontStyle = 'italic';
            }
        },
        // Custom taskbar styling
        queryTaskbarInfo: function(args) {
            if (args.data.isCodeBlock && args.data.TaskbarColor) {
                args.taskbarBgColor = args.data.TaskbarColor;
                args.taskbarBorderColor = args.data.TaskbarColor;
                args.progressBarBgColor = args.data.TaskbarColor;
                
                // Add text color styling
                if (args.taskbarElement) {
                    args.taskbarElement.style.color = args.data.TaskbarTextColor || '#ffffff';
                }
            }
        }
    };
}

/**
 * Initialize and render the structured Gantt chart
 * @param {string} containerId - HTML container ID
 * @param {Array} scheduleData - Flat schedule data
 */
function initializeStructuredGantt(containerId, scheduleData) {
    console.log('🚀 Initializing Structured Gantt Chart...');
    
    try {
        // Transform data
        const ganttData = transformToGanttData(scheduleData);
        
        // Generate configuration
        const ganttConfig = generateGanttConfig(ganttData);
        
        // Create Gantt instance
        const gantt = new ej.gantt.Gantt(ganttConfig);
        
        // Render to container
        gantt.appendTo(`#${containerId}`);
        
        console.log('✅ Structured Gantt Chart initialized successfully');
        
        return gantt;
        
    } catch (error) {
        console.error('❌ Error initializing Structured Gantt:', error);
        throw error;
    }
}

// Export functions for use
window.StructuredGantt = {
    transformToGanttData,
    generateGanttConfig,
    initializeStructuredGantt,
    CODE_COLORS,
    LINE_CATEGORIES
};