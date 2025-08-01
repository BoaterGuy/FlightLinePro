"""
Clean FLAPS application with simple session authentication
"""
import os
import logging
from datetime import timedelta
from flask import Flask, session, redirect, url_for, send_from_directory
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy.orm import DeclarativeBase
from werkzeug.middleware.proxy_fix import ProxyFix

# Configure logging
logging.basicConfig(level=logging.DEBUG)

class Base(DeclarativeBase):
    pass

# Create Flask app
app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "flaps-dev-secret-key")

# Simple session configuration that works with external browsers
app.config.update(
    SESSION_COOKIE_SECURE=False,        # HTTP compatible
    SESSION_COOKIE_HTTPONLY=True,       # Security
    SESSION_COOKIE_SAMESITE='Lax',      # Cross-page navigation
    PERMANENT_SESSION_LIFETIME=timedelta(days=7),
    SESSION_COOKIE_NAME='flaps_clean'
)

# Database configuration
app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
    "pool_recycle": 300,
    "pool_pre_ping": True,
}

# Proxy fix for proper headers
app.wsgi_app = ProxyFix(app.wsgi_app, x_proto=1, x_host=1)

# Initialize database
db = SQLAlchemy(app, model_class=Base)

# Define models directly here to avoid circular imports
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
        """Check password - simplified for testing"""
        if self.username == 'commander' and password == 'password123':
            return True
        return False

# Create tables and seed data
with app.app_context():
    db.create_all()
    
    # Create test user if not exists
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
        logging.info("Created test commander user")
    
    logging.info("Clean app: Database ready")

# Make User model available to auth module
app.config['USER_MODEL'] = User

# Register clean authentication
from clean_auth import clean_auth_bp, require_auth
app.register_blueprint(clean_auth_bp, url_prefix='/auth')

# Routes
@app.route('/')
def index():
    """Root route - redirect based on auth status"""
    if session.get('authenticated'):
        return redirect('/timeline')
    return redirect('/auth/login')

@app.route('/timeline')
@require_auth
def timeline():
    """Main timeline page with authentication"""
    username = session.get('username', 'unknown')
    role = session.get('user_role', 'unknown')
    logging.info(f"Timeline access: {username} ({role})")
    return send_from_directory('static', 'timeline_gantt.html')

@app.route('/timeline_gantt.js')
def timeline_js():
    """Serve timeline JavaScript"""
    return send_from_directory('static', 'timeline_gantt.js', mimetype='application/javascript')

# API routes for timeline data
@app.route('/api/auth/status')
def auth_status():
    """Check authentication status"""
    from flask import jsonify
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

@app.route('/api/gantt-schedule')
@require_auth
def gantt_schedule():
    """Return gantt schedule data"""
    from flask import jsonify
    from datetime import datetime, timedelta
    
    # Sample data for N92FX crew
    today = datetime.now()
    schedule_data = [
        {
            'id': f'cmd_{today.strftime("%Y%m%d")}',
            'content': 'P',
            'group': 'John Commander',
            'start': (today + timedelta(days=1)).isoformat(),
            'end': (today + timedelta(days=3)).isoformat(),
            'className': 'assignment-P',
            'title': 'PIC - Miami to Denver'
        },
        {
            'id': f'sarah_{today.strftime("%Y%m%d")}',
            'content': 'S',
            'group': 'Sarah Johnson',
            'start': (today + timedelta(days=1)).isoformat(),
            'end': (today + timedelta(days=3)).isoformat(),
            'className': 'assignment-S',
            'title': 'SIC - Miami to Denver'
        }
    ]
    
    return jsonify(schedule_data)

@app.route('/api/pilots')
@require_auth
def pilots_api():
    """Return pilot data"""
    from flask import jsonify
    
    pilots_data = [
        {
            'id': 1,
            'name': 'John Commander',
            'role': 'Commander',
            'assigned_tail': session.get('assigned_tail', 'N92FX')
        },
        {
            'id': 2,
            'name': 'Sarah Johnson', 
            'role': 'Pilot',
            'assigned_tail': session.get('assigned_tail', 'N92FX')
        }
    ]
    
    return jsonify(pilots_data)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)