import json
import logging
from datetime import datetime, date, timedelta
from flask import jsonify, make_response, send_from_directory, request
from app_new import app, db
from models import User, PilotSchedule, ScheduleBlock, DutyType


@app.route('/')
def index():
    """Serve the main dashboard with cache busting"""
    with open('static/index.html', 'r') as f:
        content = f.read()
    response = make_response(content)
    response.headers['Content-Type'] = 'text/html'
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response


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


@app.route('/api/schedule')
def get_schedule():
    """API endpoint to return pilot schedule data from database"""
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


@app.route('/api/pilots', methods=['GET'])
def get_pilots():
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
        schedule_block = ScheduleBlock(
            pilot_schedule_id=data['pilot_schedule_id'],
            user_id=data['user_id'],
            start_date=datetime.strptime(data['start_date'], '%Y-%m-%d').date(),
            end_date=datetime.strptime(data['end_date'], '%Y-%m-%d').date(),
            duty_type=data['duty_type'],
            flight_number=data.get('flight_number'),
            aircraft_tail=data.get('aircraft_tail'),
            notes=data.get('notes')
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


@app.route('/api/timeline', methods=['GET'])
def get_timeline_data():
    """Get timeline data for vis-timeline with schedule arrays"""
    try:
        # Get all users with their schedule data
        users = User.query.all()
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
            
            timeline_data.append({
                'id': user.employee_id or user.username,
                'name': f"{user.first_name} {user.last_name}".strip(),
                'crew_role': user.role,
                'schedule': schedule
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