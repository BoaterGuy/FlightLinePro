import os
import secrets
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)

class EmailService:
    """Email service for FLAPS system using SMTP"""
    
    def __init__(self):
        # Email configuration - can be configured via environment variables
        self.smtp_server = os.environ.get('SMTP_SERVER', 'smtp.gmail.com')
        self.smtp_port = int(os.environ.get('SMTP_PORT', '587'))
        self.smtp_username = os.environ.get('SMTP_USERNAME')
        self.smtp_password = os.environ.get('SMTP_PASSWORD')
        self.from_email = os.environ.get('FROM_EMAIL', self.smtp_username)
        
    def generate_temp_password(self, length=12):
        """Generate a secure temporary password"""
        alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%"
        return ''.join(secrets.choice(alphabet) for _ in range(length))
    
    def generate_invitation_token(self):
        """Generate a secure invitation token"""
        return secrets.token_urlsafe(32)
    
    def send_invitation_email(self, to_email, first_name, last_name, commander_name, temp_password, login_url):
        """Send invitation email to new crew member"""
        try:
            subject = "Welcome to FLAPS - Your Flight Crew Account"
            
            html_body = f"""
            <html>
            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #1e3a8a, #3b82f6); padding: 30px; text-align: center; color: white;">
                    <h1 style="margin: 0; font-size: 28px;">Welcome to FLAPS</h1>
                    <p style="margin: 10px 0 0 0; font-size: 16px;">Flight Line Assignment & Pairing System</p>
                </div>
                
                <div style="padding: 30px; background: #f8fafc;">
                    <h2 style="color: #1e40af; margin-top: 0;">Hello {first_name} {last_name},</h2>
                    
                    <p style="font-size: 16px; line-height: 1.6; color: #374151;">
                        You have been added to the FLAPS crew scheduling system by <strong>{commander_name}</strong>. 
                        Your account has been created and you can now access the system to view schedules, 
                        update your information, and manage your assignments.
                    </p>
                    
                    <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6; margin: 20px 0;">
                        <h3 style="margin-top: 0; color: #1e40af;">Your Login Credentials</h3>
                        <p style="margin-bottom: 10px;"><strong>Email:</strong> {to_email}</p>
                        <p style="margin-bottom: 20px;"><strong>Temporary Password:</strong> <code style="background: #f3f4f6; padding: 4px 8px; border-radius: 4px; font-family: monospace;">{temp_password}</code></p>
                        
                        <div style="text-align: center; margin: 20px 0;">
                            <a href="{login_url}" style="background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
                                Access FLAPS System
                            </a>
                        </div>
                    </div>
                    
                    <div style="background: #fef3c7; padding: 15px; border-radius: 6px; border-left: 4px solid #f59e0b; margin: 20px 0;">
                        <p style="margin: 0; color: #92400e;"><strong>Important:</strong> Please change your password after your first login for security.</p>
                    </div>
                    
                    <h3 style="color: #1e40af;">What's Next?</h3>
                    <ul style="color: #374151; line-height: 1.6;">
                        <li>Log in with your temporary credentials</li>
                        <li>Update your password and personal information</li>
                        <li>Complete your training certification dates</li>
                        <li>Review your schedule assignments</li>
                    </ul>
                    
                    <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
                        If you have any questions or need assistance, please contact your commander or system administrator.
                    </p>
                </div>
                
                <div style="background: #374151; padding: 20px; text-align: center; color: #9ca3af; font-size: 12px;">
                    <p style="margin: 0;">FLAPS - Flight Line Assignment & Pairing System</p>
                    <p style="margin: 5px 0 0 0;">This is an automated message. Please do not reply to this email.</p>
                </div>
            </body>
            </html>
            """
            
            text_body = f"""
Welcome to FLAPS - Flight Line Assignment & Pairing System

Hello {first_name} {last_name},

You have been added to the FLAPS crew scheduling system by {commander_name}.

Your Login Credentials:
Email: {to_email}
Temporary Password: {temp_password}

Login URL: {login_url}

IMPORTANT: Please change your password after your first login for security.

What's Next:
- Log in with your temporary credentials
- Update your password and personal information  
- Complete your training certification dates
- Review your schedule assignments

If you have any questions, please contact your commander or system administrator.

FLAPS - Flight Line Assignment & Pairing System
            """
            
            return self._send_email(to_email, subject, text_body, html_body)
            
        except Exception as e:
            logger.error(f"Error sending invitation email to {to_email}: {e}")
            return False
    
    def send_transfer_notification(self, to_commander_email, to_commander_name, crew_member_name, 
                                 from_commander_name, transfer_url):
        """Send notification to commander about incoming crew transfer"""
        try:
            subject = f"FLAPS - Crew Transfer Request: {crew_member_name}"
            
            html_body = f"""
            <html>
            <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <div style="background: linear-gradient(135deg, #1e3a8a, #3b82f6); padding: 30px; text-align: center; color: white;">
                    <h1 style="margin: 0; font-size: 24px;">Crew Transfer Request</h1>
                    <p style="margin: 10px 0 0 0;">FLAPS System Notification</p>
                </div>
                
                <div style="padding: 30px; background: #f8fafc;">
                    <h2 style="color: #1e40af; margin-top: 0;">Hello {to_commander_name},</h2>
                    
                    <p style="font-size: 16px; line-height: 1.6; color: #374151;">
                        You have received a crew transfer request in the FLAPS system.
                    </p>
                    
                    <div style="background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #f59e0b; margin: 20px 0;">
                        <h3 style="margin-top: 0; color: #1e40af;">Transfer Details</h3>
                        <p><strong>Crew Member:</strong> {crew_member_name}</p>
                        <p><strong>From Commander:</strong> {from_commander_name}</p>
                        <p><strong>Status:</strong> Pending your approval</p>
                    </div>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="{transfer_url}" style="background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block; margin-right: 10px;">
                            Review Transfer Request
                        </a>
                    </div>
                    
                    <p style="color: #6b7280; font-size: 14px;">
                        Please log in to FLAPS to review the transfer details and make your decision.
                    </p>
                </div>
            </body>
            </html>
            """
            
            return self._send_email(to_commander_email, subject, "", html_body)
            
        except Exception as e:
            logger.error(f"Error sending transfer notification to {to_commander_email}: {e}")
            return False
    
    def _send_email(self, to_email, subject, text_body, html_body=None):
        """Send email via SMTP"""
        if not self.smtp_username or not self.smtp_password:
            logger.warning("SMTP credentials not configured. Email would be sent to: " + to_email)
            logger.info(f"Subject: {subject}")
            logger.info(f"Body: {text_body[:200]}...")
            return True  # Return True for development
        
        try:
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = self.from_email
            msg['To'] = to_email
            
            # Add text version
            text_part = MIMEText(text_body, 'plain')
            msg.attach(text_part)
            
            # Add HTML version if provided
            if html_body:
                html_part = MIMEText(html_body, 'html')
                msg.attach(html_part)
            
            # Send email
            with smtplib.SMTP(self.smtp_server, self.smtp_port) as server:
                server.starttls()
                server.login(self.smtp_username, self.smtp_password)
                server.send_message(msg)
            
            logger.info(f"Email sent successfully to {to_email}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to send email to {to_email}: {e}")
            return False

# Global email service instance
email_service = EmailService()