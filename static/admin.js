// Admin interface JavaScript for FLAPS team management

let currentTailId = null;
let commanders = [];
let tails = [];

// Initialize admin interface
document.addEventListener('DOMContentLoaded', function() {
    loadOverviewData();
    loadTailNumbers();
    loadCommanders();
    loadTransfers();
});

// Load overview statistics
async function loadOverviewData() {
    try {
        const response = await fetch('/api/admin/overview');
        const data = await response.json();
        
        document.getElementById('totalTails').textContent = data.total_tails || 0;
        document.getElementById('totalCommanders').textContent = data.total_commanders || 0;
        document.getElementById('totalCrewMembers').textContent = data.total_crew_members || 0;
        document.getElementById('pendingTransfers').textContent = data.pending_transfers || 0;
        
        displayTeamStructure(data.team_structure || []);
    } catch (error) {
        console.error('Error loading overview data:', error);
    }
}

// Display team structure overview
function displayTeamStructure(teams) {
    const container = document.getElementById('teamStructure');
    if (!teams.length) {
        container.innerHTML = '<p class="text-muted">No teams configured yet.</p>';
        return;
    }
    
    let html = '';
    teams.forEach(team => {
        html += `
            <div class="commander-card">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h5><i class="fas fa-plane me-2"></i>${team.tail_number}</h5>
                        <p class="mb-1">Commander: ${team.commander_name || 'Unassigned'}</p>
                        <small class="text-muted">${team.aircraft_type || 'Unknown type'}</small>
                    </div>
                    <div class="text-end">
                        <span class="badge bg-primary">${team.member_count} Members</span>
                    </div>
                </div>
                ${team.members && team.members.length > 0 ? `
                    <div class="team-member-list">
                        <small class="text-muted">Team Members:</small>
                        <div class="mt-1">
                            ${team.members.map(member => 
                                `<span class="badge bg-secondary me-1">${member.name} (${member.role})</span>`
                            ).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Load tail numbers
async function loadTailNumbers() {
    try {
        const response = await fetch('/api/admin/tails');
        tails = await response.json();
        displayTailNumbers(tails);
    } catch (error) {
        console.error('Error loading tail numbers:', error);
    }
}

// Display tail numbers table
function displayTailNumbers(tailNumbers) {
    const tbody = document.getElementById('tailsTableBody');
    if (!tailNumbers.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No tail numbers configured</td></tr>';
        return;
    }
    
    tbody.innerHTML = tailNumbers.map(tail => `
        <tr>
            <td><strong>${tail.tail_number}</strong></td>
            <td>${tail.aircraft_type || 'N/A'}</td>
            <td>${tail.commander_name || '<span class="text-warning">Unassigned</span>'}</td>
            <td>
                <span class="badge bg-info">${tail.member_count || 0} members</span>
            </td>
            <td>
                <span class="status-badge status-${tail.is_active ? 'active' : 'suspended'}">
                    ${tail.is_active ? 'Active' : 'Inactive'}
                </span>
            </td>
            <td>
                ${!tail.commander_id ? `
                    <button class="btn btn-sm btn-primary" onclick="openAssignCommander('${tail.id}', '${tail.tail_number}')">
                        <i class="fas fa-user-plus me-1"></i>Assign Commander
                    </button>
                ` : `
                    <button class="btn btn-sm btn-warning" onclick="openAssignCommander('${tail.id}', '${tail.tail_number}')">
                        <i class="fas fa-user-edit me-1"></i>Change Commander
                    </button>
                `}
                <button class="btn btn-sm btn-outline-danger ms-1" onclick="toggleTailStatus('${tail.id}', ${tail.is_active})">
                    <i class="fas fa-${tail.is_active ? 'pause' : 'play'} me-1"></i>
                    ${tail.is_active ? 'Deactivate' : 'Activate'}
                </button>
            </td>
        </tr>
    `).join('');
}

// Load commanders
async function loadCommanders() {
    try {
        const response = await fetch('/api/admin/commanders');
        commanders = await response.json();
        displayCommanders(commanders);
        populateCommanderSelects();
    } catch (error) {
        console.error('Error loading commanders:', error);
    }
}

// Display commanders
function displayCommanders(commanderList) {
    const container = document.getElementById('commandersList');
    if (!commanderList.length) {
        container.innerHTML = '<p class="text-muted">No commanders available.</p>';
        return;
    }
    
    container.innerHTML = commanderList.map(commander => `
        <div class="commander-card">
            <div class="d-flex justify-content-between align-items-center">
                <div>
                    <h5>${commander.first_name} ${commander.last_name}</h5>
                    <p class="mb-1">${commander.email}</p>
                    <small class="text-muted">
                        Username: ${commander.username} • 
                        Assigned to: ${commander.assigned_tail || 'No assignment'}
                        ${commander.team_count ? ` • ${commander.team_count} team members` : ''}
                    </small>
                </div>
                <div class="text-end">
                    <span class="status-badge status-${commander.active ? 'active' : 'suspended'}">
                        ${commander.active ? 'Active' : 'Inactive'}
                    </span>
                    <div class="mt-2">
                        <button class="btn btn-sm btn-outline-warning" onclick="editCommander('${commander.id}')">
                            <i class="fas fa-edit me-1"></i>Edit
                        </button>
                        <button class="btn btn-sm btn-outline-${commander.active ? 'danger' : 'success'} ms-1" 
                                onclick="toggleCommanderStatus('${commander.id}', ${commander.active})">
                            <i class="fas fa-${commander.active ? 'pause' : 'play'} me-1"></i>
                            ${commander.active ? 'Suspend' : 'Activate'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Populate commander select dropdowns
function populateCommanderSelects() {
    const selects = ['commanderSelect', 'assignCommanderSelect'];
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (select) {
            select.innerHTML = '<option value="">Select a commander...</option>' +
                commanders.map(commander => 
                    `<option value="${commander.id}">${commander.first_name} ${commander.last_name} (${commander.email})</option>`
                ).join('');
        }
    });
}

// Load transfer requests
async function loadTransfers() {
    try {
        const response = await fetch('/api/admin/transfers');
        const transfers = await response.json();
        displayTransfers(transfers);
    } catch (error) {
        console.error('Error loading transfers:', error);
    }
}

// Display transfer requests
function displayTransfers(transfers) {
    const tbody = document.getElementById('transfersTableBody');
    if (!transfers.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No transfer requests</td></tr>';
        return;
    }
    
    tbody.innerHTML = transfers.map(transfer => `
        <tr>
            <td>${transfer.user_name}</td>
            <td>${transfer.from_commander_name}</td>
            <td>${transfer.to_commander_name}</td>
            <td>${new Date(transfer.requested_at).toLocaleDateString()}</td>
            <td>
                <span class="status-badge status-${transfer.status}">
                    ${transfer.status.charAt(0).toUpperCase() + transfer.status.slice(1)}
                </span>
            </td>
            <td>
                ${transfer.status === 'pending' ? `
                    <button class="btn btn-sm btn-success" onclick="approveTransfer('${transfer.id}')">
                        <i class="fas fa-check me-1"></i>Approve
                    </button>
                    <button class="btn btn-sm btn-danger ms-1" onclick="rejectTransfer('${transfer.id}')">
                        <i class="fas fa-times me-1"></i>Reject
                    </button>
                ` : `
                    <span class="text-muted">Completed</span>
                `}
            </td>
        </tr>
    `).join('');
}

// Add new tail number
async function addTailNumber() {
    const tailNumber = document.getElementById('tailNumber').value.trim();
    const aircraftType = document.getElementById('aircraftType').value.trim();
    const commanderId = document.getElementById('commanderSelect').value;
    
    if (!tailNumber) {
        alert('Please enter a tail number');
        return;
    }
    
    try {
        const response = await fetch('/api/admin/tails', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                tail_number: tailNumber,
                aircraft_type: aircraftType,
                commander_id: commanderId || null
            })
        });
        
        if (response.ok) {
            bootstrap.Modal.getInstance(document.getElementById('addTailModal')).hide();
            document.getElementById('addTailForm').reset();
            loadTailNumbers();
            loadOverviewData();
            showToast('Tail number added successfully', 'success');
        } else {
            const error = await response.json();
            alert(error.message || 'Failed to add tail number');
        }
    } catch (error) {
        console.error('Error adding tail number:', error);
        alert('Failed to add tail number');
    }
}

// Open assign commander modal
function openAssignCommander(tailId, tailNumber) {
    currentTailId = tailId;
    document.getElementById('assignTailName').textContent = tailNumber;
    bootstrap.Modal.getOrCreateInstance(document.getElementById('assignCommanderModal')).show();
}

// Assign commander to tail
async function assignCommander() {
    const commanderId = document.getElementById('assignCommanderSelect').value;
    
    if (!commanderId) {
        alert('Please select a commander');
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/tails/${currentTailId}/commander`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ commander_id: commanderId })
        });
        
        if (response.ok) {
            bootstrap.Modal.getInstance(document.getElementById('assignCommanderModal')).hide();
            loadTailNumbers();
            loadOverviewData();
            showToast('Commander assigned successfully', 'success');
        } else {
            const error = await response.json();
            alert(error.message || 'Failed to assign commander');
        }
    } catch (error) {
        console.error('Error assigning commander:', error);
        alert('Failed to assign commander');
    }
}

