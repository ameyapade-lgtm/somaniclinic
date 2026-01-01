// API Configuration
const API_BASE = 'api/';

// State Management
let currentUser = null;
let appointments = [];
let doctors = [];
let slots = [];

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    checkSession();
    lucide.createIcons();
});

// ============= AUTHENTICATION =============

function togglePassword() {
    const passwordInput = document.getElementById('loginPassword');
    const eyeIcon = document.getElementById('eyeIcon');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeIcon.setAttribute('data-lucide', 'eye-off');
    } else {
        passwordInput.type = 'password';
        eyeIcon.setAttribute('data-lucide', 'eye');
    }
    lucide.createIcons();
}

async function handleLogin() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    if (!username || !password) {
        showToast('Please enter both username and password', 'error');
        return;
    }
    
    try {
        const response = await fetch(API_BASE + 'auth.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            sessionStorage.setItem('user', JSON.stringify(currentUser));
            showDashboard();
            loadDashboardData();
            showToast('Login successful!', 'success');
        } else {
            showToast(data.message || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showToast('Connection error. Please try again.', 'error');
    }
}

async function handleLogout() {
    try {
        await fetch(API_BASE + 'auth.php?action=logout', { method: 'POST' });
    } catch (error) {
        console.error('Logout error:', error);
    }
    
    sessionStorage.removeItem('user');
    currentUser = null;
    showLogin();
    showToast('Logged out successfully', 'success');
}

async function checkSession() {
    try {
        const response = await fetch(API_BASE + 'auth.php?action=check');
        const data = await response.json();
        
        if (data.success && data.authenticated) {
            currentUser = data.user;
            sessionStorage.setItem('user', JSON.stringify(currentUser));
            showDashboard();
            loadDashboardData();
        } else {
            showLogin();
        }
    } catch (error) {
        console.error('Session check error:', error);
        showLogin();
    }
}

function showLogin() {
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('mainDashboard').style.display = 'none';
}

function showDashboard() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('mainDashboard').style.display = 'block';
    if (currentUser) {
        document.getElementById('usernameDisplay').textContent = currentUser.username;
    }
}

// ============= NAVIGATION =============

function navigateTo(page) {
    // Update active nav button
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    const targetBtn = document.querySelector(`.nav-btn[data-page="${page}"]`);
    if (targetBtn) {
        targetBtn.classList.add('active');
    }
    
    // Show correct page
    document.querySelectorAll('.page').forEach(p => {
        p.classList.remove('active');
    });
    const targetPage = document.getElementById(`${page}Page`);
    if (targetPage) {
        targetPage.classList.add('active');
    }
    
    // Close mobile menu
    document.getElementById('navLinks').classList.remove('mobile-open');
    const navRight = document.querySelector('.nav-right');
    if (navRight) {
        navRight.classList.remove('mobile-open');
    }
    
    // Load page data
    switch(page) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'appointments':
            loadAppointments();
            break;
        case 'slots':
            loadSlots();
            break;
        case 'doctors':
            loadDoctors();
            break;
    }
    
    lucide.createIcons();
}

function toggleMobileMenu() {
    document.getElementById('navLinks').classList.toggle('mobile-open');
    const navRight = document.querySelector('.nav-right');
    if (navRight) {
        navRight.classList.toggle('mobile-open');
    }
}

// ============= DASHBOARD =============

async function loadDashboardData() {
    try {
        const response = await fetch(API_BASE + 'dashboard.php');
        const data = await response.json();
        
        if (data.success) {
            updateDashboardStats(data.data.stats);
            updateDashboardCharts(data.data.doctorBreakdown);
        } else {
            showToast('Failed to load dashboard data', 'error');
        }
    } catch (error) {
        console.error('Dashboard error:', error);
        showToast('Failed to load dashboard data', 'error');
    }
}

