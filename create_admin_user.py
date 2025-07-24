#!/usr/bin/env python3
"""
Create an admin user and sample tail numbers for the enhanced FLAPS system
"""
from app_new import app, db
from models import User, TailNumber
import sys

def create_admin_and_setup():
    """Create admin user and sample tail numbers"""
    with app.app_context():
        # Create admin user if doesn't exist
        admin_user = User.query.filter_by(username='admin').first()
        if not admin_user:
            admin_user = User(
                username='admin',
                email='admin@flaps.local',
                first_name='System',
                last_name='Administrator',
                role='admin',
                crew_role='Administrator',
                is_active=True,
                status='active'
            )
            admin_user.set_password('admin123')
            db.session.add(admin_user)
            print("✓ Created admin user")
        else:
            print("• Admin user already exists")
        
        # Create sample tail numbers
        tail_numbers = [
            {
                'tail_number': 'N92FX',
                'aircraft_type': 'Citation XLS+',
                'team_name': 'Delta Team'
            },
            {
                'tail_number': 'N100FX', 
                'aircraft_type': 'Gulfstream G650',
                'team_name': 'Alpha Team'
            }
        ]
        
        created_tails = []
        for tail_data in tail_numbers:
            existing_tail = TailNumber.query.filter_by(tail_number=tail_data['tail_number']).first()
            if not existing_tail:
                tail = TailNumber(
                    tail_number=tail_data['tail_number'],
                    aircraft_type=tail_data['aircraft_type'],
                    team_name=tail_data['team_name'],
                    is_active=True,
                    created_by=admin_user.id
                )
                db.session.add(tail)
                created_tails.append(tail_data['tail_number'])
                print(f"✓ Created tail number: {tail_data['tail_number']}")
            else:
                print(f"• Tail number already exists: {tail_data['tail_number']}")
        
        # Update existing users with tail assignments
        # Assign commander to first tail
        commander = User.query.filter_by(username='commander').first()
        if commander:
            commander.assigned_tail = 'N92FX'
            commander.role = 'commander'  # Ensure role is set
            
            # Update tail with commander
            tail_n92fx = TailNumber.query.filter_by(tail_number='N92FX').first()
            if tail_n92fx:
                tail_n92fx.commander_id = commander.id
            
            print("✓ Assigned commander to N92FX")
        
        # Assign pilots and cabin servers to tails
        pilot1 = User.query.filter_by(username='pilot1').first()
        if pilot1:
            pilot1.assigned_tail = 'N92FX'
            print("✓ Assigned pilot1 to N92FX team")
            
        cabin1 = User.query.filter_by(username='cabin1').first()
        if cabin1:
            cabin1.assigned_tail = 'N92FX'
            print("✓ Assigned cabin1 to N92FX team")
        
        # Commit all changes
        db.session.commit()
        
        print("\n" + "="*60)
        print("ENHANCED FLAPS SYSTEM - ROLE SUMMARY")
        print("="*60)
        print("Admin (username: admin, password: admin123)")
        print("  • View all teams and statistics (read-only)")
        print("  • Add/manage tail numbers")
        print("  • Dashboard with all team activities")
        print()
        print("Commander (username: commander, password: commander123)")
        print("  • Full access to assigned tail: N92FX")
        print("  • Manage crew for N92FX team")
        print("  • Edit schedules and settings")
        print()
        print("Pilot/Cabin Server (pilot1/cabin1)")
        print("  • Read-only access to N92FX team data")
        print("  • View schedules and team information")
        print()
        print("Created Tail Numbers:")
        for tail_data in tail_numbers:
            print(f"  • {tail_data['tail_number']} - {tail_data['aircraft_type']} ({tail_data['team_name']})")

if __name__ == '__main__':
    print("Enhanced FLAPS System Setup")
    create_admin_and_setup()