// Toggle tail number status
async function toggleTailStatus(tailId, currentStatus) {
    const action = currentStatus ? 'deactivate' : 'activate';
    if (!confirm(`Are you sure you want to ${action} this tail number?`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/tails/${tailId}/status`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_active: !currentStatus })
        });
        
        if (response.ok) {
            loadTailNumbers();
            loadOverviewData();
            showToast(`Tail number ${action}d successfully`, 'success');
        } else {
            const error = await response.json();
            alert(error.message || `Failed to ${action} tail number`);
        }
    } catch (error) {
        console.error(`Error ${action}ing tail number:`, error);
        alert(`Failed to ${action} tail number`);
    }
}

// Approve transfer request
async function approveTransfer(transferId) {
    if (!confirm('Are you sure you want to approve this transfer?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/transfers/${transferId}/approve`, {
            method: 'POST'
        });
        
        if (response.ok) {
            loadTransfers();
            loadOverviewData();
            showToast('Transfer approved successfully', 'success');
        } else {
            const error = await response.json();
            alert(error.message || 'Failed to approve transfer');
        }
    } catch (error) {
        console.error('Error approving transfer:', error);
        alert('Failed to approve transfer');
    }
}

// Reject transfer request
async function rejectTransfer(transferId) {
    if (!confirm('Are you sure you want to reject this transfer?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/transfers/${transferId}/reject`, {
            method: 'POST'
        });
        
        if (response.ok) {
            loadTransfers();
            showToast('Transfer rejected', 'info');
        } else {
            const error = await response.json();
            alert(error.message || 'Failed to reject transfer');
        }
    } catch (error) {
        console.error('Error rejecting transfer:', error);
        alert('Failed to reject transfer');
    }
}

