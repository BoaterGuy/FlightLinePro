// FLAPS Calendar JavaScript
document.addEventListener('DOMContentLoaded', function() {
    initializeCalendar();
});

// Global variables
let pilotsData = [];
let currentDate = new Date();
let currentView = 'month';

// Initialize calendar
function initializeCalendar() {
    setupEventListeners();
    loadScheduleData();
}

// Setup event listeners
function setupEventListeners() {
    document.getElementById('prevMonth').addEventListener('click', () => navigateMonth(-1));
    document.getElementById('nextMonth').addEventListener('click', () => navigateMonth(1));
    document.getElementById('today').addEventListener('click', goToToday);
}

// Load schedule data from API
async function loadScheduleData() {
    showLoading(true);
    
    try {
        const response = await fetch('/api/schedule');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        pilotsData = data;
        renderCalendar();
        
    } catch (error) {
        console.error('Error loading schedule data:', error);
        showError('Failed to load schedule data: ' + error.message);
    } finally {
        showLoading(false);
    }
}

// Navigate month
function navigateMonth(direction) {
    currentDate.setMonth(currentDate.getMonth() + direction);
    updateCurrentMonthDisplay();
    renderCalendar();
}

// Go to today
function goToToday() {
    currentDate = new Date();
    updateCurrentMonthDisplay();
    renderCalendar();
}