function updateDashboardStats(stats) {
    document.getElementById('totalAppointments').textContent = stats.total || 0;
    document.getElementById('completedCount').textContent = stats.completed || 0;
    document.getElementById('cancelledCount').textContent = stats.cancelled || 0;
    document.getElementById('noShowCount').textContent = stats.noShow || 0;
}

function updateDashboardCharts(doctorBreakdown) {
    // Doctor chart
    let doctorChartHTML = '';
    if (doctorBreakdown && doctorBreakdown.length > 0) {
        const maxCount = Math.max(...doctorBreakdown.map(d => parseInt(d.count)));
        
        doctorBreakdown.forEach(doctor => {
            const count = parseInt(doctor.count);
            const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
            doctorChartHTML += `
                <div class="chart-item">
                    <span class="chart-label">${doctor.doctor_name}</span>
                    <div class="chart-bar-container">
                        <div class="chart-bar">
                            <div class="chart-bar-fill" style="width: ${percentage}%"></div>
                        </div>
                        <span class="chart-value">${count}</span>
                    </div>
                </div>
            `;
        });
    } else {
        doctorChartHTML = '<p class="text-center" style="color: #6b7280;">No data available</p>';
    }
    document.getElementById('doctorChart').innerHTML = doctorChartHTML;
    
    // Status chart - get from current stats
    const stats = {
        'Booked': parseInt(document.getElementById('totalAppointments').textContent) - 
                  parseInt(document.getElementById('completedCount').textContent) -
                  parseInt(document.getElementById('cancelledCount').textContent) -
                  parseInt(document.getElementById('noShowCount').textContent),
        'Completed': parseInt(document.getElementById('completedCount').textContent),
        'Cancelled': parseInt(document.getElementById('cancelledCount').textContent),
        'No-Show': parseInt(document.getElementById('noShowCount').textContent)
    };
    
    let statusChartHTML = '';
    Object.entries(stats).forEach(([status, count]) => {
        const badgeClass = status.toLowerCase().replace('-', '');
        statusChartHTML += `
            <div class="chart-item">
                <span class="chart-label">${status}</span>
                <span class="status-badge status-${badgeClass}">${count}</span>
            </div>
        `;
    });
    document.getElementById('statusChart').innerHTML = statusChartHTML;
}

// ============= APPOINTMENTS =============

async function loadAppointments() {
    const today = new Date().toISOString().split('T')[0];
    const todayFormatted = new Date().toLocaleDateString('en-US', { 
        month: 'long', 
        day: 'numeric', 
        year: 'numeric' 
    });
    
    document.getElementById('appointmentDate').textContent = todayFormatted + ' (Today)';
    
    try {
        const response = await fetch(API_BASE + 'appointments.php?date=' + today);
        const data = await response.json();
        
        if (data.success) {
            appointments = data.data;
            renderAppointments(data.data);
        } else {
            showToast('Failed to load appointments', 'error');
        }
    } catch (error) {
        console.error('Appointments error:', error);
        showToast('Failed to load appointments', 'error');
        document.getElementById('appointmentsTableBody').innerHTML = `
            <tr>
                <td colspan="7" class="text-center" style="color: #ef4444;">
                    Error loading appointments. Please refresh the page.
                </td>
            </tr>
        `;
    }
}

