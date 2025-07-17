# FLAPS - Flight Line Assignment & Pairing System

## Overview

FLAPS is a web-based flight crew scheduling system built with Flask and vanilla JavaScript. It provides a dashboard and calendar view for managing pilot and crew schedules, displaying work assignments, shifts, and time-off periods. The system is designed for aviation operations to track crew availability and assignments.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Technology**: Vanilla JavaScript, HTML5, CSS3
- **Framework**: Bootstrap 5 for responsive UI components
- **Structure**: Multi-page application with static HTML files
- **Styling**: CSS custom properties with aviation-themed color palette
- **Icons**: Font Awesome for consistent iconography

### Backend Architecture
- **Framework**: Flask (Python web framework)
- **Architecture Pattern**: Simple MVC with route handlers
- **API Design**: RESTful endpoints for data retrieval
- **Session Management**: Flask sessions with configurable secret key
- **Logging**: Python's built-in logging module with DEBUG level

### Data Storage
- **Primary Storage**: JSON files for pilot schedule data
- **Location**: `/data/pilots.json` contains crew information and schedules
- **Structure**: Array of pilot objects with ID, name, role, and 30-day schedule arrays
- **Schedule Encoding**: Single character codes (P=Pilot duty, S=Standby, H=Holiday/Off, ""=Not scheduled)

## Key Components

### 1. Dashboard (`/`)
- Main landing page displaying crew statistics and overview
- Real-time data loading from API endpoints
- Responsive table view of crew assignments
- Error handling for data loading failures

### 2. Calendar View (`/calendar`)
- Monthly calendar layout for schedule visualization
- Navigation controls for month traversal
- Crew schedule overlay on calendar grid
- Interactive date selection and viewing

### 3. API Layer (`/api/schedule`)
- Single endpoint for retrieving pilot schedule data
- JSON response format with error handling
- File-based data reading with exception management
- HTTP status codes for different error scenarios

### 4. Static File Serving
- Dedicated routes for static asset delivery
- Separate handling for calendar-specific assets
- Direct file serving from filesystem

## Data Flow

1. **Client Request**: User accesses dashboard or calendar page
2. **Static Serving**: Flask serves HTML files from static directory
3. **JavaScript Initialization**: Client-side code loads and initializes
4. **API Call**: Frontend makes AJAX request to `/api/schedule`
5. **Data Processing**: Flask reads JSON file and returns pilot data
6. **UI Update**: JavaScript processes response and updates interface
7. **Error Handling**: Any failures display user-friendly error messages

## External Dependencies

### Frontend Dependencies (CDN)
- **Bootstrap 5.3.0**: UI framework for responsive design
- **Font Awesome 6.0.0**: Icon library for consistent iconography

### Backend Dependencies
- **Flask**: Web framework for Python
- **Python Standard Library**: JSON processing, file operations, logging

### Browser Requirements
- Modern browsers with ES6+ support
- JavaScript enabled for dynamic functionality
- CSS3 support for custom styling

## Deployment Strategy

### Development Environment
- **Host**: `0.0.0.0` (all interfaces)
- **Port**: `5000`
- **Debug Mode**: Enabled for development
- **Hot Reload**: Flask development server auto-restart

### Configuration
- **Secret Key**: Environment variable `SESSION_SECRET` or fallback default
- **Static Files**: Served directly by Flask development server
- **Logging**: Console output with DEBUG level for development

### File Structure
```
/
├── app.py (main Flask application)
├── main.py (entry point)
├── data/
│   └── pilots.json (schedule data)
└── static/
    ├── index.html (dashboard)
    ├── script.js (dashboard logic)
    ├── style.css (global styles)
    └── calendar/
        ├── index.html (calendar view)
        ├── calendar.js (calendar logic)
        └── calendar.css (calendar styles)
```

### Security Considerations
- Session secret key configuration
- Static file serving restrictions
- Input validation on API endpoints
- Error message sanitization

## Recent Changes: Latest modifications with dates

### July 17, 2025 - Schedule Table with SVG Winglet Bars Complete
- **Replaced Complex Gantt Chart**: Simplified to clean HTML table structure for Aug 1-15, 2025
- **Added Professional CSS Styling**: Aviation-themed with JetBrains Mono font, alternating row colors, sticky headers
- **Implemented SVG Winglet Bars**: Replaced letter placeholders with horizontal bars that span multiple days
- **Winglet Design**: Custom SVG paths with curved airplane wing-like ends using quadratic curves
- **Color Coding**: Blue for PIC (P), Teal for SIC (S), Orange for Flight Attendant (H)
- **Colspan Implementation**: Bars automatically span multiple consecutive days of same status
- **Gradient Effects**: Each bar uses vertical gradients with opacity for professional appearance
- **Text Labels**: Status letters (P/S/H) displayed in center of each bar

### Current Table Features
- Clean HTML table with pilot names vertical, dates Aug 1-15 horizontal
- Footer rows showing daily pilot and server counts
- Responsive design with mobile optimizations
- Professional aviation styling with borders and hover effects

### Data Structure Confirmed
- JSON format with pilot objects containing id, name, role, and schedule array
- Schedule array represents daily codes starting from today (index 0)
- Status codes: P=PIC, S=SIC, H=Cabin Server, X=Off duty, ""=Available

The system is designed for internal aviation operations use, with a focus on simplicity and reliability rather than complex user management or external integrations.