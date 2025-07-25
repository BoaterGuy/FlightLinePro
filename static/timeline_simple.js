/**
 * Simple Timeline Gantt Chart for FLAPS
 * Focused on core functionality without filters
 */

// Global variables
let timeline;
let pilotsData = [];
let scheduleData = [];

// Duty type colors
const DUTY_TYPES = {
    'P': { name: 'Pilot in Command', color: '#1e40af', textColor: 'white' },
    'S': { name: 'Second in Command', color: '#3b82f6', textColor: 'white' },
    'H': { name: 'Cabin Server', color: '#f59e0b', textColor: 'white' },
    'I': { name: 'Incentive', color: '#10b981', textColor: 'white' },
    'T': { name: 'Training', color: '#8b5cf6', textColor: 'white' },
    'R': { name: 'Recurrent', color: '#6366f1', textColor: 'white' },
    'X': { name: 'Requested Off', color: '#ef4444', textColor: 'white' },
    'V': { name: 'Vacation', color: '#fbbf24', textColor: 'black' }
};

/**
 * Initialize the timeline when page loads
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing Simple Timeline...');
    loadScheduleData();
});

/**
 * Load schedule data from API
 */
function loadScheduleData() {
    console.log('Loading schedule data...');
    
    // Show loading overlay
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        loadingOverlay.style.display = 'flex';
    }
    
    // Load pilots data
    fetch('/api/pilots')
        .then(response => response.json())
        .then(data => {
            console.log('Pilots data loaded:', data);
            pilotsData = data;
            
            // Load schedule data
            return fetch('/api/timeline');
        })
        .then(response => response.json())
        .then(data => {
            console.log('Schedule data loaded:', data);
            scheduleData = data;
            
            // Initialize timeline
            initializeTimeline();
            
            // Hide loading overlay
            if (loadingOverlay) {
                loadingOverlay.style.display = 'none';
            }
        })
        .catch(error => {
            console.error('Error loading data:', error);
            
            // Hide loading overlay
            if (loadingOverlay) {
                loadingOverlay.style.display = 'none';
            }
            
            // Show error message
            const container = document.getElementById('timelineContainer');
            if (container) {
                container.innerHTML = `
                    <div class="alert alert-danger">
                        <h5>Data Loading Error</h5>
                        <p>Unable to load schedule data. Please refresh the page or contact support.</p>
                        <small>Error: ${error.message}</small>
                    </div>
                `;
            }
        });
}

/**
 * Initialize timeline chart
 */
function initializeTimeline() {
    console.log('Initializing timeline...');
    
    const container = document.getElementById('timelineContainer');
    if (!container) {
        console.error('Timeline container not found');
        return;
    }
    
    // Filter to only ACTIVE pilots who have schedule assignments
    const pilotsWithSchedules = Array.isArray(pilotsData) ? pilotsData.filter(pilot => {
        if (!pilot || !pilot.id) return false;
        
        // Check if pilot is active
        if (pilot.status !== 'active') return false;
        
        // Check if pilot is set to view in schedule (default to true if not set)
        if (pilot.view_in_schedule === false) return false;
        
        // Check if pilot has any schedule assignments
        if (!Array.isArray(scheduleData)) return false;
        const hasAssignments = scheduleData.some(assignment => 
            assignment && assignment.pilotId === pilot.id
        );
        return hasAssignments;
    }) : [];
    
    console.log('Pilots with schedules:', pilotsWithSchedules.length);
    
    // Create groups (pilots)
    const groups = new vis.DataSet(
        pilotsWithSchedules.map(pilot => {
            const displayName = pilot.first_name && pilot.last_name ? 
                `${pilot.first_name} ${pilot.last_name}` : 
                pilot.username || `Pilot ${pilot.id}`;
                
            return {
                id: pilot.id,
                content: `<div style="font-weight: 500; color: #e2e8f0;">${displayName}</div>`,
                title: `${displayName} - ${pilot.email || 'No email'} (${pilot.pilot_position || 'Pilot'})`
            };
        })
    );
    
    // Create items (assignments)
    const items = new vis.DataSet(
        scheduleData.map(assignment => {
            const dutyCode = assignment.code || assignment.duty_code || 'P';
            const dutyType = DUTY_TYPES[dutyCode] || { color: '#6b7280', textColor: 'white' };
            
            // Ensure dates are properly formatted
            const startDate = new Date(assignment.startDate || assignment.start_date);
            const endDate = new Date(assignment.endDate || assignment.end_date);
            
            // Add one day to end date to make it inclusive
            const inclusiveEndDate = new Date(endDate);
            inclusiveEndDate.setDate(inclusiveEndDate.getDate() + 1);
            
            return {
                id: assignment.blockId || assignment.block_id || `item_${Math.random()}`,
                group: assignment.pilotId,
                start: startDate,
                end: inclusiveEndDate,
                content: `<span style="font-weight: 500;">${dutyCode}</span>`,
                title: `${dutyCode}: ${startDate.toDateString()} - ${endDate.toDateString()}`,
                style: `background-color: ${dutyType.color}; color: ${dutyType.textColor}; border: 1px solid ${dutyType.color};`,
                duty_code: dutyCode
            };
        })
    );
    
    console.log('Timeline items:', items.length);
    
    // Timeline options
    const options = {
        groupOrder: 'id',
        editable: {
            add: true,
            updateTime: true,
            updateGroup: true,
            remove: true
        },
        selectable: true,
        multiselect: false,
        stack: false,
        showCurrentTime: true,
        zoomMin: 1000 * 60 * 60 * 24,     // 1 day
        zoomMax: 1000 * 60 * 60 * 24 * 365, // 1 year
        orientation: 'top',
        margin: {
            item: 10,
            axis: 5
        },
        timeAxis: {
            scale: 'day',
            step: 1
        }
    };
    
    try {
        // Create timeline
        timeline = new vis.Timeline(container, items, groups, options);
        
        // Set dynamic height based on number of pilots
        adjustTimelineHeight(pilotsWithSchedules);
        
        // Set initial view to show next 30 days
        const start = new Date();
        const end = new Date();
        end.setDate(end.getDate() + 30);
        timeline.setWindow(start, end);
        
        console.log('Timeline initialized successfully');
        
        // Update crew metrics
        updateCrewMetrics();
        
    } catch (error) {
        console.error('Error creating timeline:', error);
        container.innerHTML = `
            <div class="alert alert-danger">
                <h5>Timeline Error</h5>
                <p>Unable to create timeline chart.</p>
                <small>Error: ${error.message}</small>
            </div>
        `;
    }
}

