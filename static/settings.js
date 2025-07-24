/**
 * FLAPS Settings & Crew Management JavaScript
 */

let crewMembers = [];
let editingCrewMember = null;

/**
 * Format phone number to (XXX) XXX-XXXX format
 */
function formatPhoneNumber(phoneNumber) {
    if (!phoneNumber) return null;
    
    // Remove all non-digits
    const digits = phoneNumber.toString().replace(/\D/g, '');
    
    // Check if we have a valid US phone number (10 digits)
    if (digits.length === 10) {
        return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    
    // Return original if not 10 digits
    return phoneNumber;
}

/**
 * Calculate training status and next due date using BASE MONTH logic
 */
function calculateTrainingStatus(completedDate, trainingType, member = null) {
    if (!completedDate) {
        return { status: 'not-completed', nextDue: null, statusText: 'Not Completed', statusClass: 'text-danger' };
    }
    
    const completed = new Date(completedDate);
    const today = new Date();
    
    // Training validity periods
    const validityMonths = {
        '135299': 12,  // 12 months
        '135297': 6,   // 6 months
        '135293': 12   // 12 months
    };
    
    const validity = validityMonths[trainingType] || 12;
    
    // Determine BASE MONTH logic
    let baseMonth = null;
    let baseMonthNum = null; // The month number (0-11) that is the permanent base
    
    if (member) {
        const baseMonthField = `base_month_${trainingType}`;
        if (member[baseMonthField]) {
            // BASE MONTH was previously established - extract the month
            const baseDate = new Date(member[baseMonthField]);
            baseMonthNum = baseDate.getMonth(); // This is the permanent base month (0-11)
        }
    }
    
    // If no BASE MONTH established, use completion date month as new BASE MONTH
    if (baseMonthNum === null) {
        baseMonthNum = completed.getMonth();
    }
    
    // Calculate which year's BASE MONTH cycle we should be in
    const currentYear = today.getFullYear();
    let targetYear = currentYear;
    
    // If we're past this year's base month, we might need next year's cycle
    if (today.getMonth() > baseMonthNum || (today.getMonth() === baseMonthNum && today.getDate() > 31)) {
        targetYear = currentYear + 1;
    } else if (today.getMonth() < baseMonthNum - 1) {
        // If we're way before the base month, we might still be in last year's cycle
        targetYear = currentYear;
    }
    
    // Create the current cycle's BASE MONTH (always 1st of the month)
    baseMonth = new Date(targetYear, baseMonthNum, 1);
    
    // Calculate critical dates from current cycle's BASE MONTH
    const baseExpiration = new Date(baseMonth.getFullYear(), baseMonth.getMonth() + 1, 0); // End of BASE MONTH
    const graceLate = new Date(baseMonth.getFullYear(), baseMonth.getMonth() + 2, 0); // End of grace month  
    const graceEarly = new Date(baseMonth.getFullYear(), baseMonth.getMonth() - 1, 1); // Start of early month
    const earlyWarning = new Date(baseExpiration);
    earlyWarning.setDate(earlyWarning.getDate() - 39); // 39 days before BASE MONTH expires
    
    if (today > graceLate) {
        return {
            status: 'expired',
            nextDue: baseExpiration,
            statusText: 'EXPIRED',
            statusClass: 'text-danger fw-bold',
            badgeClass: 'bg-dark text-white'
        };
    } else if (today >= graceEarly && today < baseMonth) {
        const daysEarly = Math.ceil((baseMonth - today) / (1000 * 60 * 60 * 24));
        return {
            status: 'grace-early',
            nextDue: baseExpiration,
            statusText: `In Grace EARLY Month (${daysEarly} days early)`,
            statusClass: 'text-success fw-bold',
            badgeClass: 'bg-success text-white'
        };
    } else if (today.getFullYear() === baseMonth.getFullYear() && today.getMonth() === baseMonth.getMonth()) {
        const daysInBaseMonth = Math.ceil((baseExpiration - today) / (1000 * 60 * 60 * 24));
        return {
            status: 'base-month',
            nextDue: baseExpiration,
            statusText: `BASE MONTH (${Math.abs(daysInBaseMonth)} days ${daysInBaseMonth >= 0 ? 'remaining' : 'overdue'})`,
            statusClass: 'text-warning fw-bold',
            badgeClass: 'bg-warning text-dark'
        };
    } else if (today > baseExpiration && today <= graceLate) {
        const daysOverdue = Math.ceil((today - baseExpiration) / (1000 * 60 * 60 * 24));
        return {
            status: 'grace-late',
            nextDue: baseExpiration,
            statusText: `In Grace LATE Month (${daysOverdue} days overdue)`,
            statusClass: 'text-danger fw-bold',
            badgeClass: 'bg-danger text-white'
        };
    } else if (today >= earlyWarning) {
        const daysUntilExpire = Math.ceil((baseExpiration - today) / (1000 * 60 * 60 * 24));
        return {
            status: 'early-warning',
            nextDue: baseExpiration,
            statusText: `39-Day Warning (${daysUntilExpire} days remaining)`,
            statusClass: 'text-info fw-bold',
            badgeClass: 'bg-info text-white'
        };
    } else {
        const daysUntilWarning = Math.ceil((earlyWarning - today) / (1000 * 60 * 60 * 24));
        return {
            status: 'current',
            nextDue: baseExpiration,
            statusText: `Current (${daysUntilWarning} days until warning)`,
            statusClass: 'text-success',
            badgeClass: 'bg-success text-white'
        };
    }
}

/**
 * Get training status badge for crew member name display
 */
function getTrainingStatusBadge(member) {
    const trainings = ['135299', '135297', '135293'];
    let worstStatus = null;
    let worstPriority = 0;
    
    // Priority: expired=5, grace-late=4, base-month=3, early-warning=2, grace-early=1, current=0
    const statusPriority = {
        'expired': 5,
        'grace-late': 4,
        'base-month': 3,
        'early-warning': 2,
        'grace-early': 1,
        'current': 0
    };
    
    trainings.forEach(trainingType => {
        const dateField = `training_${trainingType}`;
        if (member[dateField]) {
            const status = calculateTrainingStatus(member[dateField], trainingType, member);
            const priority = statusPriority[status.status] || 0;
            
            if (priority > worstPriority) {
                worstPriority = priority;
                worstStatus = status;
            }
        }
    });
    
    if (!worstStatus || worstStatus.status === 'current') {
        return '';
    }
    
    const badgeColors = {
        'early-warning': 'bg-info',
        'grace-early': 'bg-success',
        'base-month': 'bg-warning text-dark',
        'grace-late': 'bg-danger',
        'expired': 'bg-dark'
    };
    
    const badgeText = {
        'early-warning': '39d',
        'grace-early': 'GE',
        'base-month': 'BM',
        'grace-late': 'GL',
        'expired': 'EXP'
    };
    
    return `<span class="badge ${badgeColors[worstStatus.status]} ms-2" style="font-size: 0.6rem; padding: 0.2rem 0.4rem;" title="${worstStatus.statusText}">${badgeText[worstStatus.status]}</span>`;
}

/**
 * Format training dates with status indicators
 */
function renderTrainingDates(member) {
    const trainings = [
        { type: '135299', label: '135.299', date: member.training_135299, validity: '12 months' },
        { type: '135297', label: '135.297', date: member.training_135297, validity: '6 months' },
        { type: '135293', label: '135.293', date: member.training_135293, validity: '12 months' }
    ];
    
    return `
        <div class="training-dates">
            ${trainings.map(training => {
                const status = calculateTrainingStatus(training.date, training.type, member);
                const completedDate = training.date ? new Date(training.date).toLocaleDateString() : 'Not Completed';
                const nextDueDate = status.nextDue ? new Date(status.nextDue).toLocaleDateString() : 'N/A';
                
                const badgeText = {
                    'current': 'Current',
                    'early-warning': '39 Day Warning',
                    'grace-early': 'Grace Early',
                    'base-month': 'Base Month',
                    'grace-late': 'Grace Late',
                    'expired': 'Expired',
                    'not-completed': 'Not Complete'
                };
                
                return `
                    <div class="training-item mb-3 p-3" style="background: rgba(255,255,255,0.05); border-radius: 8px; border-left: 4px solid ${
                        status.status === 'current' ? '#28a745' :
                        status.status === 'early-warning' ? '#17a2b8' :
                        status.status === 'grace-early' ? '#28a745' :
                        status.status === 'base-month' ? '#ffc107' :
                        status.status === 'grace-late' ? '#dc3545' :
                        status.status === 'expired' ? '#343a40' : '#6c757d'
                    }">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <strong style="font-size: 1.1rem;">${training.label}</strong>
                            <span class="badge ${status.badgeClass || 'bg-secondary'}">${badgeText[status.status] || status.status}</span>
                        </div>
                        <div class="small">
                            <div class="mb-1"><strong>Completed:</strong> ${completedDate}</div>
                            <div class="mb-1"><strong>Next Due:</strong> ${nextDueDate}</div>
                            <div class="mb-1 ${status.statusClass}" style="font-weight: 600;">${status.statusText}</div>
                            <div class="text-muted" style="font-size: 0.85rem;">Valid for ${training.validity}</div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

/**
 * Format phone input as user types
 */
function formatPhoneInput(input) {
    // Get just the digits
    const digits = input.value.replace(/\D/g, '');
    
    // Format based on length
    let formatted = '';
    if (digits.length >= 6) {
        formatted = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
    } else if (digits.length >= 3) {
        formatted = `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    } else if (digits.length > 0) {
        formatted = `(${digits}`;
    }
    
    // Set the formatted value
    input.value = formatted;
}

/**
 * Initialize the settings page
 */
document.addEventListener('DOMContentLoaded', function() {
    loadCrewMembers();
    initializeEventListeners();
    
    // Check if we need to auto-open a specific pilot from URL
    const urlParams = new URLSearchParams(window.location.search);
    const pilotId = urlParams.get('pilot');
    if (pilotId) {
        setTimeout(() => {
            editCrewMember(parseInt(pilotId));
        }, 500);
    }
});

/**
 * Load crew members from API
 */
async function loadCrewMembers() {
    showLoading(true);
    
    try {
        console.log('📊 Loading crew members...');
        
        const response = await fetch('/api/pilots');
        crewMembers = await response.json();
        
        console.log(`✅ Loaded ${crewMembers.length} crew members`);
        
        renderCrewMembers();
        renderContactsDirectory();
        updateCrewCount();
        
    } catch (error) {
        console.error('❌ Error loading crew members:', error);
        showToast('Error loading crew members', 'error');
    } finally {
        showLoading(false);
    }
}

/**
 * Render crew members list
 */
function renderCrewMembers() {
    const container = document.getElementById('crewMembersList');
    
    if (crewMembers.length === 0) {
        container.innerHTML = `
            <div class="text-center py-5">
                <i class="fas fa-users fa-3x text-muted mb-3"></i>
                <h5 class="text-muted">No crew members found</h5>
                <p class="text-muted">Add your first crew member to get started</p>
                <button class="btn btn-primary" onclick="showAddCrewModal()">
                    <i class="fas fa-user-plus me-2"></i>Add Crew Member
                </button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = '';
    crewMembers.forEach(member => {
        const memberCard = createCrewMemberCard(member);
        container.appendChild(memberCard);
    });
}

/**
 * Create crew member card element
 */
function createCrewMemberCard(member) {
    const card = document.createElement('div');
    card.className = `crew-member-card ${member.status || 'active'}`;
    
    const statusBadge = getStatusBadge(member.status || 'active');
    const fullName = `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.username;
    
    card.innerHTML = `
        <div class="d-flex justify-content-between align-items-start">
            <div class="flex-grow-1">
                <div class="d-flex align-items-center mb-2">
                    <h5 class="mb-0 me-3">${fullName}${getTrainingStatusBadge(member)}</h5>
                    ${statusBadge}
                </div>
                <div class="contact-info">
                    <div class="contact-item">
                        <i class="fas fa-id-badge"></i>
                        <span>${member.employee_id || 'N/A'}</span>
                    </div>
                    <div class="contact-item">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>${member.base_location || 'N/A'}</span>
                    </div>
                    <div class="contact-item">
                        <i class="fas fa-user-tie"></i>
                        <span>${member.pilot_position || 'N/A'}</span>
                    </div>
                    <div class="contact-item">
                        <i class="fas fa-envelope"></i>
                        <span>${member.email || member.work_email || 'N/A'}</span>
                    </div>
                    <div class="contact-item">
                        <i class="fas fa-phone"></i>
                        <span>${formatPhoneNumber(member.work_phone) || 'N/A'}</span>
                    </div>
                    <div class="contact-item">
                        <i class="fas fa-mobile-alt"></i>
                        <span>${formatPhoneNumber(member.personal_phone) || 'N/A'}</span>
                    </div>
                </div>
                ${renderTrainingDates(member)}
            </div>
            <div class="d-flex flex-column gap-2 ms-3">
                <button class="btn btn-sm btn-primary" onclick="editCrewMember(${member.id})">
                    <i class="fas fa-edit"></i>
                </button>
                ${renderActionButtons(member)}
            </div>
        </div>
    `;
    
    return card;
}

// Removed - renderTrainingDates function is now above with status calculations

/**
 * Render action buttons based on status
 */
function renderActionButtons(member) {
    const status = member.status || 'active';
    
    switch (status) {
        case 'active':
            return `
                <button class="btn btn-sm btn-warning" onclick="suspendCrewMember(${member.id})">
                    <i class="fas fa-pause"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="removeCrewMember(${member.id})">
                    <i class="fas fa-user-times"></i>
                </button>
            `;
        case 'suspended':
            return `
                <button class="btn btn-sm btn-success" onclick="reactivateCrewMember(${member.id})">
                    <i class="fas fa-play"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="removeCrewMember(${member.id})">
                    <i class="fas fa-user-times"></i>
                </button>
            `;
        case 'removed':
            return `
                <button class="btn btn-sm btn-success" onclick="reactivateCrewMember(${member.id})">
                    <i class="fas fa-undo"></i>
                </button>
            `;
        default:
            return '';
    }
}

/**
 * Get status badge
 */
function getStatusBadge(status) {
    const badges = {
        active: '<span class="badge active">Active</span>',
        suspended: '<span class="badge suspended">Suspended</span>',
        removed: '<span class="badge removed">Removed</span>'
    };
    return badges[status] || badges.active;
}

/**
 * Render contacts directory
 */
function renderContactsDirectory() {
    const container = document.getElementById('contactsList');
    let filteredMembers = [...crewMembers];
    
    // Apply search filter
    const searchTerm = document.getElementById('contactSearch')?.value.toLowerCase() || '';
    if (searchTerm) {
        filteredMembers = filteredMembers.filter(member => {
            const fullName = `${member.first_name || ''} ${member.last_name || ''}`.trim().toLowerCase();
            const email = (member.email || member.work_email || '').toLowerCase();
            return fullName.includes(searchTerm) || email.includes(searchTerm);
        });
    }
    
    // Apply status filter
    const statusFilter = document.getElementById('statusFilter')?.value || '';
    if (statusFilter) {
        filteredMembers = filteredMembers.filter(member => (member.status || 'active') === statusFilter);
    }
    
    if (filteredMembers.length === 0) {
        container.innerHTML = `
            <div class="text-center py-5">
                <i class="fas fa-search fa-3x text-muted mb-3"></i>
                <h5 class="text-muted">No contacts found</h5>
                <p class="text-muted">Try adjusting your search or filter criteria</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = '';
    filteredMembers.forEach(member => {
        const contactCard = createContactCard(member);
        container.appendChild(contactCard);
    });
}

/**
 * Create contact card
 */
function createContactCard(member) {
    const card = document.createElement('div');
    card.className = 'crew-member-card';
    
    const fullName = `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.username;
    const statusBadge = getStatusBadge(member.status || 'active');
    
    card.innerHTML = `
        <div class="row">
            <div class="col-md-6">
                <div class="d-flex align-items-center mb-3">
                    <h5 class="mb-0 me-3">${fullName}${getTrainingStatusBadge(member)}</h5>
                    ${statusBadge}
                </div>
                <div class="contact-info">
                    <div class="contact-item">
                        <i class="fas fa-envelope"></i>
                        <a href="mailto:${member.email || member.work_email || ''}" class="text-decoration-none">
                            ${member.email || member.work_email || 'N/A'}
                        </a>
                    </div>
                    <div class="contact-item">
                        <i class="fas fa-envelope-open"></i>
                        <a href="mailto:${member.personal_email || ''}" class="text-decoration-none">
                            ${member.personal_email || 'N/A'}
                        </a>
                    </div>
                </div>
            </div>
            <div class="col-md-6">
                <div class="contact-info">
                    <div class="contact-item">
                        <i class="fas fa-phone"></i>
                        <a href="tel:${member.work_phone || ''}" class="text-decoration-none">
                            ${formatPhoneNumber(member.work_phone) || 'N/A'}
                        </a>
                    </div>
                    <div class="contact-item">
                        <i class="fas fa-mobile-alt"></i>
                        <a href="tel:${member.personal_phone || ''}" class="text-decoration-none">
                            ${formatPhoneNumber(member.personal_phone) || 'N/A'}
                        </a>
                    </div>
                    <div class="contact-item">
                        <i class="fas fa-birthday-cake"></i>
                        <span>${member.date_of_birth ? formatDate(member.date_of_birth) : 'N/A'}</span>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    return card;
}

/**
 * Show add crew member modal
 */
function showAddCrewModal() {
    editingCrewMember = null;
    document.getElementById('crewMemberModalTitle').textContent = 'Add Crew Member';
    document.getElementById('crewMemberForm').reset();
    document.getElementById('crewMemberId').value = '';
    
    const modal = new bootstrap.Modal(document.getElementById('crewMemberModal'));
    modal.show();
}

/**
 * Edit crew member
 */
function editCrewMember(id) {
    editingCrewMember = crewMembers.find(m => m.id === id);
    if (!editingCrewMember) return;
    
    document.getElementById('crewMemberModalTitle').textContent = 'Edit Crew Member';
    
    // Populate form fields with debug logging
    console.log('📝 Populating edit form with data:', editingCrewMember);
    
    document.getElementById('crewMemberId').value = editingCrewMember.id;
    document.getElementById('firstName').value = editingCrewMember.first_name || '';
    document.getElementById('lastName').value = editingCrewMember.last_name || '';
    document.getElementById('workPhone').value = formatPhoneNumber(editingCrewMember.work_phone) || '';
    document.getElementById('personalPhone').value = formatPhoneNumber(editingCrewMember.personal_phone) || '';
    document.getElementById('workEmail').value = editingCrewMember.work_email || editingCrewMember.email || '';
    document.getElementById('personalEmail').value = editingCrewMember.personal_email || '';
    document.getElementById('dateOfBirth').value = editingCrewMember.date_of_birth || '';
    document.getElementById('training135299').value = editingCrewMember.training_135299 || '';
    document.getElementById('training135293').value = editingCrewMember.training_135293 || '';
    document.getElementById('training135297').value = editingCrewMember.training_135297 || '';
    
    // Add event listeners to automatically manage BASE MONTH when training dates change
    ['135299', '135293', '135297'].forEach(type => {
        const trainingInput = document.getElementById(`training${type}`);
        if (trainingInput) {
            trainingInput.addEventListener('change', updateBaseMontWhenTrainingChanges);
        }
    });
    
    // BASE MONTH fields - show the full date that established the BASE MONTH
    document.getElementById('baseMonth135299').value = editingCrewMember.base_month_135299 || '';
    document.getElementById('baseMonth135293').value = editingCrewMember.base_month_135293 || '';
    document.getElementById('baseMonth135297').value = editingCrewMember.base_month_135297 || '';
    document.getElementById('baseLocation').value = editingCrewMember.base_location || '';
    document.getElementById('employeeId').value = editingCrewMember.employee_id || '';
    document.getElementById('pilotPosition').value = editingCrewMember.pilot_position || 'PIC';
    
    // Address fields
    document.getElementById('streetAddress').value = editingCrewMember.street_address || '';
    document.getElementById('city').value = editingCrewMember.city || '';
    document.getElementById('state').value = editingCrewMember.state || '';
    document.getElementById('zipCode').value = editingCrewMember.zip_code || '';
    document.getElementById('country').value = editingCrewMember.country || 'United States';
    
    console.log('📝 Form populated - Work Phone:', document.getElementById('workPhone').value);
    console.log('📝 Form populated - Work Email:', document.getElementById('workEmail').value);
    
    const modal = new bootstrap.Modal(document.getElementById('crewMemberModal'));
    modal.show();
}

/**
 * Save crew member
 */
async function saveCrewMember() {
    console.log('💾 Save crew member function called');
    
    const form = document.getElementById('crewMemberForm');
    if (!form.checkValidity()) {
        console.log('❌ Form validation failed');
        form.reportValidity();
        return;
    }
    
    console.log('✅ Form validation passed');
    showLoading(true);
    
    try {
        const formData = {
            first_name: document.getElementById('firstName').value,
            last_name: document.getElementById('lastName').value,
            work_phone: document.getElementById('workPhone').value,
            personal_phone: document.getElementById('personalPhone').value,
            email: document.getElementById('workEmail').value,
            work_email: document.getElementById('workEmail').value,
            personal_email: document.getElementById('personalEmail').value,
            date_of_birth: document.getElementById('dateOfBirth').value || null,
            training_135299: document.getElementById('training135299').value || null,
            training_135293: document.getElementById('training135293').value || null,
            training_135297: document.getElementById('training135297').value || null,
            base_month_135299: document.getElementById('baseMonth135299').value || null,
            base_month_135293: document.getElementById('baseMonth135293').value || null,
            base_month_135297: document.getElementById('baseMonth135297').value || null,
            base_location: document.getElementById('baseLocation').value,
            employee_id: document.getElementById('employeeId').value,
            pilot_position: document.getElementById('pilotPosition').value,
            view_in_schedule: document.getElementById('viewInSchedule').checked,
            street_address: document.getElementById('streetAddress').value || null,
            city: document.getElementById('city').value || null,
            state: document.getElementById('state').value || null,
            zip_code: document.getElementById('zipCode').value || null,
            country: document.getElementById('country').value || null,
            username: (document.getElementById('firstName').value + document.getElementById('lastName').value).toLowerCase().replace(/\s+/g, ''),
            is_active: true
        };
        
        const id = document.getElementById('crewMemberId').value;
        const isEditing = id && id !== '';
        
        const url = isEditing ? `/api/pilots/${id}` : '/api/pilots';
        const method = isEditing ? 'PUT' : 'POST';
        
        console.log(`🔧 ${method} request to ${url}:`, formData);
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        console.log(`📡 Response status: ${response.status}`);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error(`❌ HTTP error! status: ${response.status}, body: ${errorText}`);
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('✅ Save result:', result);
        
        showToast(isEditing ? 'Crew member updated successfully' : 'Crew member added successfully', 'success');
        
        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('crewMemberModal'));
        modal.hide();
        
        // Reload data and ensure UI updates
        console.log('🔄 Reloading crew members data...');
        await loadCrewMembers();
        console.log('✅ Crew members data reloaded');
        
    } catch (error) {
        console.error('❌ Error saving crew member:', error);
        showToast('Error saving crew member', 'error');
    } finally {
        showLoading(false);
    }
}

/**
 * Suspend crew member
 */
function suspendCrewMember(id) {
    const member = crewMembers.find(m => m.id === id);
    if (!member) return;
    
    const fullName = `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.username;
    
    showConfirmation(
        'Suspend Crew Member',
        `Are you sure you want to suspend ${fullName}? They will remain in the system but be marked as unavailable for scheduling.`,
        () => updateCrewMemberStatus(id, 'suspended')
    );
}

/**
 * Remove crew member
 */
function removeCrewMember(id) {
    const member = crewMembers.find(m => m.id === id);
    if (!member) return;
    
    const fullName = `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.username;
    
    showConfirmation(
        'Remove Crew Member',
        `Are you sure you want to remove ${fullName}? Their schedule will remain intact but they will be marked as removed. You can transfer their schedule to a new member later.`,
        () => updateCrewMemberStatus(id, 'removed')
    );
}

/**
 * Reactivate crew member
 */
function reactivateCrewMember(id) {
    const member = crewMembers.find(m => m.id === id);
    if (!member) return;
    
    const fullName = `${member.first_name || ''} ${member.last_name || ''}`.trim() || member.username;
    
    showConfirmation(
        'Reactivate Crew Member',
        `Are you sure you want to reactivate ${fullName}? They will be marked as active and available for scheduling.`,
        () => updateCrewMemberStatus(id, 'active')
    );
}

/**
 * Update crew member status
 */
async function updateCrewMemberStatus(id, status) {
    showLoading(true);
    
    try {
        const response = await fetch(`/api/pilots/${id}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: status })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const statusLabels = {
            active: 'activated',
            suspended: 'suspended',
            removed: 'removed'
        };
        
        showToast(`Crew member ${statusLabels[status]} successfully`, 'success');
        await loadCrewMembers();
        
    } catch (error) {
        console.error('❌ Error updating crew member status:', error);
        showToast('Error updating crew member status', 'error');
    } finally {
        showLoading(false);
    }
}

/**
 * Initialize event listeners
 */
function initializeEventListeners() {
    // Search and filter for contacts
    const contactSearch = document.getElementById('contactSearch');
    if (contactSearch) {
        contactSearch.addEventListener('input', renderContactsDirectory);
    }
    
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) {
        statusFilter.addEventListener('change', renderContactsDirectory);
    }
    
    // Tab change handlers
    const tabButtons = document.querySelectorAll('[data-bs-toggle="pill"]');
    tabButtons.forEach(button => {
        button.addEventListener('shown.bs.tab', function(e) {
            const target = e.target.getAttribute('data-bs-target');
            if (target === '#contacts') {
                renderContactsDirectory();
            }
        });
    });
}

/**
 * Update crew count
 */
function updateCrewCount() {
    const activeCount = crewMembers.filter(m => (m.status || 'active') === 'active').length;
    const crewCountElement = document.getElementById('crewCount');
    if (crewCountElement) {
        crewCountElement.textContent = activeCount;
    }
}

/**
 * Show confirmation dialog
 */
function showConfirmation(title, message, onConfirm) {
    document.getElementById('confirmationTitle').textContent = title;
    document.getElementById('confirmationMessage').textContent = message;
    
    const confirmBtn = document.getElementById('confirmActionBtn');
    confirmBtn.onclick = () => {
        const modal = bootstrap.Modal.getInstance(document.getElementById('confirmationModal'));
        modal.hide();
        onConfirm();
    };
    
    const modal = new bootstrap.Modal(document.getElementById('confirmationModal'));
    modal.show();
}

/**
 * Show loading overlay
 */
function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    overlay.style.display = show ? 'flex' : 'none';
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
    const toastContainer = document.querySelector('.toast-container');
    
    const toast = document.createElement('div');
    toast.className = `toast show`;
    toast.setAttribute('role', 'alert');
    
    const bgClass = type === 'success' ? 'bg-success' : 
                   type === 'error' ? 'bg-danger' : 
                   type === 'warning' ? 'bg-warning' : 'bg-info';
    
    toast.innerHTML = `
        <div class="toast-header ${bgClass} text-white">
            <strong class="me-auto">FLAPS Settings</strong>
            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>
        </div>
        <div class="toast-body">
            ${message}
        </div>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        toast.remove();
    }, 5000);
}

/**
 * Format date for display
 */
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
}

/**
 * Check if training was completed within grace windows and manage BASE MONTH
 */
function manageBaseMontHandling(completedDate, trainingType, member) {
    if (!completedDate) return null;
    
    const completed = new Date(completedDate);
    
    // Check if BASE MONTH is already established
    const baseMonthField = `base_month_${trainingType}`;
    const existingBaseMonth = member[baseMonthField];
    
    if (!existingBaseMonth) {
        // No BASE MONTH established - first training completion sets it
        return completedDate;
    }
    
    // BASE MONTH exists - check if new completion is within grace windows
    const baseDate = new Date(existingBaseMonth);
    const baseMonthNum = baseDate.getMonth(); // Permanent base month (0-11)
    
    // Calculate current year's grace windows around the established BASE MONTH
    const currentYear = new Date().getFullYear();
    const graceEarly = new Date(currentYear, baseMonthNum - 1, 1); // Start of early month
    const graceLate = new Date(currentYear, baseMonthNum + 2, 0); // End of late month
    
    // Check if completion is within this year's grace windows
    if (completed >= graceEarly && completed <= graceLate) {
        // Within grace - keep existing BASE MONTH
        return existingBaseMonth;
    } else {
        // Outside grace - new completion establishes new BASE MONTH
        return completedDate;
    }
}

/**
 * Auto-update BASE MONTH when training dates change
 */
function updateBaseMontWhenTrainingChanges() {
    const trainingTypes = ['135299', '135293', '135297'];
    
    trainingTypes.forEach(type => {
        const trainingInput = document.getElementById(`training${type}`);
        const baseMonthInput = document.getElementById(`baseMonth${type}`);
        
        if (trainingInput && baseMonthInput && trainingInput.value) {
            const newBaseMonth = manageBaseMontHandling(
                trainingInput.value, 
                type, 
                editingCrewMember || {}
            );
            if (newBaseMonth) {
                baseMonthInput.value = newBaseMonth;
            }
        }
    });
}