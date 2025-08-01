"""
Clean, simple authentication system for FLAPS
No Flask-Login, no complex session handling - just basic session auth
"""
from flask import Blueprint, request, session, redirect, url_for, render_template_string, flash
from werkzeug.security import check_password_hash
# User model will be available from app_clean
import logging

clean_auth_bp = Blueprint('clean_auth', __name__)

# Simple login template
LOGIN_TEMPLATE = '''
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>FLAPS Login</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
        body {
            background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .login-card {
            background: rgba(30, 41, 59, 0.9);
            backdrop-filter: blur(20px);
            border: 1px solid rgba(100, 116, 139, 0.3);
            border-radius: 16px;
            padding: 2rem;
            width: 100%;
            max-width: 400px;
            color: #e2e8f0;
        }
        .form-control {
            background: rgba(51, 65, 85, 0.8);
            border: 1px solid rgba(100, 116, 139, 0.3);
            color: #e2e8f0;
        }
        .form-control:focus {
            background: rgba(51, 65, 85, 0.9);
            border-color: #3b82f6;
            color: #e2e8f0;
            box-shadow: 0 0 0 0.2rem rgba(59, 130, 246, 0.25);
        }
        .btn-primary {
            background: #3b82f6;
            border-color: #3b82f6;
        }
        .btn-primary:hover {
            background: #2563eb;
            border-color: #2563eb;
        }
    </style>
</head>
<body>
    <div class="login-card">
        <div class="text-center mb-4">
            <h2><i class="fas fa-plane me-2"></i>FLAPS</h2>
            <p class="text-muted">Flight Line Assignment & Pairing System</p>
        </div>
        
        {% if messages %}
            {% for message in messages %}
                <div class="alert alert-danger">{{ message }}</div>
            {% endfor %}
        {% endif %}
        
        <form method="POST">
            <div class="mb-3">
                <label for="username" class="form-label">Username</label>
                <input type="text" class="form-control" id="username" name="username" required>
            </div>
            <div class="mb-3">
                <label for="password" class="form-label">Password</label>
                <input type="password" class="form-control" id="password" name="password" required>
            </div>
            <button type="submit" class="btn btn-primary w-100">Login</button>
        </form>
        
        <div class="mt-3 text-center">
            <small class="text-muted">Test credentials: commander / password123</small>
        </div>
    </div>
    
    <script src="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/js/all.min.js"></script>
</body>
</html>
'''

@clean_auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    """Simple login with session storage"""
    messages = []
    
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '').strip()
        
        logging.info(f"Clean auth login attempt: {username}")
        
        if not username or not password:
            messages.append('Please enter both username and password.')
        else:
            # Find user - import here to avoid circular imports
            from flask import current_app
            User = current_app.config.get('USER_MODEL')
            if not User:
                # Fallback - get User from app_clean
                from app_clean import User
            
            user = User.query.filter(
                (User.username == username) | (User.email == username)
            ).first()
            
            if user and user.check_password(password) and user.is_active:
                # Set session
                session.permanent = True
                session['authenticated'] = True
                session['user_id'] = user.id
                session['username'] = user.username
                session['user_role'] = user.role
                session['assigned_tail'] = getattr(user, 'assigned_tail', 'N92FX')
                
                logging.info(f"Clean auth success: {username} -> {user.role}")
                
                # Redirect to timeline
                return redirect('/timeline')
            else:
                messages.append('Invalid username or password.')
                logging.warning(f"Clean auth failed: {username}")
    
    return render_template_string(LOGIN_TEMPLATE, messages=messages)

@clean_auth_bp.route('/logout')
def logout():
    """Simple logout"""
    username = session.get('username', 'unknown')
    session.clear()
    logging.info(f"Clean auth logout: {username}")
    return redirect(url_for('clean_auth.login'))

def require_auth(f):
    """Simple auth decorator"""
    def decorated_function(*args, **kwargs):
        if not session.get('authenticated'):
            return redirect(url_for('clean_auth.login'))
        return f(*args, **kwargs)
    decorated_function.__name__ = f.__name__
    return decorated_function