import os
import logging
from datetime import timedelta

from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from flask_login import LoginManager
from sqlalchemy.orm import DeclarativeBase
from werkzeug.middleware.proxy_fix import ProxyFix

# Configure logging
logging.basicConfig(level=logging.DEBUG)

class Base(DeclarativeBase):
    pass

# Initialize database and login manager
db = SQLAlchemy(model_class=Base)
login_manager = LoginManager()

# Create the app
app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "flaps-dev-secret-key")

# Auto-detect production environment for Replit HTTPS deployment
is_production = os.environ.get('REPL_DEPLOYMENT') == 'true' or 'repl.co' in os.environ.get('REPLIT_DOMAINS', '')

# Configure session cookie settings with environment detection
if is_production:
    # Production HTTPS configuration for Replit deployment
    app.config['SESSION_COOKIE_SECURE'] = True  # HTTPS required
    app.config['SESSION_COOKIE_HTTPONLY'] = True  # Secure cookies
    app.config['SESSION_COOKIE_SAMESITE'] = 'None'  # Required for external HTTPS access
    app.config['SESSION_COOKIE_DOMAIN'] = None  # Auto-detect domain
    app.config['REMEMBER_COOKIE_SECURE'] = True  # HTTPS required
    app.config['REMEMBER_COOKIE_HTTPONLY'] = True  # Secure cookies
    app.config['REMEMBER_COOKIE_SAMESITE'] = 'None'  # Required for external HTTPS access
    logging.info("Production HTTPS cookie configuration applied (Secure/SameSite=None)")
else:
    # Development configuration for localhost testing
    app.config['SESSION_COOKIE_SECURE'] = False  # HTTP allowed for localhost
    app.config['SESSION_COOKIE_HTTPONLY'] = True  # Standard security
    app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'  # Standard for localhost
    app.config['SESSION_COOKIE_DOMAIN'] = None  # Allow localhost
    app.config['REMEMBER_COOKIE_SECURE'] = False  # HTTP allowed for localhost
    app.config['REMEMBER_COOKIE_HTTPONLY'] = True  # Standard security
    app.config['REMEMBER_COOKIE_SAMESITE'] = 'Lax'  # Standard for localhost
    logging.info("Development HTTP cookie configuration applied (Localhost)")

# Common cookie settings
app.config['REMEMBER_COOKIE_DURATION'] = timedelta(days=365)
app.config['REMEMBER_COOKIE_REFRESH_EACH_REQUEST'] = False
app.config['SESSION_COOKIE_NAME'] = 'flaps_session'
app.config['REMEMBER_COOKIE_NAME'] = 'flaps_remember'
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(days=30)
app.wsgi_app = ProxyFix(app.wsgi_app, x_proto=1, x_host=1)

# Enable CORS for API endpoints with credentials support
CORS(app, origins="*", supports_credentials=True)

# Configure the database
app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
    "pool_recycle": 300,
    "pool_pre_ping": True,
}

# Initialize the app with extensions
db.init_app(app)
login_manager.init_app(app)
# Configure Flask-Login
login_manager.login_view = 'auth.login'
login_manager.login_message = 'Please log in to access FLAPS.'
login_manager.login_message_category = 'info'

# Add user_loader function with enhanced debugging
@login_manager.user_loader
def load_user(user_id):
    from models import User
    logging.info(f"🔍 USER_LOADER CALLED: Loading user with ID: {user_id}")
    from flask import session
    logging.info(f"🔍 USER_LOADER: Session contents: {dict(session)}")
    try:
        user = User.query.get(int(user_id))
        if user:
            logging.info(f"✅ USER_LOADER SUCCESS: User loaded: {user.username} (ID: {user.id})")
        else:
            logging.error(f"❌ USER_LOADER FAIL: User not found with ID: {user_id}")
        return user
    except Exception as e:
        logging.error(f"💥 USER_LOADER ERROR: Error loading user {user_id}: {e}")
        return None

# Create tables and seed initial data
with app.app_context():
    # Import models to ensure they're registered
    import models
    
    # Create all tables
    db.create_all()
    logging.info("Database tables created successfully")
    
    # Register simple authentication blueprint
    from simple_auth import simple_auth_bp
    app.register_blueprint(simple_auth_bp, url_prefix='/simple-auth')
    
    # Add cache-busting routes for testing
    @app.route('/cache-test')
    def cache_test():
        import time
        return f"Cache test - Current time: {time.time()}"
    
    @app.route('/cache-buster')
    def cache_buster():
        from flask import send_file
        return send_file('cache_buster.html')
    
    # Remove simple auth redirects - using original auth system
    
    # Seed initial duty types if they don't exist
    if models.DutyType.query.count() == 0:
        duty_types = [
            models.DutyType(code='P', name='PIC', description='Pilot in Command', color='#1e3a8a'),
            models.DutyType(code='S', name='SIC', description='Second in Command', color='#87ceeb'),
            models.DutyType(code='H', name='CS', description='Cabin Server', color='#f39c12'),
            models.DutyType(code='X', name='Off', description='Off Duty', color='#95a5a6'),
            models.DutyType(code='V', name='Vacation', description='Vacation Time', color='#f1c40f'),
            models.DutyType(code='T', name='Travel', description='Travel Day', color='#9b59b6'),
            models.DutyType(code='R', name='Recurrent', description='Recurrent Training', color='#663399'),
            models.DutyType(code='I', name='Incentive', description='Incentive Pay', color='#27ae60'),
        ]
        
        for duty_type in duty_types:
            db.session.add(duty_type)
        
        db.session.commit()
        logging.info("Initial duty types seeded successfully")