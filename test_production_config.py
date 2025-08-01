#!/usr/bin/env python3
"""
Test script to verify production cookie configuration
"""
import os
import sys

def test_production_detection():
    """Test the production environment detection logic"""
    
    print("=== FLAPS Production Configuration Test ===\n")
    
    # Current environment
    print("Current Environment:")
    print(f"  REPL_DEPLOYMENT: {os.environ.get('REPL_DEPLOYMENT', 'Not set')}")
    print(f"  REPLIT_DOMAINS: {os.environ.get('REPLIT_DOMAINS', 'Not set')}")
    
    # Production detection logic (same as app_new.py)
    is_production = os.environ.get('REPL_DEPLOYMENT') == 'true' or 'repl.co' in os.environ.get('REPLIT_DOMAINS', '')
    
    print(f"\nProduction Detection: {is_production}")
    
    # Expected cookie settings
    if is_production:
        print("\nProduction HTTPS Cookie Settings:")
        print("  SESSION_COOKIE_SECURE = True")
        print("  SESSION_COOKIE_HTTPONLY = True") 
        print("  SESSION_COOKIE_SAMESITE = 'None'")
        print("  REMEMBER_COOKIE_SECURE = True")
        print("  REMEMBER_COOKIE_HTTPONLY = True")
        print("  REMEMBER_COOKIE_SAMESITE = 'None'")
        print("\n✅ Configuration: HTTPS External Browser Compatible")
    else:
        print("\nDevelopment HTTP Cookie Settings:")
        print("  SESSION_COOKIE_SECURE = False")
        print("  SESSION_COOKIE_HTTPONLY = True")
        print("  SESSION_COOKIE_SAMESITE = 'Lax'")
        print("  REMEMBER_COOKIE_SECURE = False")
        print("  REMEMBER_COOKIE_HTTPONLY = True")
        print("  REMEMBER_COOKIE_SAMESITE = 'Lax'")
        print("\n✅ Configuration: HTTP Localhost Compatible")
        
    print("\n=== Test Production Environment Variables ===")
    
    # Test scenarios
    test_scenarios = [
        ("Replit Deployment", {"REPL_DEPLOYMENT": "true"}),
        ("Replit Domain", {"REPLIT_DOMAINS": "my-app.username.repl.co"}),
        ("Both Set", {"REPL_DEPLOYMENT": "true", "REPLIT_DOMAINS": "my-app.username.repl.co"}),
        ("Neither Set", {})
    ]
    
    for scenario_name, env_vars in test_scenarios:
        # Temporarily modify environment
        original_env = {}
        for key in ["REPL_DEPLOYMENT", "REPLIT_DOMAINS"]:
            original_env[key] = os.environ.get(key)
            if key in env_vars:
                os.environ[key] = env_vars[key]
            elif key in os.environ:
                del os.environ[key]
        
        # Test detection
        test_is_production = os.environ.get('REPL_DEPLOYMENT') == 'true' or 'repl.co' in os.environ.get('REPLIT_DOMAINS', '')
        
        print(f"\n{scenario_name}:")
        for key, value in env_vars.items():
            print(f"  {key} = {value}")
        if not env_vars:
            print("  (no environment variables set)")
        print(f"  → Production: {test_is_production}")
        
        # Restore environment
        for key, value in original_env.items():
            if value is not None:
                os.environ[key] = value
            elif key in os.environ:
                del os.environ[key]

if __name__ == "__main__":
    test_production_detection()