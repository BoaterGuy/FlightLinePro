import json
import logging
from datetime import datetime, date, timedelta
from app_new import app, db
from models import User, PilotSchedule, ScheduleBlock, DutyType

logging.basicConfig(level=logging.INFO)

def seed_database():
    """Seed the database with initial data"""
    
    with app.app_context():
        logging.info("Starting database seeding...")
        
        # Create sample users if they don't exist
        if User.query.count() == 0:
            # Create sample pilots
            pilots_data = [
                {
                    'username': 'mmotsis',
                    'email': 'mike.motsis@flaps.com',
                    'first_name': 'Mike',
                    'last_name': 'Motsis',
                    'employee_id': 'MMOT',
                    'pilot_position': 'PIC',
                    'base_location': 'LAS',
                    'pto_balance': 28,
                    'pto_used': 7
                },
                {
                    'username': 'dbooher',
                    'email': 'dylan.booher@flaps.com',
                    'first_name': 'Dylan',
                    'last_name': 'Booher',
                    'employee_id': 'BOOH',
                    'pilot_position': 'SIC',
                    'base_location': 'LAS',
                    'pto_balance': 30,
                    'pto_used': 5
                },
                {
                    'username': 'jsmith',
                    'email': 'john.smith@flaps.com',
                    'first_name': 'John',
                    'last_name': 'Smith',
                    'employee_id': 'JOHN',
                    'pilot_position': 'PIC',
                    'base_location': 'LAX',
                    'pto_balance': 25,
                    'pto_used': 10
                },
                {
                    'username': 'swilliams',
                    'email': 'sara.williams@flaps.com',
                    'first_name': 'Sara',
                    'last_name': 'Williams',
                    'employee_id': 'SARA',
                    'pilot_position': 'SIC',
                    'base_location': 'LAX',
                    'pto_balance': 32,
                    'pto_used': 3
                }
            ]
            
            for pilot_data in pilots_data:
                # Create user
                user = User(
                    username=pilot_data['username'],
                    email=pilot_data['email'],
                    first_name=pilot_data['first_name'],
                    last_name=pilot_data['last_name'],
                    employee_id=pilot_data['employee_id'],
                    role='pilot',
                    password_hash='temp_hash_123',  # TODO: Implement proper password hashing
                    is_active=True
                )
                db.session.add(user)
                db.session.flush()  # Get the user ID
                
                # Create pilot schedule
                pilot_schedule = PilotSchedule(
                    user_id=user.id,
                    pilot_position=pilot_data['pilot_position'],
                    base_location=pilot_data['base_location'],
                    pto_balance=pilot_data['pto_balance'],
                    pto_used=pilot_data['pto_used']
                )
                db.session.add(pilot_schedule)
                db.session.flush()  # Get the pilot_schedule ID
                
                # Create sample schedule blocks for each pilot
                create_sample_schedule_blocks(user.id, pilot_schedule.id)
                
                logging.info(f"Created pilot: {pilot_data['first_name']} {pilot_data['last_name']}")
            
            db.session.commit()
            logging.info("Sample pilots created successfully")
        else:
            logging.info("Users already exist, skipping pilot creation")
        
        # Create admin user if doesn't exist
        admin = User.query.filter_by(role='admin').first()
        if not admin:
            admin_user = User(
                username='admin',
                email='admin@flaps.com',
                first_name='System',
                last_name='Administrator',
                employee_id='ADMIN',
                role='admin',
                password_hash='admin_hash_123',
                is_active=True
            )
            db.session.add(admin_user)
            db.session.commit()
            logging.info("Admin user created")
        
        logging.info("Database seeding completed!")


def create_sample_schedule_blocks(user_id, pilot_schedule_id):
    """Create sample schedule blocks for a pilot"""
    
    # Create some sample blocks starting from today
    today = date.today()
    
    # Sample schedule patterns
    schedule_patterns = [
        {'start_offset': 0, 'length': 3, 'duty_type': 'P'},    # 3 days PIC starting today
        {'start_offset': 4, 'length': 2, 'duty_type': 'X'},    # 2 days off
        {'start_offset': 6, 'length': 4, 'duty_type': 'S'},    # 4 days SIC
        {'start_offset': 11, 'length': 1, 'duty_type': 'H'},   # 1 day cabin server
        {'start_offset': 13, 'length': 3, 'duty_type': 'V'},   # 3 days vacation
        {'start_offset': 17, 'length': 5, 'duty_type': 'P'},   # 5 days PIC
        {'start_offset': 23, 'length': 2, 'duty_type': 'X'},   # 2 days off
        {'start_offset': 26, 'length': 2, 'duty_type': 'R'},   # 2 days recurrent training
        {'start_offset': 29, 'length': 3, 'duty_type': 'P'},   # 3 days PIC
    ]
    
    for pattern in schedule_patterns:
        start_date = today + timedelta(days=pattern['start_offset'])
        end_date = start_date + timedelta(days=pattern['length'] - 1)
        
        schedule_block = ScheduleBlock(
            pilot_schedule_id=pilot_schedule_id,
            user_id=user_id,
            start_date=start_date,
            end_date=end_date,
            duty_type=pattern['duty_type'],
            created_by=user_id
        )
        db.session.add(schedule_block)


if __name__ == '__main__':
    seed_database()