// Show toast notification
function showToast(message, type = 'info') {
    // Create toast if it doesn't exist
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container position-fixed top-0 end-0 p-3';
        document.body.appendChild(toastContainer);
    }
    
    const toastEl = document.createElement('div');
    toastEl.className = `toast align-items-center text-bg-${type} border-0`;
    toastEl.setAttribute('role', 'alert');
    toastEl.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">${message}</div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    
    toastContainer.appendChild(toastEl);
    const toast = new bootstrap.Toast(toastEl);
    toast.show();
    
    // Remove toast element after it's hidden
    toastEl.addEventListener('hidden.bs.toast', () => {
        toastEl.remove();
    });
}

// Add new commander
async function addCommander() {
    const username = document.getElementById('commanderUsername').value.trim();
    const firstName = document.getElementById('commanderFirstName').value.trim();
    const lastName = document.getElementById('commanderLastName').value.trim();
    const email = document.getElementById('commanderEmail').value.trim();
    const tempPassword = document.getElementById('commanderTempPassword').value.trim();
    
    if (!username || !firstName || !lastName || !email || !tempPassword) {
        alert('Please fill in all required fields');
        return;
    }
    
    try {
        const response = await fetch('/api/admin/commanders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: username,
                first_name: firstName,
                last_name: lastName,
                email: email,
                temp_password: tempPassword
            })
        });
        
        if (response.ok) {
            bootstrap.Modal.getInstance(document.getElementById('addCommanderModal')).hide();
            document.getElementById('addCommanderForm').reset();
            loadCommanders();
            loadOverviewData();
            showToast('Commander added successfully', 'success');
        } else {
            const error = await response.json();
            console.error('Server error:', error);
            alert(error.error || error.message || 'Failed to add commander');
        }
    } catch (error) {
        console.error('Error adding commander:', error);
        alert('Failed to add commander');
    }
}

// Toggle commander status
async function toggleCommanderStatus(commanderId, currentStatus) {
    const action = currentStatus ? 'suspend' : 'activate';
    if (!confirm(`Are you sure you want to ${action} this commander?`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/admin/commanders/${commanderId}/status`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_active: !currentStatus })
        });
        
        if (response.ok) {
            loadCommanders();
            loadOverviewData();
            showToast(`Commander ${action}d successfully`, 'success');
        } else {
            const error = await response.json();
            alert(error.error || `Failed to ${action} commander`);
        }
    } catch (error) {
        console.error(`Error ${action}ing commander:`, error);
        alert(`Failed to ${action} commander`);
    }
}

// Edit commander (placeholder for future enhancement)
function editCommander(commanderId) {
    alert('Commander editing functionality coming soon!');
}