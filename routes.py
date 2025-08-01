import json
import logging
import os
from datetime import datetime, date, timedelta
from flask import jsonify, make_response, send_from_directory, request, redirect, url_for, session
from flask_login import login_required, current_user
from app_new import app, db
from models import User, PilotSchedule, ScheduleBlock, DutyType, TailNumber, CrewTransfer
from werkzeug.security import generate_password_hash
from auth import auth_bp, require_permission


# Register authentication blueprint
app.register_blueprint(auth_bp, url_prefix='/auth')

@app.route('/api/auth/status')
def auth_status():
    """Check authentication status"""
    if current_user.is_authenticated:
        return jsonify({
            'authenticated': True,
            'user': {
                'username': current_user.username,
                'role': current_user.role,
                'assigned_tail': current_user.assigned_tail
            }
        })
    else:
        return jsonify({'authenticated': False})



@app.route('/timeline-demo')
def timeline_demo():
    """Serve the standalone 3-level timeline demo"""
    from flask import send_file
    return send_file('timeline_demo.html')

@app.route('/')
def index():
    """Main FLAPS homepage - timeline Gantt chart with navigation"""
    if current_user.is_authenticated:
        logging.info(f"FLAPS main page access - User: {current_user.username}, Role: {current_user.role}, Tail: {current_user.assigned_tail}")
        
        # Check permissions based on role
        if current_user.role == 'admin':
            has_permission = True
        elif current_user.role == 'commander':
            has_permission = True
            logging.info(f"Commander access granted to {current_user.username}")
        elif current_user.role in ['pilot', 'cabin_server']:
            has_permission = current_user.has_permission('view_team_readonly', current_user.assigned_tail)
        else:
            has_permission = False
        
        if not has_permission:
            logging.warning(f"User {current_user.username} denied FLAPS access - insufficient permissions")
            return redirect(url_for('auth.login'))
        
        logging.info(f"FLAPS access granted to user {current_user.username}")
    
    # Redirect to preferred timeline-gantt layout instead of homepage
    return redirect(url_for('timeline_gantt'))


@app.route('/calendar')
def calendar():
    """Serve the calendar view"""
    return send_from_directory('static/calendar', 'index.html')


@app.route('/schedule_minimal.js')
def schedule_minimal_js():
    """Serve the minimal schedule JavaScript file"""
    return send_from_directory('static', 'schedule_minimal.js', mimetype='application/javascript')


@app.route('/interactive_schedule.js')
def interactive_schedule_js():
    """Serve the interactive schedule JavaScript file"""
    return send_from_directory('static', 'interactive_schedule.js', mimetype='application/javascript')


@app.route('/style.css')
def style_css():
    """Serve the main stylesheet"""
    return send_from_directory('static', 'style.css', mimetype='text/css')

@app.route('/favicon.ico')
def favicon():
    """Serve favicon"""
    return send_from_directory('static', 'favicon.ico', mimetype='image/x-icon')


@app.route('/schedule_table.css')
def schedule_table_css():
    """Serve the schedule table stylesheet"""
    return send_from_directory('static', 'schedule_table.css', mimetype='text/css')


@app.route('/horizontal-gantt')
def horizontal_gantt():
    """Serve the horizontal timeline Gantt chart demo"""
    return send_from_directory('static', 'horizontal_gantt_demo.html')


@app.route('/structured-gantt')
def structured_gantt():
    """Serve the structured Gantt chart demo"""
    return send_from_directory('static', 'structured_gantt_demo.html')


@app.route('/horizontal_gantt.js')
def serve_horizontal_gantt_js():
    """Serve the horizontal Gantt JavaScript file"""
    return send_from_directory('static', 'horizontal_gantt.js', mimetype='application/javascript')


@app.route('/structured_gantt.js')
def serve_structured_gantt_js():
    """Serve the structured Gantt JavaScript file"""
    return send_from_directory('static', 'structured_gantt.js', mimetype='application/javascript')


@app.route('/settings')
@login_required
def settings_page():
    """Serve the settings and crew management page with role-based access"""
    logging.info(f"Settings access attempt - User: {current_user.username}, Role: {current_user.role}, Tail: {current_user.assigned_tail}")
    
    if current_user.role == 'admin':
        has_permission = True
        logging.info("Admin access granted to settings")
    elif current_user.role == 'commander':
        # Check if commander has crew management permission for their assigned tail
        has_permission = current_user.has_permission('manage_crew_team', current_user.assigned_tail)
        logging.info(f"Commander permission check: {has_permission} for tail {current_user.assigned_tail}")
    elif current_user.role in ['crew_scheduler', 'scheduler']:
        # Allow crew schedulers and schedulers to view crew information
        has_permission = True
        logging.info(f"Scheduler access granted to {current_user.username}")
    else:
        has_permission = False
        logging.warning(f"Access denied to settings for role: {current_user.role}")
        
    if not has_permission:
        logging.warning(f"User {current_user.username} denied settings access")
        return redirect(url_for('auth.login'))
    
    logging.info(f"Settings access granted to user {current_user.username}")
    return send_from_directory('static', 'settings.html')



@app.route('/api/admin/dashboard')
@login_required
def admin_dashboard_api():
    """API endpoint for admin dashboard data"""
    if not current_user.has_permission('view_all_teams'):
        return jsonify({'error': 'Unauthorized'}), 403
        
    try:
        from models import TailNumber
        
        # Get statistics
        total_teams = TailNumber.query.filter_by(is_active=True).count()
        total_users = User.query.filter_by(is_active=True).count()
        active_schedules = ScheduleBlock.query.filter(
            ScheduleBlock.start_date >= date.today()
        ).count()
        pending_trips = ScheduleBlock.query.filter_by(trip_status='draft').count()
        
        # Get teams with members
        teams = []
        tail_numbers = TailNumber.query.filter_by(is_active=True).all()
        
        for tail in tail_numbers:
            team_members = User.query.filter_by(assigned_tail=tail.tail_number, is_active=True).all()
            teams.append({
                'tail_number': tail.tail_number,
                'aircraft_type': tail.aircraft_type,
                'team_name': tail.team_name,
                'commander_name': tail.commander.first_name + ' ' + tail.commander.last_name if tail.commander else 'Unassigned',
                'members': [{
                    'first_name': member.first_name,
                    'last_name': member.last_name,
                    'role': member.role,
                    'pilot_position': member.pilot_position
                } for member in team_members]
            })
        
        return jsonify({
            'stats': {
                'total_teams': total_teams,
                'total_users': total_users,
                'active_schedules': active_schedules,
                'pending_trips': pending_trips
            },
            'teams': teams
        })
        
    except Exception as e:
        logging.error(f"Error loading admin dashboard data: {e}")
        return jsonify({'error': 'Failed to load dashboard data'}), 500


@app.route('/settings.js')
def settings_js():
    """Serve the settings JavaScript file"""
    return send_from_directory('static', 'settings.js', mimetype='application/javascript')


@app.route('/professional-gantt')
def professional_gantt():
    """Serve the professional Gantt chart interface"""
    return send_from_directory('static', 'professional_gantt.html')


@app.route('/professional_gantt.js')
def serve_professional_gantt_js():
    """Serve the professional Gantt JavaScript file"""
    return send_from_directory('static', 'professional_gantt.js', mimetype='application/javascript')


@app.route('/test-auth')
@login_required
def test_auth():
    """Simple test route to verify authentication is working"""
    return f"✅ SUCCESS: Logged in as {current_user.username} (Role: {current_user.role}, Tail: {current_user.assigned_tail})"

@app.route('/debug-session')
def debug_session():
    """Debug endpoint to check session data"""
    from flask import request
    
    debug_info = {
        'current_user_authenticated': current_user.is_authenticated if hasattr(current_user, 'is_authenticated') else False,
        'current_user_id': getattr(current_user, 'id', None),
        'current_user_username': getattr(current_user, 'username', None),
        'session_data': dict(session),
        'cookies': dict(request.cookies),
        'headers': dict(request.headers),
        'is_production': os.environ.get('REPLIT_DEPLOYMENT') == '1',
        'app_config': {
            'SESSION_COOKIE_SECURE': app.config.get('SESSION_COOKIE_SECURE'),
            'SESSION_COOKIE_HTTPONLY': app.config.get('SESSION_COOKIE_HTTPONLY'),
            'SESSION_COOKIE_SAMESITE': app.config.get('SESSION_COOKIE_SAMESITE'),
            'SESSION_COOKIE_DOMAIN': app.config.get('SESSION_COOKIE_DOMAIN'),
            'REMEMBER_COOKIE_SECURE': app.config.get('REMEMBER_COOKIE_SECURE'),
        }
    }
    
    return jsonify(debug_info)