// Update current month display
function updateCurrentMonthDisplay() {
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    const monthYear = `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    document.getElementById('currentMonth').textContent = monthYear;
}

// Render calendar
function renderCalendar() {
    if (!pilotsData || pilotsData.length === 0) {
        showEmptyState();
        return;
    }
    
    updateCurrentMonthDisplay();
    renderCalendarHeader();
    renderCalendarBody();
}

// Render calendar header (days)
function renderCalendarHeader() {
    const header = document.getElementById('calendarDaysHeader');
    header.innerHTML = '';
    
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const dayColumn = createDayColumn(date, day);
        header.appendChild(dayColumn);
    }
}

// Create day column
function createDayColumn(date, day) {
    const dayColumn = document.createElement('div');
    dayColumn.className = 'calendar-day-column';
    
    const dayOfWeek = date.getDay();
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    // Check if it's today
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    
    // Check if it's weekend
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    
    if (isToday) {
        dayColumn.classList.add('today-highlight');
    } else if (isWeekend) {
        dayColumn.classList.add('weekend');
    }
    
    dayColumn.innerHTML = `
        <div class="calendar-day-number">${day}</div>
        <div class="calendar-day-name">${dayNames[dayOfWeek]}</div>
    `;
    
    return dayColumn;
}

// Render calendar body (crew rows)
function renderCalendarBody() {
    const body = document.getElementById('calendarBody');
    body.innerHTML = '';
    
    pilotsData.forEach(pilot => {
        const row = createCrewRow(pilot);
        body.appendChild(row);
    });
}

// Create crew row
function createCrewRow(pilot) {
    const row = document.createElement('div');
    row.className = 'calendar-row fade-in';
    
    // Create crew cell
    const crewCell = document.createElement('div');
    crewCell.className = 'calendar-crew-cell';
    crewCell.addEventListener('click', () => showCrewDetails(pilot));
    
    crewCell.innerHTML = `
        <div class="crew-name">${pilot.name}</div>
        <div class="crew-id">${pilot.id}</div>
        <div class="crew-role">${pilot.role}</div>
    `;
    
    row.appendChild(crewCell);
    
    // Create schedule cells
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    for (let day = 1; day <= daysInMonth; day++) {
        const scheduleCell = createScheduleCell(pilot, day - 1);
        row.appendChild(scheduleCell);
    }
    
    return row;
}

// Create schedule cell
function createScheduleCell(pilot, dayIndex) {
    const cell = document.createElement('div');
    cell.className = 'calendar-schedule-cell';
    
    const schedule = pilot.schedule || [];
    const status = dayIndex < schedule.length ? schedule[dayIndex] : '';
    
    const indicator = document.createElement('div');
    indicator.className = 'schedule-indicator';
    
    if (status) {
        switch (status) {
            case 'P':
                indicator.classList.add('pilot');
                indicator.textContent = 'P';
                indicator.title = `${pilot.name} - Pilot duty`;
                break;
            case 'S':
                indicator.classList.add('pilot');
                indicator.textContent = 'S';
                indicator.title = `${pilot.name} - On duty`;
                break;
            case 'I':
                indicator.classList.add('standby');
                indicator.textContent = 'I';
                indicator.title = `${pilot.name} - Standby`;
                break;
            case 'H':
                indicator.classList.add('home');
                indicator.textContent = 'H';
                indicator.title = `${pilot.name} - Home/Off duty`;
                break;
            case 'X':
                indicator.classList.add('home');
                indicator.textContent = 'X';
                indicator.title = `${pilot.name} - Off duty`;
                break;
            default:
                indicator.classList.add('available');
                indicator.textContent = '•';
                indicator.title = `${pilot.name} - Available`;
        }
    } else {
        indicator.classList.add('empty');
        indicator.textContent = '—';
        indicator.title = `${pilot.name} - No schedule`;
    }
    
    // Add click handler for schedule details
    indicator.addEventListener('click', () => showScheduleDetails(pilot, dayIndex, status));
    
    cell.appendChild(indicator);
    return cell;
}

// Show crew details modal
function showCrewDetails(pilot) {
    const modal = new bootstrap.Modal(document.getElementById('crewModal'));
    const modalBody = document.getElementById('crewModalBody');
    
    const totalDays = pilot.schedule ? pilot.schedule.length : 0;
    const pilotDays = pilot.schedule ? pilot.schedule.filter(day => day === 'P').length : 0;
    const standbyDays = pilot.schedule ? pilot.schedule.filter(day => day === 'S').length : 0;
    const homeDays = pilot.schedule ? pilot.schedule.filter(day => day === 'H').length : 0;
    const availableDays = pilot.schedule ? pilot.schedule.filter(day => day === '').length : 0;
    
    modalBody.innerHTML = `
        <div class="row">
            <div class="col-md-6">
                <h6>Basic Information</h6>
                <p><strong>Name:</strong> ${pilot.name}</p>
                <p><strong>ID:</strong> ${pilot.id}</p>
                <p><strong>Role:</strong> ${pilot.role}</p>
            </div>
            <div class="col-md-6">
                <h6>Schedule Summary</h6>
                <p><strong>Total Days:</strong> ${totalDays}</p>
                <p><strong>Pilot Duty:</strong> ${pilotDays} days</p>
                <p><strong>Standby:</strong> ${standbyDays} days</p>
                <p><strong>Home/Off:</strong> ${homeDays} days</p>
                <p><strong>Available:</strong> ${availableDays} days</p>
            </div>
        </div>
        <div class="row mt-3">
            <div class="col-12">
                <h6>Full Schedule</h6>
                <div class="schedule-preview">
                    ${createFullSchedulePreview(pilot.schedule)}
                </div>
            </div>
        </div>
    `;
    
    modal.show();
}

// Create full schedule preview
function createFullSchedulePreview(schedule) {
    if (!schedule || schedule.length === 0) {
        return '<span class="text-muted">No schedule available</span>';
    }
    
    let html = '<div class="d-flex flex-wrap gap-2">';
    
    schedule.forEach((status, index) => {
        let statusClass = '';
        let statusText = '';
        let statusTitle = '';
        
        switch (status) {
            case 'P':
                statusClass = 'pilot';
                statusText = 'P';
                statusTitle = 'Pilot duty';
                break;
            case 'S':
                statusClass = 'pilot';
                statusText = 'S';
                statusTitle = 'On duty';
                break;
            case 'I':
                statusClass = 'standby';
                statusText = 'I';
                statusTitle = 'Standby';
                break;
            case 'H':
                statusClass = 'home';
                statusText = 'H';
                statusTitle = 'Home/Off duty';
                break;
            case 'X':
                statusClass = 'home';
                statusText = 'X';
                statusTitle = 'Off duty';
                break;
            default:
                statusClass = 'available';
                statusText = '•';
                statusTitle = 'Available';
        }
        
        html += `
            <div class="schedule-day ${statusClass}" title="Day ${index + 1}: ${statusTitle}">
                ${statusText}
            </div>
        `;
    });
    
    html += '</div>';
    return html;
}

// Show schedule details (future enhancement)
function showScheduleDetails(pilot, dayIndex, status) {
    const dayNumber = dayIndex + 1;
    const statusText = getStatusText(status);
    
    console.log(`Schedule details for ${pilot.name} on day ${dayNumber}: ${statusText}`);
    
    // Create a simple tooltip or alert for now
    const message = `${pilot.name}\nDay ${dayNumber}\nStatus: ${statusText}`;
    
    // You could replace this with a proper modal or tooltip
    alert(message);
}

// Get status text
function getStatusText(status) {
    switch (status) {
        case 'P':
            return 'Pilot duty';
        case 'S':
            return 'On duty';
        case 'I':
            return 'Standby';
        case 'H':
            return 'Home/Off duty';
        case 'X':
            return 'Off duty';
        default:
            return 'Available';
    }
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
    const calendarBody = document.getElementById('calendarBody');
    calendarBody.innerHTML = `
        <div class="calendar-error">
            <i class="fas fa-exclamation-triangle"></i>
            <h5>Error Loading Calendar</h5>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="loadScheduleData()">
                <i class="fas fa-refresh me-2"></i>Retry
            </button>
        </div>
    `;
}

// Show empty state
function showEmptyState() {
    const calendarBody = document.getElementById('calendarBody');
    calendarBody.innerHTML = `
        <div class="calendar-error">
            <i class="fas fa-calendar-times"></i>
            <h5>No Schedule Data</h5>
            <p>No crew schedule data is available.</p>
        </div>
    `;
}

// Initialize tooltips (Bootstrap)
function initializeTooltips() {
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
}

// Export functions for potential use
window.FLAPSCalendar = {
    loadScheduleData,
    navigateMonth,
    goToToday,
    pilotsData: () => pilotsData
};
