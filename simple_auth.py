"""
Simple, reliable authentication system for FLAPS
Bypasses Flask-Login complexity for guaranteed browser compatibility
"""
from flask import Blueprint, render_template, request, redirect, url_for, flash, session
from werkzeug.security import check_password_hash
from models import User, db
import logging

simple_auth_bp = Blueprint('simple_auth', __name__)

def simple_login_required(f):
    """Simple decorator that checks session-based authentication"""
    from functools import wraps
    
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('simple_auth.simple_login'))
        
        # Verify user still exists and is active
        user = User.query.get(session['user_id'])
        if not user or not user.is_active:
            session.clear()
            return redirect(url_for('simple_auth.simple_login'))
            
        return f(*args, **kwargs)
    return decorated_function

def get_current_simple_user():
    """Get current authenticated user from session"""
    if 'user_id' not in session:
        return None
    
    user = User.query.get(session['user_id'])
    if not user or not user.is_active:
        session.clear()
        return None
    
    return user

@simple_auth_bp.route('/simple-login', methods=['GET', 'POST'])
def simple_login():
    """Simple login without Flask-Login complexity"""
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        
        logging.info(f"Simple login attempt - Username: {username}")
        
        if not username or not password:
            flash('Please enter both username and password.', 'error')
            return render_template('auth/simple_login.html')
        
        # Find user
        user = User.query.filter(
            (User.username == username) | (User.email == username)
        ).first()
        
        if user and user.check_password(password) and user.is_active:
            # Store in session
            session['user_id'] = user.id
            session['username'] = user.username
            session['role'] = user.role
            session['assigned_tail'] = user.assigned_tail
            session.permanent = True
            
            logging.info(f"Simple login success: {user.username}")
            
            # Redirect to timeline
            next_page = request.args.get('next', '/simple-auth/simple-timeline')
            return redirect(next_page)
        else:
            flash('Invalid username or password.', 'error')
            logging.warning(f"Simple login failed for: {username}")
    
    return render_template('auth/simple_login.html')

@simple_auth_bp.route('/simple-logout')
def simple_logout():
    """Simple logout - clear session"""
    username = session.get('username', 'Unknown')
    session.clear()
    flash(f'You have been logged out successfully.', 'success')
    logging.info(f"Simple logout: {username}")
    return redirect(url_for('simple_auth.simple_login'))

@simple_auth_bp.route('/simple-timeline')
@simple_login_required
def simple_timeline():
    """Simple timeline page with session authentication"""
    user = get_current_simple_user()
    
    # Check permissions
    if user.role == 'admin':
        has_permission = True
    elif user.role == 'commander':
        has_permission = True
    elif user.role in ['pilot', 'cabin_server']:
        has_permission = True  # Simplified for now
    else:
        has_permission = False
    
    if not has_permission:
        flash('Access denied. Insufficient permissions.', 'error')
        return redirect(url_for('simple_auth.simple_login'))
    
    logging.info(f"Simple timeline access: {user.username}")
    
    # Serve the timeline page with simple auth data
    return render_template('simple_timeline.html', user=user)

@simple_auth_bp.route('/simple-api/auth-status')
def simple_auth_status():
    """Simple API endpoint for JavaScript auth checks"""
    from flask import jsonify
    
    user = get_current_simple_user()
    if user:
        return jsonify({
            'authenticated': True,
            'user': {
                'username': user.username,
                'role': user.role,
                'assigned_tail': user.assigned_tail
            }
        })
    else:
        return jsonify({'authenticated': False})