function renderAppointments(appointmentsList) {
    if (!appointmentsList || appointmentsList.length === 0) {
        document.getElementById('appointmentsTableBody').innerHTML = `
            <tr>
                <td colspan="7" class="text-center empty-state">
                    <div style="padding: 2rem;">
                        <i data-lucide="calendar" style="width: 48px; height: 48px; color: #d1d5db; margin-bottom: 1rem;"></i>
                        <p style="color: #6b7280;">No appointments for today</p>
                    </div>
                </td>
            </tr>
        `;
    } else {
        let html = '';
        appointmentsList.forEach(apt => {
            const statusClass = apt.appointment_status.toLowerCase().replace('_', '');
            html += `
                <tr>
                    <td>${apt.appointment_date}</td>
                    <td><strong>${apt.appointment_hour}</strong></td>
                    <td>${apt.doctor_name}</td>
                    <td>${apt.patient_name || 'N/A'}</td>
                    <td>${apt.whatsapp_number}</td>
                    <td><span class="status-badge status-${statusClass}">${apt.appointment_status}</span></td>
                    <td>
                        ${apt.appointment_status === 'BOOKED' ? `
                            <div class="action-buttons">
                                <button class="btn btn-success btn-sm" onclick="updateAppointmentStatus(${apt.id}, 'COMPLETED')">
                                    <i data-lucide="check"></i> Complete
                                </button>
                                <button class="btn btn-danger btn-sm" onclick="updateAppointmentStatus(${apt.id}, 'CANCELLED')">
                                    <i data-lucide="x"></i> Cancel
                                </button>
                                <button class="btn btn-warning btn-sm" onclick="updateAppointmentStatus(${apt.id}, 'NO_SHOW')">
                                    <i data-lucide="alert-circle"></i> No-Show
                                </button>
                            </div>
                        ` : `<span style="color: #9ca3af; font-size: 0.875rem;">No actions available</span>`}
                    </td>
                </tr>
            `;
        });
        document.getElementById('appointmentsTableBody').innerHTML = html;
    }
    
    lucide.createIcons();
}

async function updateAppointmentStatus(id, status) {
    try {
const response = await fetch(API_BASE + 'appointments.php', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ id, status })
});

        
        const data = await response.json();
        
        if (data.success) {
            showToast(data.message || `Appointment marked as ${status}`, 'success');
            // Reload both appointments and dashboard
            await loadAppointments();
            await loadDashboardData();
        } else {
            showToast(data.message || 'Failed to update appointment', 'error');
        }
    } catch (error) {
        console.error('Update error:', error);
        showToast('Failed to update appointment', 'error');
    }
}

// ============= SLOTS =============

async function loadSlots() {
    const today = new Date().toISOString().split('T')[0];
    
    try {
        const response = await fetch(API_BASE + 'slots.php?date=' + today);
        const data = await response.json();
        
        if (data.success) {
            slots = data.data;
            renderSlots(data.data);
        } else {
            showToast('Failed to load slots', 'error');
        }
    } catch (error) {
        console.error('Slots error:', error);
        showToast('Failed to load slots', 'error');
        document.getElementById('slotsTableBody').innerHTML = `
            <tr>
                <td colspan="7" class="text-center" style="color: #ef4444;">
                    Error loading slots. Please refresh the page.
                </td>
            </tr>
        `;
    }
}

