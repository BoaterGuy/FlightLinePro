#!/usr/bin/env python3
"""
Test authentication system to debug permission issues
"""
from app_new import app, login_manager
from flask_login import current_user
from models import User
import logging

# Enable debug logging
logging.basicConfig(level=logging.DEBUG)

with app.app_context():
    print("=== FLAPS Authentication Debug ===")
    
    # Test user loading
    user = User.query.filter_by(username='commander').first()
    if user:
        print(f"✓ User found: {user.username}")
        print(f"  Role: {user.role}")
        print(f"  ID: {user.id}")
        print(f"  Active: {user.is_active}")
        print(f"  Password hash exists: {bool(user.password_hash)}")
        
        # Test permissions
        print("\n=== Permission Tests ===")
        permissions_to_test = ['view_schedule', 'manage_crew', 'view_all', 'admin']
        for perm in permissions_to_test:
            result = user.has_permission(perm)
            print(f"  {perm}: {result}")
        
        # Test password
        print(f"\n=== Password Test ===")
        password_test = user.check_password('commander123')
        print(f"  Password 'commander123' correct: {password_test}")
        
    else:
        print("✗ Commander user not found!")
    
    print(f"\n=== Login Manager Config ===")
    print(f"  Login view: {login_manager.login_view}")
    print(f"  Login message: {login_manager.login_message}")
    
    print(f"\n=== App Config ===")
    print(f"  Secret key set: {bool(app.secret_key)}")
    print(f"  Debug mode: {app.debug}")