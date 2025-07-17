// FLAPS Dashboard JavaScript
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, starting application...');
    loadScheduleData();
});

// Global variables
let pilotsData = [];

// Load schedule data from API
async function loadScheduleData() {
    console.log('Starting to load schedule data...');
    showLoading(true);
    
    try {
        const response = await fetch('/api/schedule');
        console.log('Response received:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Data received:', data);
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        pilotsData = data;
        console.log('About to update dashboard with:', pilotsData);
        updateDashboard();
        
    } catch (error) {
        console.error('Error loading schedule data:', error);
        showError('Failed to load schedule data: ' + error.message);
    } finally {
        showLoading(false);
    }
}

// Update dashboard with pilot data
function updateDashboard() {
    console.log('updateDashboard called with pilotsData:', pilotsData);
    if (!pilotsData || pilotsData.length === 0) {
        console.log('No pilots data or empty array, showing empty state');
        showEmptyState();
        return;
    }
    
    console.log('Updating statistics and crew table...');
    updateStatistics();
    updateCrewTable();
}

// Update statistics cards
function updateStatistics() {
    console.log('updateStatistics called');
    const totalCrew = pilotsData.length;
    let picCount = 0;
    let sicCount = 0;
    let cabinCount = 0;
    
    console.log('Total crew:', totalCrew);
    
    // Calculate current status (using first day of schedule as today's status)
    pilotsData.forEach(pilot => {
        console.log('Processing pilot:', pilot);
        if (pilot.schedule && pilot.schedule.length > 0) {
            const todayStatus = pilot.schedule[0]; // First day as current status
            console.log('Today status for', pilot.name, ':', todayStatus);
            switch (todayStatus) {
                case 'P':
                    picCount++;
                    break;
                case 'S':
                    sicCount++;
                    break;
                case 'H':
                    cabinCount++;
                    break;
            }
        }
    });
    
    console.log('Final counts - PIC:', picCount, 'SIC:', sicCount, 'Cabin:', cabinCount);
    
    document.getElementById('totalCrew').textContent = totalCrew;
    document.getElementById('picCount').textContent = picCount;
    document.getElementById('sicCount').textContent = sicCount;
    document.getElementById('cabinCount').textContent = cabinCount;
}

// Update crew table
function updateCrewTable() {
    const tableBody = document.getElementById('crewTableBody');
    tableBody.innerHTML = '';
    
    pilotsData.forEach(pilot => {
        const row = createCrewRow(pilot);
        tableBody.appendChild(row);
    });
}

// Create crew table row
function createCrewRow(pilot) {
    const row = document.createElement('tr');
    row.className = 'fade-in';
    
    // Get current status
    const currentStatus = pilot.schedule && pilot.schedule.length > 0 ? pilot.schedule[0] : '';
    const statusText = getStatusText(currentStatus);
    const statusClass = getStatusClass(currentStatus);
    
    // Create schedule preview
    const schedulePreview = createSchedulePreview(pilot.schedule);
    
    // Get role badge
    const roleClass = pilot.role.toLowerCase().includes('pilot') ? 'role-pilot' : 'role-cabin';
    
    row.innerHTML = `
        <td><strong>${pilot.id}</strong></td>
        <td>${pilot.name}</td>
        <td><span class="role-badge ${roleClass}">${pilot.role}</span></td>
        <td><span class="status-badge ${statusClass}">${statusText}</span></td>
        <td>${schedulePreview}</td>
    `;
    
    return row;
}

// Get status text
function getStatusText(status) {
    switch (status) {
        case 'P':
            return 'PIC';
        case 'S':
            return 'SIC';
        case 'H':
            return 'Cabin Server';
        default:
            return 'Available';
    }
}

// Get status CSS class
function getStatusClass(status) {
    switch (status) {
        case 'P':
            return 'status-pilot';
        case 'S':
            return 'status-standby';
        case 'H':
            return 'status-home';
        default:
            return 'status-available';
    }
}

// Create schedule preview
function createSchedulePreview(schedule) {
    if (!schedule || schedule.length === 0) {
        return '<span class="text-muted">No schedule</span>';
    }
    
    const preview = document.createElement('div');
    preview.className = 'schedule-preview';
    
    // Show first 7 days
    const daysToShow = Math.min(7, schedule.length);
    
    for (let i = 0; i < daysToShow; i++) {
        const day = document.createElement('div');
        day.className = 'schedule-day';
        
        const status = schedule[i];
        switch (status) {
            case 'P':
                day.className += ' pilot';
                day.textContent = 'P';
                day.title = 'PIC duty';
                break;
            case 'S':
                day.className += ' standby';
                day.textContent = 'S';
                day.title = 'SIC duty';
                break;
            case 'H':
                day.className += ' home';
                day.textContent = 'H';
                day.title = 'Cabin Server';
                break;
            default:
                day.className += ' available';
                day.textContent = '·';
                day.title = 'Available';
        }
        
        preview.appendChild(day);
    }
    
    if (schedule.length > 7) {
        const more = document.createElement('span');
        more.className = 'text-muted ms-2';
        more.textContent = `+${schedule.length - 7} more`;
        preview.appendChild(more);
    }
    
    return preview.outerHTML;
}

// Show loading spinner
function showLoading(show) {
    const spinner = document.getElementById('loadingSpinner');
    if (show) {
        spinner.classList.remove('d-none');
    } else {
        spinner.classList.add('d-none');
    }
}

// Show error message
function showError(message) {
    const container = document.querySelector('.container');
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-triangle me-2"></i>
        ${message}
    `;
    
    // Insert after navigation
    container.insertBefore(errorDiv, container.firstChild);
    
    // Remove after 5 seconds
    setTimeout(() => {
        errorDiv.remove();
    }, 5000);
}

// Show empty state
function showEmptyState() {
    const tableBody = document.getElementById('crewTableBody');
    tableBody.innerHTML = `
        <tr>
            <td colspan="5">
                <div class="empty-state">
                    <i class="fas fa-users"></i>
                    <h5>No crew members found</h5>
                    <p>Schedule data is not available or empty.</p>
                </div>
            </td>
        </tr>
    `;
    
    // Reset statistics
    document.getElementById('totalCrew').textContent = '0';
    document.getElementById('picCount').textContent = '0';
    document.getElementById('sicCount').textContent = '0';
    document.getElementById('cabinCount').textContent = '0';
}

// Utility function to format date
function formatDate(date) {
    return new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
    }).format(date);
}

// Refresh data
function refreshData() {
    loadScheduleData();
}

// Export functions for potential use in other modules
window.FLAPS = {
    loadScheduleData,
    refreshData,
    pilotsData: () => pilotsData
};
