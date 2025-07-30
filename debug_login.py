#!/usr/bin/env python3

"""
Debug script to test Chrome login issues
"""

import requests
import json

def test_chrome_login():
    """Test login with Chrome user agent"""
    
    # Chrome user agent
    headers = {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1'
    }
    
    session = requests.Session()
    session.headers.update(headers)
    
    # First, get the login page
    print("1. Getting login page...")
    login_page = session.get('http://localhost:5000/auth/login')
    print(f"   Status: {login_page.status_code}")
    print(f"   Cookies: {session.cookies}")
    
    # Submit login form
    print("\n2. Submitting login form...")
    login_data = {
        'username': 'commander',
        'password': 'password123'
    }
    
    login_response = session.post(
        'http://localhost:5000/auth/login',
        data=login_data,
        allow_redirects=False
    )
    
    print(f"   Status: {login_response.status_code}")
    print(f"   Headers: {dict(login_response.headers)}")
    print(f"   Cookies after login: {session.cookies}")
    
    if login_response.status_code == 302:
        redirect_url = login_response.headers.get('Location')
        print(f"   Redirect to: {redirect_url}")
        
        # Follow redirect
        print("\n3. Following redirect...")
        redirect_response = session.get(f"http://localhost:5000{redirect_url}")
        print(f"   Final status: {redirect_response.status_code}")
        print(f"   Final URL content length: {len(redirect_response.text)}")
        
        if redirect_response.status_code == 200:
            print("   ✓ Login successful!")
        else:
            print("   ✗ Redirect failed")
            print(f"   Response: {redirect_response.text[:200]}...")
    else:
        print("   ✗ Login failed")
        print(f"   Response: {login_response.text[:200]}...")

if __name__ == '__main__':
    test_chrome_login()