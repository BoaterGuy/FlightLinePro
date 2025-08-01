# FLAPS - Flight Line Assignment & Pairing System

## Overview

FLAPS is a web-based flight crew scheduling system built with Flask and vanilla JavaScript. Its main purpose is to provide a dashboard and calendar view for managing pilot and crew schedules, displaying work assignments, shifts, and time-off periods. It enables aviation operations to efficiently track crew availability and assignments, aiming to be the primary tool for flight line assignment and pairing.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Technology**: Vanilla JavaScript, HTML5, CSS3, Bootstrap 5
- **Structure**: Multi-page application with static HTML files
- **Styling**: CSS custom properties with an aviation-themed color palette and glassmorphism effects; Font Awesome for iconography.
- **Key UI/UX decisions**: Focus on clear, professional, and responsive design, with features like calendar views, interactive timeline gantt charts, and professional dashboard panels.

### Backend Architecture
- **Framework**: Flask (Python web framework) with Flask-Login for authentication.
- **Architecture Pattern**: Single-file Flask application with session-based authentication and role-based access control.
- **API Design**: RESTful endpoints with session-based access control.
- **Authentication**: Pure Flask session management with simplified password checking, supporting a five-role system (Commander, Crew Scheduler, Scheduler, Pilot, Cabin Server).
- **Security**: Session-based authentication, protected routes, external browser compatible cookie settings.
- **Logging**: Python's built-in logging module.

### Data Storage
- **Primary Storage**: PostgreSQL database for persistent storage.
- **Legacy Storage**: JSON files were previously used for pilot schedule data (e.g., `/data/pilots.json`) but have been migrated to PostgreSQL.
- **Data Structure**: Comprehensive models for users, pilots, schedules, duty types, and system configuration. Pilot schedules are stored as an array of objects with ID, name, role, and 30-day schedule arrays. Schedule encoding uses single-character codes (e.g., P=Pilot duty, S=Standby, H=Holiday/Off).

### Key Components
- **Dashboard (`/`)**: Main landing page with crew statistics and overview.
- **Calendar View (`/calendar`, `/simple-calendar`)**: Monthly calendar layouts for schedule visualization, including custom simple calendar implementations.
- **API Layer (`/api/schedule`, `/api/pilots`, `/api/gantt-schedule`, `/api/timeline`)**: RESTful endpoints for retrieving and managing pilot and schedule data.
- **Interactive Schedule/Timeline Gantt (`/timeline-gantt.html`, `/`)**: The primary interface, allowing drag/resize, copy/paste, role changes, and real-time database updates of schedule blocks. Features advanced visual enhancements like weekend highlighting, color-coded assignments, and crew metrics analytics.
- **Crew Management (`/commander-crew`, `/settings`)**: Interfaces for adding, editing, suspending, and removing crew members, managing teams, and tracking training expiration. Includes comprehensive contact and address management.
- **Authentication System**: Manages user logins, roles, and permissions, ensuring secure access based on user type.
- **Training Expiration Tracking**: Sophisticated system for tracking 135 training expirations with grace periods and status indicators, based on "BASE MONTH".

## External Dependencies

### Frontend Dependencies
- **Bootstrap 5.3.0**: UI framework for responsive design.
- **Font Awesome 6.0.0**: Icon library.
- **vis-timeline**: A license-free JavaScript library used for interactive timeline/Gantt chart visualization. (Previously, Syncfusion Gantt Chart and FullCalendar were explored/used but replaced due to licensing or functionality limitations).

### Backend Dependencies
- **Flask**: Python web framework with built-in session management.
- **Flask-SQLAlchemy**: Database ORM for PostgreSQL integration.
- **PostgreSQL**: Relational database system.
- **Python Standard Library**: For JSON processing, file operations, and logging.
- **Werkzeug**: WSGI utilities and middleware for proper proxy handling.