@app.route('/api/crew-stats')
@login_required
def crew_stats():
    """Get crew statistics for dashboard"""
    from models import User
    from datetime import datetime
    
    try:
        # Get crew counts
        total_crew = User.query.filter(User.role.in_(['pilot', 'cabin_server', 'commander'])).count()
        active_pilots = User.query.filter_by(role='pilot').count()
        
        # Mock vacation and flight data (would come from schedule blocks)
        on_vacation = 1
        scheduled_flights = 3
        
        return jsonify({
            'total_crew': total_crew,
            'active_pilots': active_pilots, 
            'on_vacation': on_vacation,
            'scheduled_flights': scheduled_flights
        })
    except Exception as e:
        logging.error(f"Error getting crew stats: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/crew-details')
@login_required 
def crew_details():
    """Get detailed crew information"""
    from models import User
    
    try:
        crew_members = User.query.filter(User.role.in_(['pilot', 'cabin_server', 'commander'])).all()
        
        crew_data = []
        for member in crew_members:
            crew_data.append({
                'name': f"{member.first_name or ''} {member.last_name or ''}".strip() or member.username,
                'role': member.role.title(),
                'status': 'Active',
                'current_assignment': None,
                'next_available': 'Available'
            })
        
        return jsonify(crew_data)
    except Exception as e:
        logging.error(f"Error getting crew details: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/timeline-gantt')
@login_required
def timeline_gantt():
    """Serve the timeline Gantt chart page with team-based access control"""
    logging.info(f"✅ TIMELINE GRANTED: User {current_user.username}, Role: {current_user.role}, Tail: {current_user.assigned_tail}")
    
    # Check base permissions
    if current_user.role == 'admin':
        has_permission = True
    elif current_user.role == 'commander':
        has_permission = current_user.has_permission('view_team', current_user.assigned_tail)
    elif current_user.role in ['pilot', 'cabin_server']:
        has_permission = current_user.has_permission('view_team_readonly', current_user.assigned_tail)
    else:
        has_permission = False
    
    if not has_permission:
        logging.warning(f"User {current_user.username} denied timeline access - insufficient permissions")
        return redirect(url_for('auth.login'))
    
    return send_from_directory('static', 'timeline_gantt.html')

@app.route('/direct-timeline')
@login_required  
def direct_timeline():
    """Full-featured timeline with server-side rendering to bypass cookie issues"""
    logging.info(f"Direct timeline access: User {current_user.username}, Role: {current_user.role}")
    
    # Serve the full timeline_gantt.html with all features
    return send_from_directory('static', 'timeline_gantt.html')

@app.route('/login-direct')
def login_direct():
    """Direct login page that handles authentication flow in one place"""
    return send_from_directory('static', 'login-direct.html')

@app.route('/embedded-timeline')
def embedded_timeline():
    """Embedded timeline with built-in authentication - no cookie dependencies"""
    return send_from_directory('static', 'embedded-timeline.html')

@app.route('/standalone-timeline')
def standalone_timeline():
    """Completely standalone timeline that works without any authentication"""
    return send_from_directory('static', 'standalone-timeline.html')


@app.route('/timeline_gantt.js')
def serve_timeline_gantt_js():
    """Serve the timeline Gantt JavaScript file"""
    return send_from_directory('static', 'timeline_gantt.js', mimetype='application/javascript')


@app.route('/api/schedule', methods=['GET', 'POST'])
def schedule_api():
    """API endpoint to return or create pilot schedule data"""
    if request.method == 'POST':
        # Handle creating new assignment
        try:
            data = request.json
            if not data:
                return jsonify({'success': False, 'error': 'No data provided'}), 400
            
            # Create new schedule block
            new_block = ScheduleBlock(
                user_id=data.get('pilot_id'),
                start_date=datetime.strptime(data.get('start_date'), '%Y-%m-%d').date(),
                end_date=datetime.strptime(data.get('end_date'), '%Y-%m-%d').date(),
                duty_type=data.get('duty_code'),
                flight_number=data.get('flight_number'),
                aircraft_tail=data.get('aircraft_tail'),
                notes=data.get('notes')
            )
            
            db.session.add(new_block)
            db.session.commit()
            
            return jsonify({
                'success': True,
                'id': new_block.id,
                'message': 'Assignment created successfully'
            })
            
        except Exception as e:
            logging.error(f"Error creating assignment: {e}")
            db.session.rollback()
            return jsonify({'success': False, 'error': str(e)}), 500
    
    # Handle GET request (existing functionality)
    try:
        # Get all pilots with their schedules
        pilots = User.query.filter_by(role='pilot').all()
        pilots_data = []
        
        for pilot in pilots:
            # Get pilot's schedule blocks
            schedule_blocks = ScheduleBlock.query.filter_by(user_id=pilot.id).all()
            
            # Convert blocks to both schedule array and blocks format
            schedule_array = [''] * 365  # Initialize with empty days for a year
            blocks_array = []  # For performance calculations
            today = date.today()
            
            for block in schedule_blocks:
                # Calculate days from today (index 0 = today)
                start_day = (block.start_date - today).days
                end_day = (block.end_date - today).days
                length = (block.end_date - block.start_date).days + 1
                
                # Add to blocks array for performance calculations
                blocks_array.append({
                    'start': start_day,
                    'length': length,
                    'role': block.duty_type
                })
                
                # Fill the schedule array for this block's duration
                if start_day <= 364:  # Only if the block starts within our 365-day window
                    for day in range(max(0, start_day), min(365, end_day + 1)):
                        if day >= 0:
                            schedule_array[day] = block.duty_type
            
            # Get pilot schedule info
            pilot_schedule = PilotSchedule.query.filter_by(user_id=pilot.id).first()
            
            pilot_data = {
                'id': pilot.employee_id or str(pilot.id),
                'name': f"{pilot.first_name} {pilot.last_name}" if pilot.first_name and pilot.last_name else pilot.username,
                'role': pilot_schedule.pilot_position if pilot_schedule else 'Pilot',
                'crew_role': getattr(pilot, 'crew_role', 'Pilot'),  # Add crew role for performance calculations
                'schedule': schedule_array,
                'blocks': blocks_array  # Add blocks for performance calculations
            }
            pilots_data.append(pilot_data)
        
        # If no pilots in database, return sample data for development
        if not pilots_data:
            logging.info("No pilots found in database, returning sample data")
            return get_sample_schedule_data()
        
        return jsonify(pilots_data)
        
    except Exception as e:
        logging.error(f"Error fetching schedule data: {e}")
        # Fallback to sample data if database query fails
        return get_sample_schedule_data()


@app.route('/api/structured-schedule')
def get_structured_schedule():
    """API endpoint to return schedule data in structured format for Gantt"""
    try:
        # Get all pilots with their schedules
        pilots = User.query.filter_by(role='pilot').all()
        structured_data = []
        
        for pilot in pilots:
            # Get pilot's schedule blocks
            schedule_blocks = ScheduleBlock.query.filter_by(user_id=pilot.id).all()
            
            for block in schedule_blocks:
                # Convert each block to the flat structure expected by structured Gantt
                current_date = block.start_date
                while current_date <= block.end_date:
                    structured_data.append({
                        'pilotId': pilot.id,
                        'name': f"{pilot.first_name} {pilot.last_name}" if pilot.first_name and pilot.last_name else pilot.username,
                        'date': current_date.strftime('%Y-%m-%d'),
                        'code': block.duty_type
                    })
                    current_date += timedelta(days=1)
        
        logging.info(f"Retrieved structured schedule data for {len(pilots)} pilots")
        return jsonify(structured_data)
        
    except Exception as e:
        logging.error(f"Error retrieving structured schedule: {str(e)}")
        return jsonify({'error': 'Failed to retrieve structured schedule data'}), 500


def get_sample_schedule_data():
    """Return sample data for development purposes"""
    try:
        with open('data/pilots.json', 'r') as f:
            return jsonify(json.load(f))
    except FileNotFoundError:
        logging.warning("No sample data file found")
        return jsonify([])


@app.route('/api/pilots_old', methods=['GET'])
def get_pilots_old():
    """Get all pilots"""
    pilots = User.query.filter_by(role='pilot').all()
    pilots_data = []
    
    for pilot in pilots:
        pilot_schedule = PilotSchedule.query.filter_by(user_id=pilot.id).first()
        pilot_data = {
            'id': pilot.id,
            'username': pilot.username,
            'email': pilot.email,
            'first_name': pilot.first_name,
            'last_name': pilot.last_name,
            'employee_id': pilot.employee_id,
            'pilot_position': pilot_schedule.pilot_position if pilot_schedule else None,
            'base_location': pilot_schedule.base_location if pilot_schedule else None,
            'pto_balance': pilot_schedule.pto_balance if pilot_schedule else 0,
            'pto_used': pilot_schedule.pto_used if pilot_schedule else 0,
            'is_active': pilot.is_active
        }
        pilots_data.append(pilot_data)
    
    return jsonify(pilots_data)


@app.route('/commander-crew')
@login_required
def commander_crew():
    """Commander crew management interface"""
    if current_user.role != 'commander':
        flash('Access denied. Commander role required.', 'error')
        return redirect('/')
    
    return send_from_directory('static', 'commander-crew.html')


@app.route('/api/search-crew')
@login_required
def search_crew():
    """Search for available crew members (admin/commander only)"""
    if current_user.role not in ['admin', 'commander']:
        return jsonify({'error': 'Access denied'}), 403
    
    search_term = request.args.get('q', '').strip()
    if not search_term:
        return jsonify([])
    
    try:
        # Search users who are not already assigned to a commander (available for assignment)
        query = User.query.filter(
            User.is_active == True,
            User.role.in_(['pilot', 'cabin_server']),
            db.or_(
                User.commander_id == None,
                User.commander_id != current_user.id if current_user.role == 'commander' else False
            ),
            db.or_(
                User.first_name.ilike(f'%{search_term}%'),
                User.last_name.ilike(f'%{search_term}%'),
                User.username.ilike(f'%{search_term}%'),
                User.email.ilike(f'%{search_term}%'),
                User.employee_id.ilike(f'%{search_term}%')
            )
        )
        
        available_crew = query.all()
        
        result = []
        for member in available_crew:
            result.append({
                'id': member.id,
                'username': member.username,
                'first_name': member.first_name,
                'last_name': member.last_name,
                'email': member.email,
                'role': member.role,
                'pilot_position': member.pilot_position,
                'employee_id': member.employee_id,
                'is_active': member.is_active
            })
        
        logging.info(f"Search for '{search_term}' returned {len(result)} available crew members")
        return jsonify(result)
        
    except Exception as e:
        logging.error(f"Error searching crew: {e}")
        return jsonify({'error': 'Search failed'}), 500


@app.route('/api/add-to-team/<int:member_id>', methods=['POST'])
@login_required
def add_to_team(member_id):
    """Add crew member to commander's team"""
    if current_user.role != 'commander':
        return jsonify({'error': 'Access denied. Commander role required.'}), 403
    
    try:
        member = User.query.get_or_404(member_id)
        
        # Check if member is available (not assigned to another commander)
        if member.commander_id and member.commander_id != current_user.id:
            return jsonify({'error': 'This crew member is already assigned to another commander'}), 400
        
        # Assign to current commander
        member.commander_id = current_user.id
        db.session.commit()
        
        logging.info(f"Commander {current_user.username} added {member.username} to their team")
        return jsonify({'success': True, 'message': 'Crew member added to team successfully'})
        
    except Exception as e:
        logging.error(f"Error adding member to team: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to add crew member to team'}), 500


@app.route('/api/remove-from-team/<int:member_id>', methods=['POST'])
@login_required
def remove_from_team(member_id):
    """Remove crew member from commander's team"""
    if current_user.role != 'commander':
        return jsonify({'error': 'Access denied. Commander role required.'}), 403
    
    try:
        member = User.query.get_or_404(member_id)
        
        # Check if member is on current commander's team
        if member.commander_id != current_user.id:
            return jsonify({'error': 'This crew member is not on your team'}), 400
        
        # Remove from team
        member.commander_id = None
        db.session.commit()
        
        logging.info(f"Commander {current_user.username} removed {member.username} from their team")
        return jsonify({'success': True, 'message': 'Crew member removed from team successfully'})
        
    except Exception as e:
        logging.error(f"Error removing member from team: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to remove crew member from team'}), 500


@app.route('/api/create-crew-member-commander', methods=['POST'])
@login_required
def create_crew_member_commander():
    """Create new crew member and assign to commander"""
    if current_user.role != 'commander':
        return jsonify({'error': 'Access denied. Commander role required.'}), 403
    
    try:
        data = request.json
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Validate required fields
        required_fields = ['first_name', 'last_name', 'username', 'email', 'role']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field.replace("_", " ").title()} is required'}), 400
        
        # Check if username or email already exists
        if User.query.filter_by(username=data['username']).first():
            return jsonify({'error': 'Username already exists'}), 400
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'error': 'Email already exists'}), 400
        
        # Create new user
        new_user = User(
            username=data['username'],
            email=data['email'],
            first_name=data['first_name'],
            last_name=data['last_name'],
            role=data['role'],
            pilot_position=data.get('pilot_position'),
            employee_id=data.get('employee_id'),
            work_phone=data.get('work_phone'),
            commander_id=current_user.id,  # Assign to current commander
            is_active=True,
            password_hash=generate_password_hash('temp123')  # Temporary password
        )
        
        db.session.add(new_user)
        db.session.commit()
        
        logging.info(f"Commander {current_user.username} created new crew member: {new_user.username}")
        return jsonify({
            'success': True, 
            'message': 'Crew member created successfully',
            'user_id': new_user.id,
            'temp_password': 'temp123'
        })
        
    except Exception as e:
        logging.error(f"Error creating crew member: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to create crew member'}), 500


@app.route('/api/pilots', methods=['POST'])
def create_pilot():
    """Create a new pilot"""
    data = request.json
    
    try:
        # Create user
        user = User(
            username=data['username'],
            email=data['email'],
            first_name=data.get('first_name'),
            last_name=data.get('last_name'),
            employee_id=data.get('employee_id'),
            role='pilot',
            password_hash='temp_hash'  # TODO: Implement proper password hashing
        )
        db.session.add(user)
        db.session.flush()  # Get the user ID
        
        # Create pilot schedule
        pilot_schedule = PilotSchedule(
            user_id=user.id,
            pilot_position=data.get('pilot_position', 'PIC'),
            base_location=data.get('base_location'),
            pto_balance=data.get('pto_balance', 30),
            pto_used=data.get('pto_used', 0)
        )
        db.session.add(pilot_schedule)
        
        db.session.commit()
        
        return jsonify({'message': 'Pilot created successfully', 'id': user.id}), 201
        
    except Exception as e:
        db.session.rollback()
        logging.error(f"Error creating pilot: {e}")
        return jsonify({'error': 'Failed to create pilot'}), 500


@app.route('/api/duty-types', methods=['GET'])
def get_duty_types():
    """Get all duty types"""
    duty_types = DutyType.query.filter_by(is_active=True).all()
    duty_types_data = [
        {
            'code': dt.code,
            'name': dt.name,
            'description': dt.description,
            'color': dt.color
        }
        for dt in duty_types
    ]
    return jsonify(duty_types_data)


@app.route('/api/schedule-blocks', methods=['POST'])
def create_schedule_block():
    """Create a new schedule block"""
    data = request.json
    
    try:
        user_id = data['user_id']
        
        # Get or create pilot schedule for this user
        pilot_schedule = PilotSchedule.query.filter_by(user_id=user_id).first()
        if not pilot_schedule:
            # Create a default pilot schedule if none exists
            pilot_schedule = PilotSchedule(
                user_id=user_id,
                pilot_position='PIC',
                pto_balance=30,
                pto_used=0
            )
            db.session.add(pilot_schedule)
            db.session.flush()  # Get the ID
        
        schedule_block = ScheduleBlock(
            pilot_schedule_id=pilot_schedule.id,
            user_id=user_id,
            start_date=datetime.strptime(data['start_date'], '%Y-%m-%d').date(),
            end_date=datetime.strptime(data['end_date'], '%Y-%m-%d').date(),
            duty_type=data['duty_type'],
            flight_number=data.get('flight_number'),
            aircraft_tail=data.get('aircraft_tail'),
            notes=data.get('notes'),
            created_at=datetime.now(),
            updated_at=datetime.now()
        )
        db.session.add(schedule_block)
        db.session.commit()
        
        return jsonify({'message': 'Schedule block created successfully', 'id': schedule_block.id}), 201
        
    except Exception as e:
        db.session.rollback()
        logging.error(f"Error creating schedule block: {e}")
        return jsonify({'error': 'Failed to create schedule block'}), 500


@app.route('/api/schedule-blocks/<int:block_id>', methods=['PUT', 'PATCH'])
def update_schedule_block(block_id):
    """Update an existing schedule block"""
    data = request.json
    
    try:
        schedule_block = ScheduleBlock.query.get_or_404(block_id)
        
        # Update fields if provided
        if 'start_date' in data:
            schedule_block.start_date = datetime.strptime(data['start_date'], '%Y-%m-%d').date()
        if 'end_date' in data:
            schedule_block.end_date = datetime.strptime(data['end_date'], '%Y-%m-%d').date()
        if 'duty_type' in data:
            schedule_block.duty_type = data['duty_type']
        if 'flight_number' in data:
            schedule_block.flight_number = data.get('flight_number')
        if 'aircraft_tail' in data:
            schedule_block.aircraft_tail = data.get('aircraft_tail')
        if 'notes' in data:
            schedule_block.notes = data.get('notes')
            
        schedule_block.updated_at = datetime.now()
        db.session.commit()
        
        return jsonify({'message': 'Schedule block updated successfully'}), 200
        
    except Exception as e:
        db.session.rollback()
        logging.error(f"Error updating schedule block {block_id}: {e}")
        return jsonify({'error': 'Failed to update schedule block'}), 500


@app.route('/api/schedule-blocks/<int:block_id>', methods=['DELETE'])
def delete_schedule_block(block_id):
    """Delete a schedule block"""
    try:
        schedule_block = ScheduleBlock.query.get_or_404(block_id)
        db.session.delete(schedule_block)
        db.session.commit()
        
        return jsonify({'message': 'Schedule block deleted successfully'}), 200
        
    except Exception as e:
        db.session.rollback()
        logging.error(f"Error deleting schedule block {block_id}: {e}")
        return jsonify({'error': 'Failed to delete schedule block'}), 500


@app.route('/api/schedule/update', methods=['POST'])
def bulk_update_schedule():
    """Bulk update schedule blocks for interactive table changes"""
    data = request.json
    
    try:
        pilot_id = data.get('pilot_id')
        blocks_data = data.get('blocks', [])
        
        if not pilot_id:
            return jsonify({'error': 'pilot_id is required'}), 400
        
        # Find the user by employee_id (string) first, then try by username
        user = User.query.filter_by(employee_id=pilot_id).first()
        if not user:
            user = User.query.filter_by(username=pilot_id).first()
        if not user:
            # Try to find by first name for backwards compatibility
            user = User.query.filter_by(first_name=pilot_id).first()
        
        if not user:
            return jsonify({'error': 'Pilot not found'}), 404
        
        # Clear existing blocks for this user
        ScheduleBlock.query.filter_by(user_id=user.id).delete()
        
        # Add new blocks
        today = date.today()
        
        for block_data in blocks_data:
            start_day = block_data.get('start', 0)
            length = block_data.get('length', 1)
            role = block_data.get('role', 'X')
            
            start_date = today + timedelta(days=start_day)
            end_date = today + timedelta(days=start_day + length - 1)
            
            # Get or create pilot schedule
            pilot_schedule = PilotSchedule.query.filter_by(user_id=user.id).first()
            
            schedule_block = ScheduleBlock(
                pilot_schedule_id=pilot_schedule.id if pilot_schedule else None,
                user_id=user.id,
                start_date=start_date,
                end_date=end_date,
                duty_type=role,
                created_at=datetime.now(),
                updated_at=datetime.now()
            )
            db.session.add(schedule_block)
        
        db.session.commit()
        logging.info(f"Updated schedule for pilot {pilot_id} with {len(blocks_data)} blocks")
        
        return jsonify({'message': 'Schedule updated successfully'}), 200
        
    except Exception as e:
        db.session.rollback()
        logging.error(f"Error bulk updating schedule: {e}")
        return jsonify({'error': 'Failed to update schedule'}), 500


@app.route('/api/timeline/update', methods=['POST'])
def update_timeline_block():
    """Update individual schedule block for vis-timeline drag/resize operations"""
    data = request.json
    
    try:
        pilot_id = data.get('pilotId')
        block_index = data.get('blockIndex')
        new_start = data.get('newStart')
        new_length = data.get('newLength')
        role = data.get('role')
        
        if not all([pilot_id, block_index is not None, new_start is not None, new_length is not None]):
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Find the user by employee_id (string) first, then try by username
        user = User.query.filter_by(employee_id=pilot_id).first()
        if not user:
            user = User.query.filter_by(username=pilot_id).first()
        if not user:
            user = User.query.filter_by(first_name=pilot_id).first()
        
        if not user:
            return jsonify({'error': 'Pilot not found'}), 404
        
        # Get the schedule block by index (this is a simplified approach)
        # In a real system, you'd want to use proper block IDs
        blocks = ScheduleBlock.query.filter_by(user_id=user.id).order_by(ScheduleBlock.start_date).all()
        
        if block_index >= len(blocks):
            return jsonify({'error': 'Block not found'}), 404
        
        # Update the block
        block = blocks[block_index]
        today = date.today()
        
        new_start_date = today + timedelta(days=new_start)
        new_end_date = today + timedelta(days=new_start + new_length - 1)
        
        block.start_date = new_start_date
        block.end_date = new_end_date
        block.duty_type = role
        block.updated_at = datetime.now()
        
        db.session.commit()
        logging.info(f"Updated block {block_index} for pilot {pilot_id}")
        
        return jsonify({'message': 'Block updated successfully'}), 200
        
    except Exception as e:
        db.session.rollback()
        logging.error(f"Error updating timeline block: {e}")
        return jsonify({'error': 'Failed to update block'}), 500


@app.route('/api/auth/status')
def api_auth_status():
    """API endpoint to check authentication status"""
    if current_user.is_authenticated:
        return jsonify({
            'authenticated': True,
            'user': {
                'id': current_user.id,
                'username': current_user.username,
                'first_name': current_user.first_name,
                'last_name': current_user.last_name,
                'role': current_user.role,
                'assigned_tail': current_user.assigned_tail
            }
        })
    else:
        return jsonify({'authenticated': False})

@app.route('/api/timeline', methods=['GET'])
def get_timeline_data():
    """Get timeline data for vis-timeline with schedule arrays"""
    try:
        # Get all active users with their schedule data
        users = User.query.filter_by(is_active=True).all()
        timeline_data = []
        
        for user in users:
            # Get schedule blocks for this user
            blocks = ScheduleBlock.query.filter_by(user_id=user.id).order_by(ScheduleBlock.start_date).all()
            
            # Create 365-day schedule array
            schedule = [''] * 365
            today = date.today()
            
            for block in blocks:
                # Calculate day offset from today
                start_offset = (block.start_date - today).days
                end_offset = (block.end_date - today).days
                
                # Fill schedule array for this block
                for day in range(max(0, start_offset), min(365, end_offset + 1)):
                    if 0 <= day < 365:
                        schedule[day] = block.duty_type
            
            # Only include users who have a proper name and are relevant for scheduling
            display_name = f"{user.first_name} {user.last_name}".strip() if user.first_name and user.last_name else user.username
            
            timeline_data.append({
                'id': user.employee_id or user.username,
                'name': display_name,
                'crew_role': user.crew_role or user.role,
                'schedule': schedule,
                'user_id': user.id  # Include for database operations
            })
        
        logging.info(f"Retrieved timeline data for {len(timeline_data)} users")
        return jsonify(timeline_data)
        
    except Exception as e:
        logging.error(f"Error retrieving timeline data: {e}")
        return jsonify({'error': 'Failed to retrieve timeline data'}), 500


# Static file serving routes (for development)
@app.route('/script.js')
def serve_script():
    """Serve the main script.js file with cache busting"""
    with open('static/script.js', 'r') as f:
        content = f.read()
    response = make_response(content)
    response.headers['Content-Type'] = 'application/javascript'
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response


@app.route('/interactive_schedule.js')
def serve_interactive_script():
    """Serve the interactive_schedule.js file with cache busting"""
    with open('static/interactive_schedule.js', 'r') as f:
        content = f.read()
    response = make_response(content)
    response.headers['Content-Type'] = 'application/javascript'
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response


@app.route('/style.css')
def serve_style():
    """Serve the main style.css file with cache busting"""
    with open('static/style.css', 'r') as f:
        content = f.read()
    response = make_response(content)
    response.headers['Content-Type'] = 'text/css'
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response


@app.route('/static/calendar/<path:filename>')
def serve_calendar_static(filename):
    """Serve calendar static files"""
    return send_from_directory('static/calendar', filename)


@app.route('/fullcalendar')
@login_required
def fullcalendar_page():
    """Redirect to Simple Calendar due to CDN reliability issues"""
    if current_user.role == 'admin':
        has_permission = True
    elif current_user.role == 'commander':
        has_permission = current_user.has_permission('manage_crew_team', current_user.assigned_tail)
    elif current_user.role in ['crew_scheduler', 'scheduler']:
        has_permission = True
    else:
        has_permission = False
        
    if not has_permission:
        logging.warning(f"User {current_user.username} denied FullCalendar access")
        return redirect(url_for('auth.login'))
    
    logging.info(f"FullCalendar access granted to user {current_user.username}")
    # Redirect to working Simple Calendar instead of broken FullCalendar CDN
    return send_from_directory('static', 'calendar-redirect.html')


@app.route('/fullcalendar-test')
@login_required
def fullcalendar_test():
    """Serve the FullCalendar test page"""
    return send_from_directory('static', 'fullcalendar-simple.html')


@app.route('/simple-calendar')
@login_required
def simple_calendar():
    """Serve the simple calendar page without external dependencies"""
    # Check permissions same as FullCalendar
    has_permission = False
    
    if current_user.role == 'admin':
        has_permission = True
    elif current_user.role == 'commander':
        has_permission = current_user.has_permission('manage_crew_team', current_user.assigned_tail)
    elif current_user.role in ['crew_scheduler', 'scheduler']:
        has_permission = True
    else:
        has_permission = False
        
    if not has_permission:
        logging.warning(f"User {current_user.username} denied Simple Calendar access")
        return redirect(url_for('auth.login'))
    
    logging.info(f"Simple Calendar access granted to user {current_user.username}")
    return send_from_directory('static', 'simple-calendar.html')


@app.route('/api/fullcalendar-data')
@login_required
def get_fullcalendar_data():
    """Get schedule data formatted for FullCalendar"""
    try:
        logging.info(f"FullCalendar data request from user: {current_user.username}, role: {current_user.role}")
        
        # Query users with their schedule blocks
        if current_user.role == 'admin':
            # Admin can see all users
            users = User.query.filter_by(is_active=True).all()
            logging.info(f"Admin user accessing all {len(users)} active users")
        elif current_user.role == 'commander':
            # Commander can see their team members AND themselves
            users = User.query.filter(
                db.or_(
                    User.commander_id == current_user.id,
                    User.id == current_user.id
                ),
                User.is_active == True
            ).all()
            logging.info(f"Commander {current_user.username} accessing their team of {len(users)} crew members (including self)")
        elif current_user.role in ['crew_scheduler', 'scheduler']:
            # Schedulers can see all users
            users = User.query.filter_by(is_active=True).all()
            logging.info(f"Scheduler user accessing all {len(users)} active users")
        else:
            # Other roles can only see themselves
            users = [current_user]
            logging.info(f"Standard user accessing own data only")
        
        result = []
        for user in users:
            # Get schedule blocks for this user
            schedule_blocks = ScheduleBlock.query.filter_by(user_id=user.id).all()
            
            user_data = {
                'id': user.id,
                'username': user.username,
                'first_name': user.first_name or '',
                'last_name': user.last_name or '',
                'email': user.email or '',
                'role': user.role or '',
                'crew_role': user.crew_role or '',
                'assigned_tail': user.assigned_tail or '',
                'pilot_position': user.pilot_position or '',
                'schedule_blocks': []
            }
            
            for block in schedule_blocks:
                user_data['schedule_blocks'].append({
                    'id': block.id,
                    'start_date': block.start_date.isoformat(),
                    'end_date': block.end_date.isoformat(),
                    'duty_type': block.duty_type or '',
                    'flight_number': block.flight_number or '',
                    'aircraft_tail': block.aircraft_tail or '',
                    'notes': block.notes or '',
                    'trip_status': block.trip_status or '',
                    'created_at': block.created_at.isoformat() if block.created_at else None
                })
            
            result.append(user_data)
        
        logging.info(f"Retrieved FullCalendar data: {len(result)} users with {sum(len(u['schedule_blocks']) for u in result)} total schedule blocks")
        
        response = make_response(jsonify(result))
        response.headers['Content-Type'] = 'application/json'
        return response
        
    except Exception as e:
        logging.error(f"Error retrieving FullCalendar data: {e}", exc_info=True)
        return jsonify({'error': f'Failed to retrieve schedule data: {str(e)}'}), 500


# Professional Gantt API Endpoints
@app.route('/api/gantt-schedule')
def get_gantt_schedule():
    """Get comprehensive schedule data for professional Gantt chart with role-based filtering"""
    try:
        # Role-based filtering for schedule blocks
        if current_user.role == 'admin':
            # Admin sees all schedule blocks
            user_filter = User.is_active == True
        elif current_user.role == 'commander':
            # Commander sees their team's schedule blocks AND their own
            user_filter = db.or_(
                User.commander_id == current_user.id,
                User.id == current_user.id
            )
        else:
            # Other roles see only their own schedule blocks
            user_filter = User.id == current_user.id
        
        # Query schedule blocks with pilot information and role-based filtering
        schedule_blocks = db.session.query(
            ScheduleBlock.id.label('blockId'),
            ScheduleBlock.start_date.label('startDate'),
            ScheduleBlock.end_date.label('endDate'),
            ScheduleBlock.duty_type.label('code'),
            ScheduleBlock.flight_number.label('flightNumber'),
            ScheduleBlock.aircraft_tail.label('aircraftTail'),
            ScheduleBlock.notes,
            ScheduleBlock.created_at.label('createdAt'),
            ScheduleBlock.created_by.label('createdBy'),
            ScheduleBlock.user_id.label('pilotId'),
            User.first_name,
            User.last_name,
            User.username
        ).join(User, User.id == ScheduleBlock.user_id).filter(user_filter).all()
        
        # Transform to JSON format
        result = []
        for block in schedule_blocks:
            pilot_name = f"{block.first_name or ''} {block.last_name or ''}".strip()
            if not pilot_name:
                pilot_name = block.username
                
            result.append({
                'blockId': block.blockId,
                'pilotId': block.pilotId,
                'name': pilot_name,
                'code': block.code,
                'startDate': block.startDate.isoformat(),
                'endDate': block.endDate.isoformat(),
                'flightNumber': block.flightNumber,
                'aircraftTail': block.aircraftTail,
                'notes': block.notes,
                'createdAt': block.createdAt.isoformat() if block.createdAt else None,
                'createdBy': block.createdBy
            })
        
        logging.info(f"Retrieved gantt schedule data for {len(result)} blocks")
        return jsonify(result)
        
    except Exception as e:
        logging.error(f"Error retrieving gantt schedule: {e}")
        return jsonify({'error': 'Failed to retrieve schedule data'}), 500


@app.route('/api/schedule-blocks', methods=['PUT'])
def update_schedule_block_gantt():
    """Update a schedule block for Gantt chart operations"""
    try:
        data = request.get_json()
        block_id = data.get('id')
        
        if not block_id:
            return jsonify({'error': 'Block ID is required'}), 400
        
        # Find the block
        block = ScheduleBlock.query.get(block_id)
        if not block:
            return jsonify({'error': 'Block not found'}), 404
        
        # Update fields
        if 'startDate' in data:
            block.start_date = datetime.fromisoformat(data['startDate'].replace('Z', '+00:00')).date()
        if 'endDate' in data:
            block.end_date = datetime.fromisoformat(data['endDate'].replace('Z', '+00:00')).date()
        if 'duty_code' in data:
            block.duty_type = data['duty_code']
        if 'flightNumber' in data:
            block.flight_number = data['flightNumber']
        if 'aircraftTail' in data:
            block.aircraft_tail = data['aircraftTail']
        if 'notes' in data:
            block.notes = data['notes']
        
        block.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        logging.info(f"Updated schedule block {block_id}")
        return jsonify({'success': True})
        
    except Exception as e:
        logging.error(f"Error updating schedule block: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to update schedule block'}), 500


@app.route('/api/schedule-blocks/<int:block_id>', methods=['DELETE'])
def delete_schedule_block_gantt(block_id):
    """Delete a schedule block for Gantt chart operations"""
    try:
        block = ScheduleBlock.query.get(block_id)
        if not block:
            return jsonify({'error': 'Block not found'}), 404
        
        db.session.delete(block)
        db.session.commit()
        
        logging.info(f"Deleted schedule block {block_id}")
        return jsonify({'success': True})
        
    except Exception as e:
        logging.error(f"Error deleting schedule block: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to delete schedule block'}), 500


# Update the existing conflicting DELETE route name
@app.route('/api/schedule-blocks/<int:block_id>/delete', methods=['DELETE'])
def delete_schedule_block_legacy(block_id):
    """Delete a schedule block (legacy endpoint)"""
    return delete_schedule_block_gantt(block_id)


@app.route('/api/schedule-statistics')
def get_schedule_statistics():
    """Get schedule statistics for reporting"""
    try:
        from sqlalchemy import func, extract
        
        current_year = datetime.now().year
        current_quarter = (datetime.now().month - 1) // 3 + 1
        
        # Total assignments this year
        total_assignments = db.session.query(func.count(ScheduleBlock.id)).filter(
            extract('year', ScheduleBlock.start_date) == current_year
        ).scalar()
        
        # Flight days (P + S) this year
        flight_days = db.session.query(func.sum(
            func.date_part('day', ScheduleBlock.end_date - ScheduleBlock.start_date) + 1
        )).filter(
            ScheduleBlock.duty_type.in_(['P', 'S']),
            extract('year', ScheduleBlock.start_date) == current_year
        ).scalar() or 0
        
        # Vacation days this year
        vacation_days = db.session.query(func.sum(
            func.date_part('day', ScheduleBlock.end_date - ScheduleBlock.start_date) + 1
        )).filter(
            ScheduleBlock.duty_type == 'V',
            extract('year', ScheduleBlock.start_date) == current_year
        ).scalar() or 0
        
        # Active pilots
        active_pilots = db.session.query(func.count(func.distinct(ScheduleBlock.user_id))).filter(
            extract('year', ScheduleBlock.start_date) == current_year
        ).scalar()
        
        result = {
            'totalAssignments': int(total_assignments),
            'flightDays': int(flight_days),
            'vacationDays': int(vacation_days),
            'activePilots': int(active_pilots),
            'currentYear': current_year,
            'currentQuarter': current_quarter
        }
        
        return jsonify(result)
        
    except Exception as e:
        logging.error(f"Error retrieving statistics: {e}")
        return jsonify({'error': 'Failed to retrieve statistics'}), 500


# Enhanced Crew Management API Endpoints

@app.route('/api/pilots', methods=['GET'])
def get_all_pilots():
    """Enhanced API endpoint to get pilots with role-based filtering"""
    try:
        # Role-based access control for pilot data
        if current_user.role == 'admin':
            # Admin sees all active users
            pilots = User.query.filter_by(is_active=True).all()
            logging.info(f"Admin user accessing all {len(pilots)} active users")
        elif current_user.role == 'commander':
            # Commander sees their assigned crew members AND themselves
            pilots = User.query.filter(
                db.or_(
                    User.commander_id == current_user.id,
                    User.id == current_user.id
                ),
                User.is_active == True
            ).all()
            logging.info(f"Commander {current_user.username} accessing their team of {len(pilots)} crew members (including self)")
        else:
            # Regular users see only themselves
            pilots = [current_user]
            logging.info(f"User {current_user.username} accessing own data only")
        
        result = []
        for pilot in pilots:
            # Debug logging to see what data we have
            logging.info(f"Processing pilot {pilot.id}: work_phone={pilot.work_phone}, work_email={pilot.work_email}")
            
            pilot_data = {
                'id': pilot.id,
                'username': pilot.username,
                'email': pilot.email,
                'first_name': pilot.first_name,
                'last_name': pilot.last_name,
                'role': getattr(pilot, 'role', None),
                'crew_role': getattr(pilot, 'crew_role', None),
                'is_active': pilot.is_active,
                'employee_id': pilot.employee_id,
                'work_phone': pilot.work_phone,
                'personal_phone': pilot.personal_phone,
                'work_email': pilot.work_email,
                'personal_email': pilot.personal_email,
                'date_of_birth': pilot.date_of_birth.isoformat() if pilot.date_of_birth else None,
                'pilot_position': pilot.pilot_position,
                'base_location': pilot.base_location,
                'pto_balance': pilot.pto_balance or 0,
                'pto_used': pilot.pto_used or 0,
                'training_135299': pilot.training_135299.isoformat() if pilot.training_135299 else None,
                'training_135293': pilot.training_135293.isoformat() if pilot.training_135293 else None,
                'training_135297': pilot.training_135297.isoformat() if pilot.training_135297 else None,
                'base_month_135299': pilot.base_month_135299.isoformat() if pilot.base_month_135299 else None,
                'base_month_135293': pilot.base_month_135293.isoformat() if pilot.base_month_135293 else None,
                'base_month_135297': pilot.base_month_135297.isoformat() if pilot.base_month_135297 else None,
                'street_address': pilot.street_address,
                'city': pilot.city,
                'state': pilot.state,
                'zip_code': pilot.zip_code,
                'country': pilot.country,
                'status': pilot.status or 'active',
                'created_at': pilot.created_at.isoformat() if pilot.created_at else None,
                'updated_at': pilot.updated_at.isoformat() if pilot.updated_at else None
            }
            result.append(pilot_data)
        
        logging.info(f"Retrieved {len(result)} pilots for settings")
        return jsonify(result)
        
    except Exception as e:
        logging.error(f"Error retrieving pilots: {e}")
        return jsonify({'error': 'Failed to retrieve pilots'}), 500


@app.route('/api/pilots/<int:pilot_id>/status', methods=['PUT'])
def update_pilot_status_api(pilot_id):
    """Update pilot status (active, suspended, removed)"""
    pilot = User.query.get_or_404(pilot_id)
    
    try:
        data = request.json
        if not data or 'status' not in data:
            return jsonify({'error': 'Status is required'}), 400
        
        valid_statuses = ['active', 'suspended', 'removed']
        new_status = data['status']
        
        if new_status not in valid_statuses:
            return jsonify({'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'}), 400
        
        pilot.status = new_status
        pilot.is_active = (new_status == 'active')
        pilot.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        logging.info(f"Updated pilot {pilot.first_name} {pilot.last_name} status to: {new_status}")
        
        return jsonify({
            'success': True,
            'message': f'Crew member status updated to {new_status}'
        })
        
    except Exception as e:
        logging.error(f"Error updating pilot status: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to update crew member status'}), 500


@app.route('/api/pilots', methods=['POST'])
def create_crew_member():
    """Create a new crew member via settings page"""
    try:
        data = request.json
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Validate required fields
        if not data.get('first_name') or not data.get('last_name'):
            return jsonify({'error': 'First name and last name are required'}), 400
        
        if not data.get('work_email') and not data.get('email'):
            return jsonify({'error': 'Work email is required'}), 400
        
        # Create unique username
        username = f"{data.get('first_name', '').lower()}{data.get('last_name', '').lower()}".replace(' ', '')
        
        # Check if username already exists and make it unique
        existing_user = User.query.filter_by(username=username).first()
        if existing_user:
            counter = 1
            while User.query.filter_by(username=f"{username}{counter}").first():
                counter += 1
            username = f"{username}{counter}"
        
        # Create new crew member
        new_pilot = User(
            username=username,
            email=data.get('work_email') or data.get('email'),
            first_name=data.get('first_name'),
            last_name=data.get('last_name'),
            role=data.get('role', 'pilot'),
            crew_role=data.get('crew_role', 'Pilot'),
            is_active=data.get('is_active', True),
            employee_id=data.get('employee_id'),
            work_phone=data.get('work_phone'),
            personal_phone=data.get('personal_phone'),
            work_email=data.get('work_email'),
            personal_email=data.get('personal_email'),
            date_of_birth=datetime.strptime(data.get('date_of_birth'), '%Y-%m-%d').date() if data.get('date_of_birth') else None,
            pilot_position=data.get('pilot_position', 'PIC'),
            base_location=data.get('base_location'),
            pto_balance=data.get('pto_balance', 28),
            pto_used=data.get('pto_used', 0),
            training_135299=datetime.strptime(data.get('training_135299'), '%Y-%m-%d').date() if data.get('training_135299') else None,
            training_135293=datetime.strptime(data.get('training_135293'), '%Y-%m-%d').date() if data.get('training_135293') else None,
            training_135297=datetime.strptime(data.get('training_135297'), '%Y-%m-%d').date() if data.get('training_135297') else None,
            base_month_135299=datetime.strptime(data.get('base_month_135299'), '%Y-%m-%d').date() if data.get('base_month_135299') else None,
            base_month_135293=datetime.strptime(data.get('base_month_135293'), '%Y-%m-%d').date() if data.get('base_month_135293') else None,
            base_month_135297=datetime.strptime(data.get('base_month_135297'), '%Y-%m-%d').date() if data.get('base_month_135297') else None,
            status=data.get('status', 'active')
        )
        
        db.session.add(new_pilot)
        db.session.commit()
        
        logging.info(f"Created new crew member: {new_pilot.first_name} {new_pilot.last_name}")
        
        return jsonify({
            'success': True,
            'id': new_pilot.id,
            'message': 'Crew member added successfully'
        })
        
    except Exception as e:
        logging.error(f"Error creating crew member: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to create crew member'}), 500


@app.route('/api/pilots/<int:pilot_id>', methods=['PUT'])
def update_crew_member(pilot_id):
    """Update crew member information"""
    pilot = User.query.get_or_404(pilot_id)
    
    try:
        data = request.json
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Log the incoming data for debugging
        logging.info(f"Updating pilot {pilot_id} with data: {data}")
        
        # Update pilot fields - handle empty strings as None
        if 'first_name' in data:
            pilot.first_name = data['first_name'] or None
        if 'last_name' in data:
            pilot.last_name = data['last_name'] or None
        if 'work_phone' in data:
            pilot.work_phone = data['work_phone'] or None
        if 'personal_phone' in data:
            pilot.personal_phone = data['personal_phone'] or None
        if 'work_email' in data:
            pilot.work_email = data['work_email'] or None
            pilot.email = data['work_email'] or pilot.email  # Keep email field in sync
        if 'email' in data and not data.get('work_email'):
            pilot.work_email = data['email'] or None
            pilot.email = data['email'] or pilot.email
        if 'personal_email' in data:
            pilot.personal_email = data['personal_email'] or None
        if 'date_of_birth' in data and data['date_of_birth']:
            try:
                pilot.date_of_birth = datetime.strptime(data['date_of_birth'], '%Y-%m-%d').date()
            except ValueError:
                logging.warning(f"Invalid date format for date_of_birth: {data['date_of_birth']}")
        if 'pilot_position' in data:
            pilot.pilot_position = data['pilot_position'] or None
        if 'base_location' in data:
            pilot.base_location = data['base_location'] or None
        if 'employee_id' in data:
            pilot.employee_id = data['employee_id'] or None
        if 'training_135299' in data and data['training_135299']:
            try:
                pilot.training_135299 = datetime.strptime(data['training_135299'], '%Y-%m-%d').date()
            except ValueError:
                logging.warning(f"Invalid date format for training_135299: {data['training_135299']}")
        if 'training_135293' in data and data['training_135293']:
            try:
                pilot.training_135293 = datetime.strptime(data['training_135293'], '%Y-%m-%d').date()
            except ValueError:
                logging.warning(f"Invalid date format for training_135293: {data['training_135293']}")
        if 'training_135297' in data and data['training_135297']:
            try:
                pilot.training_135297 = datetime.strptime(data['training_135297'], '%Y-%m-%d').date()
            except ValueError:
                logging.warning(f"Invalid date format for training_135297: {data['training_135297']}")
        
        # Handle BASE MONTH fields
        if 'base_month_135299' in data and data['base_month_135299']:
            try:
                pilot.base_month_135299 = datetime.strptime(data['base_month_135299'], '%Y-%m-%d').date()
            except ValueError:
                logging.warning(f"Invalid date format for base_month_135299: {data['base_month_135299']}")
        if 'base_month_135293' in data and data['base_month_135293']:
            try:
                pilot.base_month_135293 = datetime.strptime(data['base_month_135293'], '%Y-%m-%d').date()
            except ValueError:
                logging.warning(f"Invalid date format for base_month_135293: {data['base_month_135293']}")
        if 'base_month_135297' in data and data['base_month_135297']:
            try:
                pilot.base_month_135297 = datetime.strptime(data['base_month_135297'], '%Y-%m-%d').date()
            except ValueError:
                logging.warning(f"Invalid date format for base_month_135297: {data['base_month_135297']}")
        if 'street_address' in data:
            pilot.street_address = data['street_address'] or None
        if 'city' in data:
            pilot.city = data['city'] or None
        if 'state' in data:
            pilot.state = data['state'] or None
        if 'zip_code' in data:
            pilot.zip_code = data['zip_code'] or None
        if 'country' in data:
            pilot.country = data['country'] or None
        
        pilot.updated_at = datetime.utcnow()
        
        # Log the pilot object before commit to see what's being saved
        logging.info(f"Before commit - Pilot data: work_phone={pilot.work_phone}, personal_phone={pilot.personal_phone}, work_email={pilot.work_email}, personal_email={pilot.personal_email}")
        
        db.session.commit()
        
        # Log after commit to verify data was saved
        db.session.refresh(pilot)
        logging.info(f"After commit - Pilot data: work_phone={pilot.work_phone}, personal_phone={pilot.personal_phone}, work_email={pilot.work_email}, personal_email={pilot.personal_email}")
        
        logging.info(f"Updated crew member: {pilot.first_name} {pilot.last_name}")
        
        return jsonify({
            'success': True,
            'message': 'Crew member updated successfully'
        })
        
    except Exception as e:
        logging.error(f"Error updating crew member: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to update crew member'}), 500


# =============================================================================
# ADMIN ROUTES - Team Management System
# =============================================================================

@app.route('/admin')
@login_required
def admin_dashboard():
    """Admin dashboard for system administration"""
    if current_user.role != 'admin':
        return redirect(url_for('index'))
    
    return send_from_directory('static', 'admin.html')


@app.route('/api/admin/overview')
@login_required
def admin_overview():
    """Get admin overview statistics"""
    if current_user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    try:
        # Get overview statistics
        total_tails = TailNumber.query.filter_by(is_active=True).count()
        total_commanders = User.query.filter_by(role='commander', is_active=True).count()
        total_crew_members = User.query.filter(User.role.in_(['pilot', 'cabin_server']), User.is_active == True).count()
        pending_transfers = CrewTransfer.query.filter_by(status='pending').count()
        
        # Get team structure
        teams = db.session.query(
            TailNumber.id,
            TailNumber.tail_number,
            TailNumber.aircraft_type,
            User.first_name.label('commander_first_name'),
            User.last_name.label('commander_last_name')
        ).outerjoin(User, TailNumber.commander_id == User.id).filter(TailNumber.is_active == True).all()
        
        team_structure = []
        for team in teams:
            commander_name = None
            if team.commander_first_name and team.commander_last_name:
                commander_name = f"{team.commander_first_name} {team.commander_last_name}"
            
            # Get team members for this tail
            members = User.query.filter(
                User.assigned_tail == team.tail_number,
                User.role.in_(['pilot', 'cabin_server']),
                User.is_active == True
            ).all()
            
            team_structure.append({
                'tail_number': team.tail_number,
                'aircraft_type': team.aircraft_type,
                'commander_name': commander_name,
                'member_count': len(members),
                'members': [{'name': f"{m.first_name} {m.last_name}", 'role': m.crew_role} for m in members]
            })
        
        return jsonify({
            'total_tails': total_tails,
            'total_commanders': total_commanders,
            'total_crew_members': total_crew_members,
            'pending_transfers': pending_transfers,
            'team_structure': team_structure
        })
        
    except Exception as e:
        logging.error(f"Error getting admin overview: {e}")
        return jsonify({'error': 'Failed to load overview data'}), 500


@app.route('/api/admin/tails')
@login_required
def admin_get_tails():
    """Get all tail numbers for admin"""
    if current_user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    try:
        tails = db.session.query(
            TailNumber.id,
            TailNumber.tail_number,
            TailNumber.aircraft_type,
            TailNumber.is_active,
            TailNumber.commander_id,
            User.first_name.label('commander_first_name'),
            User.last_name.label('commander_last_name')
        ).outerjoin(User, TailNumber.commander_id == User.id).all()
        
        tail_list = []
        for tail in tails:
            commander_name = None
            if tail.commander_first_name and tail.commander_last_name:
                commander_name = f"{tail.commander_first_name} {tail.commander_last_name}"
            
            # Count team members
            member_count = User.query.filter(
                User.assigned_tail == tail.tail_number,
                User.is_active == True
            ).count()
            
            tail_list.append({
                'id': tail.id,
                'tail_number': tail.tail_number,
                'aircraft_type': tail.aircraft_type,
                'is_active': tail.is_active,
                'commander_id': tail.commander_id,
                'commander_name': commander_name,
                'member_count': member_count
            })
        
        return jsonify(tail_list)
        
    except Exception as e:
        logging.error(f"Error getting tail numbers: {e}")
        return jsonify({'error': 'Failed to load tail numbers'}), 500


@app.route('/api/admin/tails', methods=['POST'])
@login_required
def admin_add_tail():
    """Add new tail number"""
    if current_user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    try:
        data = request.get_json()
        tail_number = data.get('tail_number', '').strip().upper()
        aircraft_type = data.get('aircraft_type', '').strip()
        commander_id = data.get('commander_id')
        
        if not tail_number:
            return jsonify({'error': 'Tail number is required'}), 400
        
        # Check if tail number already exists
        existing = TailNumber.query.filter_by(tail_number=tail_number).first()
        if existing:
            return jsonify({'error': 'Tail number already exists'}), 400
        
        # Create new tail number
        new_tail = TailNumber(
            tail_number=tail_number,
            aircraft_type=aircraft_type,
            commander_id=commander_id if commander_id else None,
            created_by=current_user.id
        )
        
        db.session.add(new_tail)
        db.session.commit()
        
        logging.info(f"Admin {current_user.username} added tail number {tail_number}")
        return jsonify({'success': True, 'message': 'Tail number added successfully'})
        
    except Exception as e:
        logging.error(f"Error adding tail number: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to add tail number'}), 500


@app.route('/api/admin/tails/<int:tail_id>/commander', methods=['POST'])
@login_required
def admin_assign_commander(tail_id):
    """Assign commander to tail number"""
    if current_user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    try:
        data = request.get_json()
        commander_id = data.get('commander_id')
        
        if not commander_id:
            return jsonify({'error': 'Commander ID is required'}), 400
        
        # Get tail and commander
        tail = TailNumber.query.get_or_404(tail_id)
        commander = User.query.filter_by(id=commander_id, role='commander').first()
        
        if not commander:
            return jsonify({'error': 'Invalid commander'}), 400
        
        # Update tail assignment
        tail.commander_id = commander_id
        tail.updated_at = datetime.utcnow()
        
        # Update commander's assigned tail
        commander.assigned_tail = tail.tail_number
        
        db.session.commit()
        
        logging.info(f"Admin {current_user.username} assigned commander {commander.username} to tail {tail.tail_number}")
        return jsonify({'success': True, 'message': 'Commander assigned successfully'})
        
    except Exception as e:
        logging.error(f"Error assigning commander: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to assign commander'}), 500


@app.route('/api/admin/commanders')
@login_required
def admin_get_commanders():
    """Get all commanders for admin"""
    if current_user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    try:
        commanders = User.query.filter_by(role='commander').all()
        
        commander_list = []
        for commander in commanders:
            # Count team members
            team_count = User.query.filter(
                User.commander_id == commander.id,
                User.is_active == True
            ).count()
            
            commander_list.append({
                'id': commander.id,
                'username': commander.username,
                'first_name': commander.first_name,
                'last_name': commander.last_name,
                'email': commander.email,
                'assigned_tail': commander.assigned_tail,
                'active': commander.is_active,
                'team_count': team_count
            })
        
        return jsonify(commander_list)
        
    except Exception as e:
        logging.error(f"Error getting commanders: {e}")
        return jsonify({'error': 'Failed to load commanders'}), 500


@app.route('/api/admin/commanders', methods=['POST'])
@login_required
def admin_add_commander():
    """Add new commander"""
    if current_user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    try:
        data = request.get_json()
        username = data.get('username', '').strip()
        first_name = data.get('first_name', '').strip()
        last_name = data.get('last_name', '').strip()
        email = data.get('email', '').strip()
        temp_password = data.get('temp_password', '').strip()
        
        if not all([username, first_name, last_name, email, temp_password]):
            return jsonify({'error': 'All fields are required'}), 400
        
        # Check if username already exists
        existing_user = User.query.filter_by(username=username).first()
        if existing_user:
            return jsonify({'error': 'Username already exists'}), 400
        
        # Check if email already exists
        existing_email = User.query.filter_by(email=email).first()
        if existing_email:
            return jsonify({'error': 'Email already exists'}), 400
        
        # Create new commander
        new_commander = User(
            username=username,
            email=email,
            first_name=first_name,
            last_name=last_name,
            role='commander',
            is_active=True,
            temp_password=temp_password,
            password_changed=False,
            invitation_status='created'
        )
        
        # Set password hash from temp password
        from werkzeug.security import generate_password_hash
        new_commander.password_hash = generate_password_hash(temp_password)
        
        db.session.add(new_commander)
        db.session.commit()
        
        logging.info(f"Admin {current_user.username} created commander {username}")
        return jsonify({'success': True, 'message': 'Commander added successfully'})
        
    except Exception as e:
        logging.error(f"Error adding commander: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to add commander'}), 500


@app.route('/api/admin/commanders/<int:commander_id>/status', methods=['POST'])
@login_required
def admin_toggle_commander_status(commander_id):
    """Toggle commander active status"""
    if current_user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    try:
        data = request.get_json()
        is_active = data.get('is_active', True)
        
        commander = User.query.filter_by(id=commander_id, role='commander').first()
        if not commander:
            return jsonify({'error': 'Commander not found'}), 404
        
        commander.is_active = is_active
        db.session.commit()
        
        action = 'activated' if is_active else 'suspended'
        logging.info(f"Admin {current_user.username} {action} commander {commander.username}")
        return jsonify({'success': True, 'message': f'Commander {action} successfully'})
        
    except Exception as e:
        logging.error(f"Error toggling commander status: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to update commander status'}), 500


@app.route('/api/admin/transfers')
@login_required
def admin_get_transfers():
    """Get all transfer requests for admin"""
    if current_user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403
    
    try:
        transfers = db.session.query(
            CrewTransfer.id,
            CrewTransfer.status,
            CrewTransfer.requested_at,
            CrewTransfer.responded_at,
            User.first_name.label('user_first_name'),
            User.last_name.label('user_last_name'),
            User.email.label('user_email')
        ).join(User, CrewTransfer.user_id == User.id).all()
        
        transfer_list = []
        for transfer in transfers:
            # Get commander names
            from_commander = User.query.get(transfer.from_commander_id)
            to_commander = User.query.get(transfer.to_commander_id)
            
            transfer_list.append({
                'id': transfer.id,
                'user_name': f"{transfer.user_first_name} {transfer.user_last_name}",
                'user_email': transfer.user_email,
                'from_commander_name': f"{from_commander.first_name} {from_commander.last_name}" if from_commander else "Unknown",
                'to_commander_name': f"{to_commander.first_name} {to_commander.last_name}" if to_commander else "Unknown",
                'status': transfer.status,
                'requested_at': transfer.requested_at.isoformat() if transfer.requested_at else None,
                'responded_at': transfer.responded_at.isoformat() if transfer.responded_at else None
            })
        
        return jsonify(transfer_list)
        
    except Exception as e:
        logging.error(f"Error getting transfers: {e}")
        return jsonify({'error': 'Failed to load transfers'}), 500