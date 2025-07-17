// FLAPS Dashboard JavaScript
document.addEventListener('DOMContentLoaded', function() {
    loadScheduleData();
});

// Global variables
let pilotsData = [];

// Load schedule data from API
async function loadScheduleData() {
    console.log('Loading schedule data...');
    showLoading(true);
    
    try {
        console.log('Fetching /api/schedule...');
        const response = await fetch('/api/schedule');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('API Response:', data);
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        pilotsData = data;
        console.log('Pilots data loaded:', pilotsData);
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
    console.log('Updating dashboard with data:', pilotsData);
    if (!pilotsData || pilotsData.length === 0) {
        console.log('No pilots data, showing empty state');
        showEmptyState();
        return;
    }
    
    console.log('Updating statistics and crew table...');
    updateStatistics();
    updateCrewTable();
}

// Update statistics cards
function updateStatistics() {
    const totalCrew = pilotsData.length;
    let onDuty = 0;
    let standby = 0;
    let offDuty = 0;
    
    // Calculate current status (using first day of schedule as today's status)
    pilotsData.forEach(pilot => {
        if (pilot.schedule && pilot.schedule.length > 0) {
            const todayStatus = pilot.schedule[0]; // First day as current status
            switch (todayStatus) {
                case 'P':
                case 'S':
                    onDuty++;
                    break;
                case 'I':
                    standby++;
                    break;
                case 'H':
                case 'X':
                    offDuty++;
                    break;
                default:
                    // Available - count as off duty
                    offDuty++;
            }
        }
    });
    
    document.getElementById('totalCrew').textContent = totalCrew;
    document.getElementById('onDuty').textContent = onDuty;
    document.getElementById('standby').textContent = standby;
    document.getElementById('offDuty').textContent = offDuty;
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
            return 'On Duty';
        case 'S':
            return 'On Duty';
        case 'I':
            return 'Standby';
        case 'H':
            return 'Off Duty';
        case 'X':
            return 'Off Duty';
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
            return 'status-pilot';
        case 'I':
            return 'status-standby';
        case 'H':
            return 'status-home';
        case 'X':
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
    
    // Show first 5 days
    const daysToShow = Math.min(5, schedule.length);
    
    for (let i = 0; i < daysToShow; i++) {
        const day = document.createElement('div');
        day.className = 'schedule-day';
        
        const status = schedule[i];
        switch (status) {
            case 'P':
                day.className += ' pilot';
                day.textContent = 'P';
                day.title = 'Pilot duty';
                break;
            case 'S':
                day.className += ' pilot';
                day.textContent = 'S';
                day.title = 'On duty';
                break;
            case 'I':
                day.className += ' standby';
                day.textContent = 'I';
                day.title = 'Standby';
                break;
            case 'H':
                day.className += ' home';
                day.textContent = 'H';
                day.title = 'Home/Off duty';
                break;
            case 'X':
                day.className += ' home';
                day.textContent = 'X';
                day.title = 'Off duty';
                break;
            default:
                day.className += ' available';
                day.textContent = '·';
                day.title = 'Available';
        }
        
        preview.appendChild(day);
    }
    
    if (schedule.length > 5) {
        const more = document.createElement('span');
        more.className = 'text-muted ms-2';
        more.textContent = `+${schedule.length - 5} more`;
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
    document.getElementById('onDuty').textContent = '0';
    document.getElementById('standby').textContent = '0';
    document.getElementById('offDuty').textContent = '0';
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
