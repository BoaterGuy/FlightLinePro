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
    role = db.Column(db.String(20), nullable=False, default='pilot')  # admin, commander, pilot, cabin_server, scheduler, crew_scheduler
    crew_role = db.Column(db.String(20), nullable=False, default='Pilot')  # Pilot, Cabin Server
    active = db.Column(db.Boolean, default=True)  # Renamed to avoid UserMixin conflict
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
    
    # Team/Tail assignment for multi-tenant access control
    assigned_tail = db.Column(db.String(20), nullable=True)  # N92FX, N100FX, etc.
    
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
    
    # Team management fields
    commander_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)  # Commander who manages this user
    
    # Invitation system
    invitation_status = db.Column(db.String(20), default='none')  # none, sent, accepted, expired
    invitation_token = db.Column(db.String(255), nullable=True)
    invitation_sent_at = db.Column(db.DateTime, nullable=True)
    temp_password = db.Column(db.String(255), nullable=True)  # Temporary password for new users
    password_changed = db.Column(db.Boolean, default=False)  # Track if user changed from temp password
    
    # Relationships
    pilot_schedules = db.relationship('PilotSchedule', backref='user', lazy=True)
    schedule_blocks = db.relationship('ScheduleBlock', foreign_keys='ScheduleBlock.user_id', backref='pilot_user', lazy=True)
    created_blocks = db.relationship('ScheduleBlock', foreign_keys='ScheduleBlock.created_by', backref='creator', lazy=True)
    
    # Team relationships
    commander = db.relationship('User', remote_side=[id], backref='team_members')
    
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
    
    def has_permission(self, permission, tail_number=None):
        """Check if user has specific permission based on role and tail assignment"""
        role_permissions = {
            'admin': ['view_all_teams', 'manage_tails', 'view_statistics', 'read_only_all'],
            'commander': ['view_team', 'edit_team', 'manage_crew_team', 'view_schedule', 'full_access_tail'],
            'crew_scheduler': ['review_schedules', 'approve_reject'],  # Future development
            'scheduler': ['view_all_tails', 'add_trips', 'request_crews'],  # Future development  
            'pilot': ['view_team_readonly', 'view_schedule'],
            'cabin_server': ['view_team_readonly', 'view_schedule']
        }
        
        base_permissions = role_permissions.get(self.role, [])
        has_base_permission = permission in base_permissions
        
        # For team-specific permissions, check tail assignment
        if tail_number and permission in ['view_team', 'edit_team', 'manage_crew_team', 'view_team_readonly']:
            return has_base_permission and (self.assigned_tail == tail_number or self.role == 'admin')
        
        return has_base_permission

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
    aircraft_tail = db.Column(db.String(20), db.ForeignKey('tail_numbers.tail_number'), nullable=True)
    
    # Enhanced trip data for scheduler role (future development)
    departure_airport = db.Column(db.String(10), nullable=True)  # ICAO codes
    arrival_airport = db.Column(db.String(10), nullable=True)
    departure_time_utc = db.Column(db.Time, nullable=True)
    arrival_time_utc = db.Column(db.Time, nullable=True)
    flight_time_hours = db.Column(db.Float, nullable=True)  # Flight duration in hours
    passenger_count = db.Column(db.Integer, nullable=True)  # Number of passengers
    trip_status = db.Column(db.String(20), default='draft')  # draft, submitted, approved, rejected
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
class TailNumber(db.Model):
    __tablename__ = 'tail_numbers'
    
    id = db.Column(db.Integer, primary_key=True)
    tail_number = db.Column(db.String(20), unique=True, nullable=False)  # N92FX, N100FX
    aircraft_type = db.Column(db.String(50), nullable=True)  # Citation XLS, Gulfstream G650
    team_name = db.Column(db.String(100), nullable=True)  # Optional team/group name
    is_active = db.Column(db.Boolean, default=True)
    
    # Team commander (one commander per tail)
    commander_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    commander = db.relationship('User', foreign_keys=[commander_id], backref='commanded_tail')
    
    # Relationships  
    schedule_blocks = db.relationship('ScheduleBlock', foreign_keys='ScheduleBlock.aircraft_tail', backref='tail', lazy=True)
    team_members = db.relationship('User', foreign_keys='User.assigned_tail', 
                                  primaryjoin='TailNumber.tail_number == User.assigned_tail',
                                  backref='tail_team', lazy=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)

    def __repr__(self):
        return f'<TailNumber {self.tail_number}>'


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


# Crew Transfer model for tracking transfers between commanders
class CrewTransfer(db.Model):
    __tablename__ = 'crew_transfers'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    from_commander_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    to_commander_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    
    # Transfer status
    status = db.Column(db.String(20), default='pending')  # pending, accepted, rejected, completed
    transfer_token = db.Column(db.String(255), nullable=True)
    
    # Transfer details
    reason = db.Column(db.Text, nullable=True)
    requested_at = db.Column(db.DateTime, default=datetime.utcnow)
    responded_at = db.Column(db.DateTime, nullable=True)
    completed_at = db.Column(db.DateTime, nullable=True)
    
    # Relationships
    user = db.relationship('User', foreign_keys=[user_id], backref='transfers')
    from_commander = db.relationship('User', foreign_keys=[from_commander_id], backref='sent_transfers')
    to_commander = db.relationship('User', foreign_keys=[to_commander_id], backref='received_transfers')
    
    def to_dict(self):
        """Convert to dictionary for JSON serialization"""
        return {
            'id': self.id,
            'user_id': self.user_id,
            'from_commander_id': self.from_commander_id,
            'to_commander_id': self.to_commander_id,
            'status': self.status,
            'reason': self.reason,
            'requested_at': self.requested_at.isoformat() if self.requested_at else None,
            'responded_at': self.responded_at.isoformat() if self.responded_at else None,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None
        }