/**
 * Adjust timeline height based on number of pilots
 */
function adjustTimelineHeight(pilots) {
    const container = document.getElementById('dynamicTimelineContainer');
    if (!container) return;
    
    const baseHeight = 250;
    const pilotHeight = 60;
    const calculatedHeight = Math.max(baseHeight, baseHeight + (pilots.length * pilotHeight));
    const maxHeight = 650;
    const finalHeight = Math.min(calculatedHeight, maxHeight);
    
    container.style.height = `${finalHeight}px`;
    console.log(`Timeline height set to ${finalHeight}px for ${pilots.length} pilots`);
}

/**
 * Update crew metrics display
 */
function updateCrewMetrics() {
    const metricsContainer = document.getElementById('crewMetricsOverview');
    if (!metricsContainer || !Array.isArray(scheduleData)) return;
    
    // Simple metrics calculation
    const totalAssignments = scheduleData.length;
    const dutyCounts = {};
    
    scheduleData.forEach(assignment => {
        const code = assignment.code || assignment.duty_code || 'Unknown';
        dutyCounts[code] = (dutyCounts[code] || 0) + 1;
    });
    
    let metricsHTML = `
        <div class="row">
            <div class="col-md-6">
                <h6 class="text-muted mb-2">Total Assignments</h6>
                <div class="h4 text-primary">${totalAssignments}</div>
            </div>
            <div class="col-md-6">
                <h6 class="text-muted mb-2">By Type</h6>
                <div class="small">
    `;
    
    Object.entries(dutyCounts).forEach(([code, count]) => {
        const dutyType = DUTY_TYPES[code];
        const color = dutyType?.color || '#6b7280';
        metricsHTML += `
            <span class="badge me-1" style="background-color: ${color};">
                ${code}: ${count}
            </span>
        `;
    });
    
    metricsHTML += '</div></div></div>';
    metricsContainer.innerHTML = metricsHTML;
}

/**
 * Refresh data
 */
function refreshData() {
    console.log('Refreshing data...');
    loadScheduleData();
}

/**
 * Export to CSV
 */
function exportToCSV() {
    if (!Array.isArray(scheduleData) || scheduleData.length === 0) {
        alert('No data to export');
        return;
    }
    
    // Create CSV content
    const headers = ['Pilot', 'Code', 'Start Date', 'End Date', 'Duration'];
    const csvContent = [
        headers.join(','),
        ...scheduleData.map(assignment => {
            const pilot = pilotsData.find(p => p.id === assignment.pilotId);
            const pilotName = pilot ? `${pilot.first_name} ${pilot.last_name}` : 'Unknown';
            const code = assignment.code || assignment.duty_code || 'Unknown';
            const startDate = assignment.startDate || assignment.start_date || '';
            const endDate = assignment.endDate || assignment.end_date || '';
            
            return [pilotName, code, startDate, endDate, ''].join(',');
        })
    ].join('\n');
    
    // Download CSV
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flaps_schedule_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    console.log('CSV exported successfully');
}

/**
 * Simplified filter functions for compatibility
 */
function clearAllFilters() {
    console.log('Clear filters clicked - no filters active in simplified version');
}