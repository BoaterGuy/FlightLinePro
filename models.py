from datetime import datetime
from app_new import db
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash
from sqlalchemy import UniqueConstraint


# User model for authentication and role management
class User(UserMixin, db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=True)  # Allow null for crew members added via settings
    first_name = db.Column(db.String(50), nullable=True)
    last_name = db.Column(db.String(50), nullable=True)
    role = db.Column(db.String(20), nullable=False, default='pilot')  # commander, pilot, cabin_server, scheduler, crew_scheduler
    crew_role = db.Column(db.String(20), nullable=False, default='Pilot')  # Pilot, Cabin Server
    is_active = db.Column(db.Boolean, default=True)
    employee_id = db.Column(db.String(20), unique=True, nullable=True)
    
    # Enhanced contact information
    work_phone = db.Column(db.String(20), nullable=True)
    personal_phone = db.Column(db.String(20), nullable=True)
    work_email = db.Column(db.String(120), nullable=True)
    personal_email = db.Column(db.String(120), nullable=True)
    date_of_birth = db.Column(db.Date, nullable=True)
    
    # Address Information
    street_address = db.Column(db.String(255), nullable=True)
    city = db.Column(db.String(100), nullable=True)
    state = db.Column(db.String(50), nullable=True)
    zip_code = db.Column(db.String(20), nullable=True)
    country = db.Column(db.String(100), default='United States', nullable=True)
    
    # Pilot specific information
    pilot_position = db.Column(db.String(20), nullable=True)  # PIC, SIC, CS
    base_location = db.Column(db.String(50), nullable=True)
    pto_balance = db.Column(db.Integer, default=28)
    pto_used = db.Column(db.Integer, default=0)
    
    # Training dates
    training_135299 = db.Column(db.Date, nullable=True)  # 135.299 Date Completed
    training_135293 = db.Column(db.Date, nullable=True)  # 135.293 Date Completed  
    training_135297 = db.Column(db.Date, nullable=True)  # 135.297 Date Completed
    
    # BASE MONTH fields - the date that established the base month for calculations
    base_month_135299 = db.Column(db.Date, nullable=True)  # 135.299 Date that set BASE MONTH
    base_month_135293 = db.Column(db.Date, nullable=True)  # 135.293 Date that set BASE MONTH  
    base_month_135297 = db.Column(db.Date, nullable=True)  # 135.297 Date that set BASE MONTH
    
    # Status for crew management
    status = db.Column(db.String(20), default='active')  # active, suspended, removed
    
    # Relationships
    pilot_schedules = db.relationship('PilotSchedule', backref='user', lazy=True)
    schedule_blocks = db.relationship('ScheduleBlock', foreign_keys='ScheduleBlock.user_id', backref='pilot_user', lazy=True)
    created_blocks = db.relationship('ScheduleBlock', foreign_keys='ScheduleBlock.created_by', backref='creator', lazy=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def set_password(self, password):
        """Set password hash"""
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        """Check password against hash"""
        if not self.password_hash:
            return False
        return check_password_hash(self.password_hash, password)
    
    def has_role(self, role):
        """Check if user has specific role"""
        return self.role == role
    
    def has_permission(self, permission):
        """Check if user has specific permission based on role"""
        role_permissions = {
            'commander': ['view_all', 'edit_all', 'schedule', 'manage_crew', 'admin', 'view_schedule'],
            'crew_scheduler': ['view_all', 'edit_all', 'schedule', 'manage_crew', 'view_schedule'],
            'scheduler': ['view_all', 'schedule', 'manage_schedule', 'view_schedule'],
            'pilot': ['view_own', 'edit_own', 'view_schedule'],
            'cabin_server': ['view_own', 'edit_own', 'view_schedule']
        }
        return permission in role_permissions.get(self.role, [])

    def __repr__(self):
        return f'<User {self.username}>'


# Pilot profile information (extends User)
class PilotSchedule(db.Model):
    __tablename__ = 'pilot_schedules'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    pilot_position = db.Column(db.String(20), nullable=False)  # PIC, SIC, CS
    base_location = db.Column(db.String(50), nullable=True)
    aircraft_type = db.Column(db.String(50), nullable=True)
    
    # PTO tracking
    pto_balance = db.Column(db.Integer, default=0)  # Days available
    pto_used = db.Column(db.Integer, default=0)     # Days used this year
    
    # Relationships
    schedule_blocks = db.relationship('ScheduleBlock', backref='pilot_schedule', lazy=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def __repr__(self):
        return f'<PilotSchedule {self.user.username} - {self.pilot_position}>'


# Individual schedule blocks/assignments
class ScheduleBlock(db.Model):
    __tablename__ = 'schedule_blocks'
    
    id = db.Column(db.Integer, primary_key=True)
    pilot_schedule_id = db.Column(db.Integer, db.ForeignKey('pilot_schedules.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)  # For quick lookups
    
    # Schedule details
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    duty_type = db.Column(db.String(10), nullable=False)  # P, S, H, X, V, T, R, I
    
    # Additional details
    flight_number = db.Column(db.String(20), nullable=True)
    aircraft_tail = db.Column(db.String(20), nullable=True)
    departure_time = db.Column(db.Time, nullable=True)
    arrival_time = db.Column(db.Time, nullable=True)
    notes = db.Column(db.Text, nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)

    def __repr__(self):
        return f'<ScheduleBlock {self.pilot_user.username} {self.start_date}-{self.end_date} {self.duty_type}>'


# Duty type definitions
class DutyType(db.Model):
    __tablename__ = 'duty_types'
    
    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(10), unique=True, nullable=False)  # P, S, H, etc.
    name = db.Column(db.String(50), nullable=False)  # PIC, SIC, Cabin Server, etc.
    description = db.Column(db.String(200), nullable=True)
    color = db.Column(db.String(20), nullable=True)  # CSS color for display
    is_active = db.Column(db.Boolean, default=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f'<DutyType {self.code} - {self.name}>'


# System configuration and settings
class SystemConfig(db.Model):
    __tablename__ = 'system_config'
    
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(100), unique=True, nullable=False)
    value = db.Column(db.Text, nullable=False)
    description = db.Column(db.String(200), nullable=True)
    
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    updated_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)

    def __repr__(self):
        return f'<SystemConfig {self.key}>'