function renderSlots(slotsList) {
    if (!slotsList || slotsList.length === 0) {
        document.getElementById('slotsTableBody').innerHTML = `
            <tr>
                <td colspan="7" class="text-center">No slots available for today</td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    slotsList.forEach(slot => {
        const statusClass = slot.is_active ? 'active' : 'inactive';
        const bookedCount = parseInt(slot.booked_count) || 0;
        const capacity = parseInt(slot.max_capacity);
        const isFull = bookedCount >= capacity;
        
        html += `
            <tr>
                <td>${slot.doctor_name}</td>
                <td>${slot.slot_date}</td>
                <td><strong>${slot.slot_hour}</strong></td>
                <td>
                    <input type="number" class="capacity-input" min="1" max="10" 
                           value="${capacity}" 
                           onchange="updateSlotCapacity(${slot.id}, this.value)">
                </td>
                <td>
                    <span style="color: ${isFull ? '#ef4444' : '#6b7280'}; font-weight: ${isFull ? '600' : '400'}">
                        ${bookedCount} / ${capacity}
                    </span>
                </td>
                <td><span class="status-badge status-${statusClass}">${slot.is_active ? 'Active' : 'Inactive'}</span></td>
                <td>
                    <button class="btn btn-${slot.is_active ? 'danger' : 'success'} btn-sm" 
                            onclick="toggleSlotStatus(${slot.id}, ${slot.is_active ? 0 : 1})">
                        ${slot.is_active ? 'Disable' : 'Enable'}
                    </button>
                </td>
            </tr>
        `;
    });
    document.getElementById('slotsTableBody').innerHTML = html;
    
    lucide.createIcons();
}

async function updateSlotCapacity(id, capacity) {
    try {
        const response = await fetch(API_BASE + 'slots.php', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, max_capacity: parseInt(capacity) })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(data.message || 'Slot capacity updated', 'success');
            await loadSlots();
        } else {
            showToast(data.message || 'Failed to update capacity', 'error');
        }
    } catch (error) {
        console.error('Update error:', error);
        showToast('Failed to update capacity', 'error');
    }
}

async function toggleSlotStatus(id, isActive) {
    try {
        const response = await fetch(API_BASE + 'slots.php', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, is_active: isActive })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(data.message || `Slot ${isActive ? 'enabled' : 'disabled'}`, 'success');
            await loadSlots();
        } else {
            showToast(data.message || 'Failed to update slot', 'error');
        }
    } catch (error) {
        console.error('Update error:', error);
        showToast('Failed to update slot', 'error');
    }
}

// ============= DOCTORS =============

async function loadDoctors() {
    try {
        const response = await fetch(API_BASE + 'doctors.php');
        const data = await response.json();
        
        if (data.success) {
            doctors = data.data;
            renderDoctors(data.data);
        } else {
            showToast('Failed to load doctors', 'error');
        }
    } catch (error) {
        console.error('Doctors error:', error);
        showToast('Failed to load doctors', 'error');
        document.getElementById('doctorsGrid').innerHTML = `
            <div class="text-center" style="color: #ef4444;">
                Error loading doctors. Please refresh the page.
            </div>
        `;
    }
}

function renderDoctors(doctorsList) {
    if (!doctorsList || doctorsList.length === 0) {
        document.getElementById('doctorsGrid').innerHTML = `
            <div class="text-center">No doctors available</div>
        `;
        return;
    }
    
    let html = '';
    doctorsList.forEach(doctor => {
        const statusClass = doctor.is_active ? 'active' : 'inactive';
        html += `
            <div class="doctor-card">
                <div class="doctor-header">
                    <i data-lucide="user" class="doctor-icon"></i>
                    <span class="status-badge status-${statusClass}">
                        ${doctor.is_active ? 'Active' : 'Inactive'}
                    </span>
                </div>
                <h3 class="doctor-name">${doctor.doctor_name}</h3>
                <p class="doctor-specialization">${doctor.specialization || 'General'}</p>
                <button class="btn btn-${doctor.is_active ? 'danger' : 'success'} btn-block" 
                        onclick="toggleDoctorStatus(${doctor.id}, ${doctor.is_active ? 0 : 1})">
                    ${doctor.is_active ? 'Disable Doctor' : 'Enable Doctor'}
                </button>
            </div>
        `;
    });
    document.getElementById('doctorsGrid').innerHTML = html;
    
    lucide.createIcons();
}

async function toggleDoctorStatus(id, isActive) {
    try {
        const response = await fetch(API_BASE + 'doctors.php', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, is_active: isActive })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(data.message || `Doctor ${isActive ? 'enabled' : 'disabled'}`, 'success');
            await loadDoctors();
        } else {
            showToast(data.message || 'Failed to update doctor', 'error');
        }
    } catch (error) {
        console.error('Update error:', error);
        showToast('Failed to update doctor', 'error');
    }
}

// ============= UTILITY FUNCTIONS =============

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Handle Enter key on login
document.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        const loginPage = document.getElementById('loginPage');
        if (loginPage && loginPage.style.display !== 'none') {
            handleLogin();
        }
    }
});