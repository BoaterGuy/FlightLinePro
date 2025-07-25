#!/usr/bin/env python3
"""
Reset passwords for all users to ensure login works
"""
from app_new import app, db
from models import User

def reset_all_passwords():
    """Reset passwords for all users"""
    with app.app_context():
        # Define user credentials
        user_credentials = [
            ('admin', 'admin123'),
            ('commander', 'commander123'),
            ('pilot1', 'pilot123'),
            ('cabin1', 'cabin123'),
            ('scheduler', 'scheduler123'),
            ('crew_scheduler', 'crew123')
        ]
        
        print("Resetting passwords for all users...")
        
        for username, password in user_credentials:
            user = User.query.filter_by(username=username).first()
            if user:
                user.set_password(password)
                user.is_active = True  # Ensure user is active
                print(f"✓ Reset password for {username}")
            else:
                print(f"⚠ User {username} not found")
        
        # Commit changes
        db.session.commit()
        
        print("\n" + "="*50)
        print("LOGIN CREDENTIALS")
        print("="*50)
        for username, password in user_credentials:
            user = User.query.filter_by(username=username).first()
            if user:
                print(f"{username:<15} | {password:<15} | {user.role}")
        
        print("\nTry logging in with any of these credentials!")

if __name__ == '__main__':
    reset_all_passwords()