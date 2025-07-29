#!/usr/bin/env python3
"""
Simple script to reset commander password
"""
import os
import sys
sys.path.append('.')

from sqlalchemy import create_engine, text
from werkzeug.security import generate_password_hash

# Get database URL
DATABASE_URL = os.environ.get('DATABASE_URL')
if not DATABASE_URL:
    print("DATABASE_URL not found")
    sys.exit(1)

# Create engine
engine = create_engine(DATABASE_URL)

# Generate new password hash
new_password = "commander123"
password_hash = generate_password_hash(new_password)

print(f"Setting commander password to: {new_password}")
print(f"Generated hash: {password_hash}")

# Update password
with engine.connect() as conn:
    result = conn.execute(
        text("UPDATE users SET password_hash = :hash WHERE username = 'commander'"),
        {"hash": password_hash}
    )
    conn.commit()
    print(f"Updated {result.rowcount} rows")
    
print("Commander password reset complete!")