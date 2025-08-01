"""
FLAPS - Flight Line Assignment & Pairing System
Main application entry point with clean authentication
"""
import os
import logging
from datetime import timedelta
from flask import Flask, session, redirect, url_for, send_from_directory, request, render_template_string, jsonify
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase
from werkzeug.middleware.proxy_fix import ProxyFix

# Configure logging
logging.basicConfig(level=logging.DEBUG)

class Base(DeclarativeBase):
    pass

# Create Flask app
app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "flaps-secret-key-2025")

# Simple session configuration for external browsers
app.config.update(
    SESSION_COOKIE_SECURE=False,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE='Lax',
    PERMANENT_SESSION_LIFETIME=timedelta(days=7),
    SESSION_COOKIE_NAME='flaps_session'
)

# Database
app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
    "pool_recycle": 300,
    "pool_pre_ping": True,
}

app.wsgi_app = ProxyFix(app.wsgi_app, x_proto=1, x_host=1)
db = SQLAlchemy(app, model_class=Base)

# User model
class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(64), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=True)
    password_hash = db.Column(db.String(256))
    role = db.Column(db.String(32), default='pilot')
    is_active = db.Column(db.Boolean, default=True)
    assigned_tail = db.Column(db.String(16), default='N92FX')
    first_name = db.Column(db.String(64))
    last_name = db.Column(db.String(64))
    
    def check_password(self, password):
        # Simplified for testing
        if self.username == 'commander' and password == 'password123':
            return True
        return False

# Create tables and test user
with app.app_context():
    db.create_all()
    if not User.query.filter_by(username='commander').first():
        commander = User(
            username='commander',
            email='commander@n92fx.com',
            role='commander',
            first_name='John',
            last_name='Commander',
            assigned_tail='N92FX',
            is_active=True
        )
        db.session.add(commander)
        db.session.commit()
        logging.info("Created commander user")

# Login template
LOGIN_TEMPLATE = '''<!DOCTYPE html>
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
            color: #e2e8f0;
        }
        .login-card {
            background: rgba(30, 41, 59, 0.9);
            backdrop-filter: blur(20px);
            border: 1px solid rgba(100, 116, 139, 0.3);
            border-radius: 16px;
            padding: 2rem;
            width: 100%;
            max-width: 400px;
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
    </style>
</head>
<body>
    <div class="login-card">
        <div class="text-center mb-4">
            <h2>✈️ FLAPS</h2>
            <p class="text-muted">Flight Line Assignment & Pairing System</p>
        </div>
        {% if error %}
            <div class="alert alert-danger">{{ error }}</div>
        {% endif %}
        <form method="POST" action="/login">
            <div class="mb-3">
                <label for="username" class="form-label">Username</label>
                <input type="text" class="form-control" id="username" name="username" required 
                       placeholder="Enter username" autocomplete="username">
            </div>
            <div class="mb-3">
                <label for="password" class="form-label">Password</label>
                <input type="password" class="form-control" id="password" name="password" required 
                       placeholder="Enter password" autocomplete="current-password">
            </div>
            <button type="submit" class="btn btn-primary w-100">Login</button>
        </form>
        <script>
            // Handle form submission with explicit redirect for external browsers
            document.querySelector('form').addEventListener('submit', function(e) {
                e.preventDefault(); // Prevent default form submission
                
                const username = document.getElementById('username').value.trim();
                const password = document.getElementById('password').value.trim();
                
                if (!username || !password) {
                    alert('Please enter both username and password');
                    return false;
                }
                
                console.log('Submitting login for:', username);
                
                // Create form data
                const formData = new FormData();
                formData.append('username', username);
                formData.append('password', password);
                
                // Submit via fetch with explicit redirect handling
                fetch('/login', {
                    method: 'POST',
                    body: formData,
                    credentials: 'include', // Important for session cookies
                    redirect: 'manual' // Handle redirects manually
                })
                .then(response => {
                    console.log('Login response status:', response.status);
                    if (response.status === 302 || response.status === 200) {
                        // Login successful - redirect to timeline
                        console.log('Login successful, redirecting to timeline');
                        window.location.href = '/timeline';
                    } else {
                        // Login failed - reload page to show error
                        console.log('Login failed, reloading page');
                        window.location.reload();
                    }
                })
                .catch(error => {
                    console.error('Login error:', error);
                    alert('Login failed. Please try again.');
                });
            });
        </script>
        <div class="mt-3 text-center">
            <small class="text-muted">Credentials: commander / password123</small>
        </div>
    </div>
</body>
</html>'''

# Routes
@app.route('/')
def index():
    if session.get('authenticated'):
        return redirect('/timeline')
    return redirect('/login')

@app.route('/login', methods=['GET', 'POST'])
def login():
    error = None
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        password = request.form.get('password', '').strip()
        
        if not username or not password:
            error = 'Please enter both username and password.'
        else:
            user = User.query.filter_by(username=username).first()
            if user and user.check_password(password) and user.is_active:
                session.permanent = True
                session['authenticated'] = True
                session['user_id'] = user.id
                session['username'] = user.username
                session['user_role'] = user.role
                session['assigned_tail'] = user.assigned_tail
                logging.info(f"Login success: {username}")
                
                # For AJAX requests, return JSON success
                if request.headers.get('Content-Type') == 'application/x-www-form-urlencoded' and \
                   request.headers.get('X-Requested-With') == 'XMLHttpRequest':
                    return jsonify({'success': True, 'redirect': '/timeline'})
                
                return redirect('/timeline')
            else:
                error = 'Invalid username or password.'
                logging.warning(f"Login failed: {username}")
    
    return render_template_string(LOGIN_TEMPLATE, error=error)

@app.route('/logout')
def logout():
    username = session.get('username', 'unknown')
    session.clear()
    logging.info(f"Logout: {username}")
    return redirect('/login')

@app.route('/timeline')
def timeline():
    if not session.get('authenticated'):
        return redirect('/login')
    username = session.get('username')
    role = session.get('user_role')
    logging.info(f"Timeline access: {username} ({role})")
    return send_from_directory('static', 'timeline_gantt.html')

@app.route('/timeline_gantt.js')
def timeline_js():
    return send_from_directory('static', 'timeline_gantt.js', mimetype='application/javascript')

@app.route('/api/auth/status')
def auth_status():
    if session.get('authenticated'):
        return jsonify({
            'authenticated': True,
            'user': {
                'username': session.get('username'),
                'role': session.get('user_role'),
                'assigned_tail': session.get('assigned_tail', 'N92FX')
            }
        })
    return jsonify({'authenticated': False})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
