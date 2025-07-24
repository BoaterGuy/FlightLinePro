#!/usr/bin/env python3
"""
Script to create initial admin users for FLAPS authentication system
"""
from app_new import app, db
from models import User
import sys

def create_admin_user():
    """Create default admin users for each role"""
    with app.app_context():
        # Create admin users if they don't exist
        users_to_create = [
            {
                'username': 'commander',
                'email': 'commander@flaps.local',
                'password': 'commander123',
                'first_name': 'System',
                'last_name': 'Commander',
                'role': 'commander',
                'crew_role': 'Pilot',
                'pilot_position': 'PIC'
            },
            {
                'username': 'crew_scheduler',
                'email': 'crew@flaps.local', 
                'password': 'crew123',
                'first_name': 'Crew',
                'last_name': 'Scheduler',
                'role': 'crew_scheduler',
                'crew_role': 'Scheduler',
                'pilot_position': 'Scheduler'
            },
            {
                'username': 'scheduler',
                'email': 'scheduler@flaps.local',
                'password': 'schedule123', 
                'first_name': 'Schedule',
                'last_name': 'Manager',
                'role': 'scheduler',
                'crew_role': 'Scheduler',
                'pilot_position': 'Scheduler'
            },
            {
                'username': 'pilot1',
                'email': 'pilot1@flaps.local',
                'password': 'pilot123',
                'first_name': 'John',
                'last_name': 'Pilot',
                'role': 'pilot',
                'crew_role': 'Pilot',
                'pilot_position': 'PIC'
            },
            {
                'username': 'cabin1',
                'email': 'cabin1@flaps.local',
                'password': 'cabin123',
                'first_name': 'Jane',
                'last_name': 'Server',
                'role': 'cabin_server',
                'crew_role': 'Cabin Server',
                'pilot_position': 'CS'
            }
        ]
        
        created_users = []
        for user_data in users_to_create:
            # Check if user already exists
            existing_user = User.query.filter_by(username=user_data['username']).first()
            if not existing_user:
                # Create new user
                user = User(
                    username=user_data['username'],
                    email=user_data['email'],
                    first_name=user_data['first_name'],
                    last_name=user_data['last_name'],
                    role=user_data['role'],
                    crew_role=user_data['crew_role'],
                    pilot_position=user_data['pilot_position'],
                    is_active=True,
                    status='active'
                )
                user.set_password(user_data['password'])
                db.session.add(user)
                created_users.append(user_data['username'])
                print(f"✓ Created user: {user_data['username']} ({user_data['role']})")
            else:
                print(f"• User already exists: {user_data['username']}")
        
        # Commit all changes
        if created_users:
            db.session.commit()
            print(f"\n✓ Successfully created {len(created_users)} new users")
        else:
            print("\n• No new users created - all users already exist")
        
        # Display login information
        print("\n" + "="*60)
        print("FLAPS AUTHENTICATION SYSTEM - LOGIN CREDENTIALS")
        print("="*60)
        for user_data in users_to_create:
            print(f"Role: {user_data['role'].replace('_', ' ').title()}")
            print(f"  Username: {user_data['username']}")
            print(f"  Password: {user_data['password']}")
            print(f"  Access Level: {', '.join(get_role_permissions(user_data['role']))}")
            print()

def get_role_permissions(role):
    """Get permission descriptions for a role"""
    permissions = {
        'commander': ['Full System Access', 'Crew Management', 'All Schedules'],
        'crew_scheduler': ['Schedule Management', 'Crew Management', 'All Schedules'],
        'scheduler': ['Schedule Viewing', 'Schedule Management'],
        'pilot': ['Personal Schedule', 'Own Profile'],
        'cabin_server': ['Personal Schedule', 'Own Profile']
    }
    return permissions.get(role, [])

if __name__ == '__main__':
    print("FLAPS Authentication Setup")
    print("Creating admin users...")
    create_admin_user()