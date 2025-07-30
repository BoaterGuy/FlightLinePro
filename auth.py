"""
Authentication routes and login management for FLAPS
"""
from flask import Blueprint, render_template, request, redirect, url_for, flash, session, make_response
from flask_login import login_user, logout_user, login_required, current_user
from werkzeug.security import check_password_hash
from models import User, db
from app_new import login_manager
import logging

auth_bp = Blueprint('auth', __name__)

# User loader is defined in app_new.py to avoid circular imports

@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    """Login page and authentication"""
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        
        logging.info(f"Login attempt - Username: {username}, Password provided: {bool(password)}")
        
        if not username or not password:
            flash('Please enter both username and password.', 'error')
            logging.warning(f"Login failed - missing credentials: username={bool(username)}, password={bool(password)}")
            # Serve debug version for Chrome testing
            if 'Chrome' in request.headers.get('User-Agent', ''):
                return render_template('auth/login_chrome_debug.html')
            else:
                return render_template('auth/login_clean.html')
        
        # Find user by username or email
        user = User.query.filter(
            (User.username == username) | (User.email == username)
        ).first()
        
        logging.info(f"User lookup result: {user.username if user else 'Not found'}")
        
        if user:
            password_valid = user.check_password(password)
            logging.info(f"Password check for {user.username}: {password_valid}")
            
            if password_valid:
                if user.is_active:
                    login_user(user, remember=True)
                    session['user_role'] = user.role
                    session['user_permissions'] = get_user_permissions(user.role)
                    
                    logging.info(f"✓ User {user.username} ({user.role}) logged in successfully")
                    logging.info(f"Session data: role={session.get('user_role')}, permissions={session.get('user_permissions')}")
                    
                    # Handle redirect based on request type
                    next_page = request.args.get('next')
                    target_url = next_page if next_page else '/timeline-gantt'
                    
                    # For Chrome compatibility, use meta refresh instead of redirect
                    logging.info(f"Login successful - performing meta refresh redirect to {target_url}")
                    
                    # Create a success page with meta refresh for Chrome compatibility
                    success_html = f'''
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="refresh" content="1;url={target_url}">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login Successful - Redirecting...</title>
    <style>
        body {{
            background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%);
            color: white;
            font-family: 'Inter', sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            margin: 0;
        }}
        .success-container {{
            text-align: center;
            background: rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(20px);
            padding: 2rem;
            border-radius: 20px;
            border: 1px solid rgba(255, 255, 255, 0.2);
        }}
        .spinner {{
            border: 3px solid rgba(255, 255, 255, 0.3);
            border-top: 3px solid white;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            animation: spin 1s linear infinite;
            margin: 0 auto 1rem;
        }}
        @keyframes spin {{
            0% {{ transform: rotate(0deg); }}
            100% {{ transform: rotate(360deg); }}
        }}
    </style>
</head>
<body>
    <div class="success-container">
        <div class="spinner"></div>
        <h2>Login Successful!</h2>
        <p>Redirecting to FLAPS...</p>
        <p><small>If you are not redirected automatically, <a href="{target_url}" style="color: #60a5fa;">click here</a>.</small></p>
    </div>
    <script>
        // Fallback redirect for extra compatibility
        setTimeout(function() {{
            window.location.href = '{target_url}';
        }}, 1000);
    </script>
</body>
</html>'''
                    return success_html
                else:
                    flash('Your account has been deactivated. Please contact your administrator.', 'error')
                    logging.warning(f"User {username} account is deactivated")
            else:
                flash('Invalid username or password.', 'error')
                logging.warning(f"Password verification failed for user: {username}")
        else:
            flash('Invalid username or password.', 'error')
            logging.warning(f"User not found: {username}")
    
    # Use the direct redirect template for better compatibility
    return render_template('auth/login_direct_redirect.html')

@auth_bp.route('/logout')
@login_required
def logout():
    """Logout current user"""
    username = current_user.username
    logout_user()
    session.clear()
    flash(f'You have been logged out successfully.', 'success')
    logging.info(f"User {username} logged out")
    return redirect(url_for('auth.login'))

@auth_bp.route('/profile')
@login_required
def profile():
    """User profile page"""
    return render_template('auth/profile.html', user=current_user)

def get_user_permissions(role):
    """Get permissions for a specific role"""
    role_permissions = {
        'admin': ['view_all_teams', 'manage_tails', 'view_statistics', 'read_only_all'],
        'commander': ['view_team', 'edit_team', 'manage_crew_team', 'view_schedule', 'full_access_tail'],
        'crew_scheduler': ['review_schedules', 'approve_reject'],  # Future development
        'scheduler': ['view_all_tails', 'add_trips', 'request_crews'],  # Future development
        'pilot': ['view_team_readonly', 'view_schedule'],
        'cabin_server': ['view_team_readonly', 'view_schedule']
    }
    return role_permissions.get(role, [])

def require_permission(permission):
    """Decorator to require specific permission"""
    def decorator(f):
        def decorated_function(*args, **kwargs):
            if not current_user.is_authenticated:
                return redirect(url_for('auth.login'))
            if not current_user.has_permission(permission):
                flash('You do not have permission to access this page.', 'error')
                return redirect(url_for('timeline_gantt'))
            return f(*args, **kwargs)
        decorated_function.__name__ = f.__name__
        return decorated_function
    return decorator