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
- **Framework**: Flask (Python web framework) with Flask-Login for authentication
- **Architecture Pattern**: MVC with role-based access control and authenticated route handlers
- **API Design**: RESTful endpoints with permission-based access control
- **Authentication**: Flask-Login session management with secure password hashing
- **User Management**: Five-role system (Commander, Crew Scheduler, Scheduler, Pilot, Cabin Server)
- **Security**: Role-based permissions, protected routes, secure session handling
- **Session Management**: Flask sessions with role-based permission tracking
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

### July 29, 2025 - COMPLETED: Admin Dashboard Tail Number & Commander Management
- **Fixed Admin Dashboard Functionality**: Resolved admin dashboard editing capabilities for tail number and commander assignments
- **Database Integration**: Confirmed TailNumber model exists with proper relationships to User model for commander assignments  
- **Admin API Endpoints**: Verified working REST endpoints for adding/editing tail numbers and assigning commanders
- **Sample Data Addition**: Added tail numbers N92FX (Citation XLS+) and N93GH (Gulfstream G280) for testing
- **Modal Interface**: Professional add/edit modals with Bootstrap 5 styling for tail number management
- **Real-Time Updates**: Admin interface refreshes data automatically after changes with proper error handling
- **Multi-Tenant Ready**: Admin can assign commanders to specific tail numbers enabling team-based access control

### July 29, 2025 - COMPLETED: Simple Calendar Implementation & FullCalendar CDN Issues Resolution
- **Simple Calendar Solution**: Created dependency-free calendar view (/simple-calendar) that works without external CDN libraries
- **Professional Calendar Grid**: Built custom monthly calendar with glassmorphism styling matching FLAPS design
- **Robust Data Integration**: Uses existing /api/fullcalendar-data endpoint with proper authentication and role-based access
- **Color-Coded Assignments**: Displays all duty types (P, S, H, V, T, R, I, X) with aviation-appropriate color coding
- **Navigation Enhancement**: Added Calendar View option to hamburger menu alongside Timeline and FullCalendar (Beta)
- **CDN Reliability Fix**: Addressed external library loading issues by providing dependency-free alternative
- **Month Navigation**: Includes previous/next month controls, today button, and refresh functionality
- **Professional Styling**: Maintains consistent FLAPS branding with glassmorphism effects and aviation color scheme

### July 30, 2025 - COMPLETED: Session Persistence & Browser Redirect Loop Resolution
- **Root Cause Identified**: Cookie security mismatch between development (HTTP) and production (HTTPS) environments causing browser authentication issues
- **Production Detection Implemented**: Auto-detects Replit deployment via REPLIT_DEPLOYMENT or REPL_SLUG environment variables
- **Cookie Security Fixed**: SESSION_COOKIE_SECURE and REMEMBER_COOKIE_SECURE set to True for HTTPS production deployment
- **Session Configuration Enhanced**: 30-day permanent sessions, custom cookie names (flaps_session, flaps_remember)
- **Comprehensive Debugging Added**: Enhanced logging throughout authentication flow showing session creation/validation
- **Authentication Confirmed Working**: Server logs prove session storage, user_loader, and route protection working perfectly
- **API Endpoint Verified**: /api/auth/status endpoint functional for JavaScript authentication checks
- **Test Route Created**: /test-auth confirms authentication system functioning correctly via curl/API testing
- **Browser Compatibility Issue**: Server-side authentication working perfectly, browser redirect loops caused by cookie security configuration

### July 30, 2025 - COMPLETED: Commander Team Management & Role-Based Access Control
- **Fixed Authentication Issues**: Resolved commander account password problems - both admin and commander accounts now working properly
- **Commander-ID Based Team Access**: Transitioned from assigned_tail to commander_id field for proper team relationship management
- **Role-Based Data Filtering**: All API endpoints (pilots, fullcalendar-data) now filter data based on user role and team assignments
- **Commander Crew Management Interface**: Created dedicated /commander-crew page with professional crew search, add, and create functionality
- **Complete Team Management APIs**: Added endpoints for searching available crew, adding to team, removing from team, and creating new crew members
- **Professional Commander Interface**: Glassmorphism-styled crew management with real-time team updates and search capabilities
- **Multi-Tenant Security**: Commanders only see their assigned crew members, ensuring proper data isolation between teams
- **Database Team Structure**: Users assigned to commanders via commander_id field, enabling proper hierarchical team management

### July 29, 2025 - COMPLETED: Admin Dashboard Tail Number & Commander Management  
- **Database Schema Enhancement**: Added team management fields (commander_id, invitation_system, crew_transfers) to User model
- **Email Service Integration**: Created comprehensive email service with HTML templates for invitations and notifications
- **Admin Dashboard**: Built professional admin interface with tail number management, commander assignments, and transfer oversight
- **Team Workflow Implementation**: System Admin assigns Commanders to tail numbers, Commanders build teams with crew member assignments
- **Transfer System**: Complete crew transfer workflow with approval process and data portability
- **Multi-Tenant Security**: Enhanced role-based access with team isolation and permission management
- **Professional UI Components**: Glassmorphism admin interface with responsive design and comprehensive team management tools

### July 29, 2025 - COMPLETED: Timeline-Gantt Main Interface Integration & Navigation Fix
- **Timeline-Gantt Promoted to Main Interface**: Made timeline-gantt.html the primary timeline interface replacing homepage redirect
- **Authentication Integration**: Added complete authentication system with role-based menu visibility to timeline-gantt.html
- **Professional Hamburger Navigation**: Implemented glassmorphism hamburger menu with crew management access for authorized roles
- **Z-Index Navigation Fix**: Resolved hamburger menu visibility issues with proper layering (z-index: 999999) above all content
- **JavaScript Error Resolution**: Fixed syntax errors in timeline_gantt.js preventing timeline initialization and data loading
- **API Integration Verified**: Confirmed working /api/pilots and /api/gantt-schedule endpoints with database connectivity
- **Unified Navigation System**: Settings page and all navigation elements now route through main homepage for consistent UX
- **Professional Interface Polish**: Enhanced CSS styling with proper positioning and responsive behavior for all screen sizes

### July 29, 2025 - COMPLETED: Full Right-Click Context Menu & Database Integration
- **Complete Right-Click System**: Right-click on assignments for Copy/Delete/Change Role, right-click empty space for Add/Paste
- **Fixed Copy/Paste Functionality**: Resolved JavaScript errors with date handling and undefined applyItemColors function
- **Professional Context Menus**: Glassmorphism styling with proper hover effects and visual feedback
- **Smart Paste Prevention**: Paste option disabled when no item copied, with visual graying
- **Visual Notifications**: Green toast notifications confirm all copy/paste/add/delete operations
- **Complete Database Connection**: Timeline pulls directly from PostgreSQL users and schedule_blocks tables showing 10 active crew members
- **Enhanced Month Grouping**: Added highly visible alternating month backgrounds (deep blue, green, purple, orange, pink, teal)
- **Production Database**: Moved from sample JSON data to live PostgreSQL integration with real schedule blocks and crew information

### July 29, 2025 - COMPLETED: Perfect Weekend Highlighting & DOW System
- **Complete Weekend Detection**: Both Saturday and Sunday columns now display proper red formatting and column shadows
- **Unified DOW Function**: Single addDOWLabels function handles both day-of-week labels and weekend highlighting seamlessly
- **Perfect Date Calculation**: Uses timeline.getWindow() with -1 day offset correction for 100% accurate date determination
- **Robust Weekend Logic**: Detects both Saturday (day===6) and Sunday (day===0) with consistent red styling throughout
- **Professional Column Shadows**: Subtle red background overlays on weekend columns using rgba(255, 0, 0, 0.08)
- **Clean Error Resolution**: Eliminated all console errors by removing duplicate functions and obsolete weekend highlighting calls
- **Consolidated Architecture**: Streamlined timeline setup with single enhancement function preventing conflicts
- **Production Ready**: Locked-in working format with proper cleanup, validation, and weekend detection systems

### July 29, 2025 - Complete Timeline Visual Enhancement & Professional Dashboard
- **Professional Crew Statistics Dashboard**: Added comprehensive overview with active pilots, on-duty status, weekly hours, vacation tracking
- **Schedule Status Monitoring**: Real-time coverage analysis, conflict detection, and upcoming assignments display
- **Perfect Row Alignment**: Fixed Sarah Wilson row height inconsistency - all timeline rows now exactly 60px high
- **Center-Justified Content**: All schedule blocks perfectly centered within their rows with proper alignment
- **Professional Color Coding**: Enhanced assignment type colors with proper contrast and professional appearance
  - P (PIC): Dark blue (#1e40af), S (SIC): Light blue (#3b82f6), H (Cabin Server): Orange (#ea580c)
  - V (Vacation): Yellow (#eab308), T (Training): Purple (#7c3aed), R (Recurrent): Brown (#7c2d12)
  - I (Incentive): Green (#059669), X (Requested Off): Red (#dc2626)
- **Enhanced DOW Formatting**: Fixed vis-timeline console errors while implementing proper day-of-week display
- **Flexible Timeline Behavior**: Maintained original responsive functionality while ensuring visual consistency
- **Error-Free Console**: Eliminated all JavaScript errors for clean professional operation

### July 25, 2025 - Authentication Issue Resolution & Login System Debugging
- **Root Cause Identified**: Complex navigation structure was causing browser redirect failures after successful authentication  
- **Authentication Verification**: Confirmed login system works perfectly via server-side testing - users were successfully authenticated
- **Browser Compatibility**: Fixed redirect handling issues specific to Chrome browser form submission
- **Clean Login Template**: Created simplified login form eliminating all browser validation warnings
- **JavaScript Refinement**: Removed problematic redirect loops and simplified form submission handling

### July 25, 2025 - UI Cleanup & Filter System Enhancement
- **Dropdown Filter Implementation**: Converted filter badges to clean Bootstrap dropdown menu with assignment type icons
- **Simple Color-Coded Legend**: Added legend panel below timeline showing all assignment codes with their colors and descriptions
- **Schedule Visibility Control**: Added "View in schedule" checkbox to crew member form for better control over timeline display
- **Database Enhancement**: Added view_in_schedule column to users table for schedule visibility preference tracking
- **Error Resolution**: Fixed JavaScript console errors preventing timeline loading and updated vis-timeline to latest version
- **Deprecation Warning Fix**: Updated vis-timeline CDN links to latest stable version to resolve "This build has been deprecated" warnings
- **Active Filter Display**: Enhanced dropdown filters with active filter indicator and streamlined clear functionality
- **Professional Interface**: Cleaner, more organized layout with better control over displayed data

### July 24, 2025 - FLAPS Main Interface Redesign & Multi-Tenant Architecture
- **Main Interface Consolidation**: Professional Gantt scheduling chart is now the homepage for all users - FLAPS scheduling is the heartbeat of the application
- **Unified Access Point**: All users (Admin, Commander, Pilot, Cabin Server) access the same core FLAPS scheduling interface with role-based permissions
- **Enhanced Page Branding**: Timeline interface renamed to emphasize "FLAPS - Flight Line Assignment & Pairing System" as the primary application identity
- **Streamlined Authentication Flow**: All roles redirect to main FLAPS interface after login, with appropriate permission levels applied
- **Multi-Tenant Security**: Team-based access control ensures users only see data for their assigned tail number while admins have system-wide access

### July 24, 2025 - Complete Multi-User Authentication System with Role-Based Access Control
- **Five-Role User System**: Implemented complete authentication with Commander, Crew Scheduler, Scheduler, Pilot, and Cabin Server roles
- **Comprehensive Permission Model**: Role-based access control with specific permissions (view_all, edit_all, schedule, manage_crew, admin)
- **Professional Login Interface**: Glassmorphism-styled login page with aviation branding and role descriptions
- **Flask-Login Integration**: Complete session management with secure password hashing and user authentication
- **Role-Based Navigation**: Users automatically redirected to appropriate interface based on their role level
- **Database Authentication**: User credentials stored securely in PostgreSQL with password hashing
- **Admin Setup Script**: Automated creation of default users for all five role types with test credentials
- **Protected Routes**: All major interfaces now require authentication and appropriate permissions
- **Session Management**: Secure user sessions with role-based permission checking throughout the system

### July 24, 2025 - Advanced Training Expiration Tracking & Professional Contact Management
- **Complete Training Status System**: Added sophisticated 135 training expiration tracking with grace periods and status indicators
- **Aviation-Specific Rules**: Implemented 135.299 (12 months), 135.297 (6 months), 135.293 (12 months) validity periods with 1-month early/late grace
- **Enhanced Status Indicators**: 39-day early warning system with color-coded badges - Current (green), 39-Day Warning (blue), Grace Early (green), Base Month (amber), Grace Late (red), Expired (dark)
- **Universal Status Badges**: Training status badges appear next to crew member names throughout the entire system - Settings page, Contacts directory, and Timeline Gantt chart
- **Clickable Pilot Names**: Pilot names in timeline crew metrics table are hyperlinked to automatically open their crew member data cards in settings page

### July 24, 2025 - BASE MONTH Integration for Advanced Training Tracking
- **BASE MONTH Field Addition**: Added dedicated BASE MONTH fields for each 135 training type (135.299, 135.297, 135.293)
- **Database Schema Enhancement**: Extended User model with base_month_135299, base_month_135293, base_month_135297 fields
- **Advanced Calculation Logic**: Training status calculations now revolve around BASE MONTH instead of completion date
- **Aviation Compliance**: BASE MONTH determines when training is current, in grace period, or expired per FAA regulations
- **Legacy Support**: Automatic fallback to completion date calculation when BASE MONTH not set
- **Professional UI**: Month input fields with clear labeling and explanatory text for BASE MONTH concept
- **Backend Integration**: Full API support for creating and updating BASE MONTH fields through settings interface
- **Precise Grace Periods**: All grace early/late calculations now reference BASE MONTH for accurate compliance tracking

### July 24, 2025 - Timeline Performance Optimization & Console Log Cleanup  
- **Performance Issue Resolution**: Fixed infinite loop in timeline customization causing repeated "Applying timeline customizations..." console logs
- **DOM Observer Cleanup**: Disabled excessive DOM monitoring and MutationObservers that were causing performance degradation
- **Event Listener Optimization**: Reduced timeline event listeners from 8+ events to only essential rangechange events
- **Debounce Improvements**: Increased debounce timeouts from 100ms to 1000ms to prevent rapid-fire DOM updates
- **Console Log Reduction**: Eliminated spam logging from continuous monitoring functions while maintaining core functionality
- **Timeline Stability**: Timeline customizations now only applied on initial load and view changes for better performance
- **Professional Status Text**: Clear status messages like "In Grace EARLY Month", "BASE MONTH", "In Grace LATE Month" with precise day counts
- **Grace Period Logic**: Training completed early/late counted as base month - maintains proper scheduling cycles
- **Visual Status Indicators**: Enhanced cards with left border colors, hover effects, and professional badge styling
- **Comprehensive Training Display**: Shows completion date, next due date, status text, and validity period for each certification
- **Professional Phone Number Formatting**: All phone numbers display in professional (XXX) XXX-XXXX format throughout the interface
- **Real-Time Input Formatting**: Phone input fields format automatically as users type with live (XXX) XXX-XXXX formatting
- **Complete Address Information**: Added comprehensive address fields (street address, city, state, ZIP code, country) with full database integration

### July 24, 2025 - Professional Phone Number Formatting & Address Management
- **Complete Phone Number Formatting**: All phone numbers display in professional (XXX) XXX-XXXX format throughout the interface
- **Real-Time Input Formatting**: Phone input fields format automatically as users type with live (XXX) XXX-XXXX formatting
- **Complete Address Information**: Added comprehensive address fields (street address, city, state, ZIP code, country) with full database integration
- **Enhanced Crew Directory**: Both crew management and contacts directory show properly formatted phone numbers
- **Improved User Experience**: Professional placeholders and formatting guidance for all contact information fields

### July 24, 2025 - Complete Crew Management System with Full Edit Functionality
- **Fully Functional Settings Page**: Professional settings interface with tabbed navigation and complete crew management capabilities
- **Complete CRUD Operations**: Add/Edit/Suspend/Remove crew members with all contact information, training dates, and status management
- **Verified Data Persistence**: All crew member edits save correctly to PostgreSQL database with comprehensive field handling
- **Enhanced Database Schema**: Added work/personal phones, emails, DOB, pilot position, base location, PTO balance, training certification dates
- **Three-Status System**: Active (scheduling available), Suspended (leave of absence), Removed (retain schedule data but unavailable)
- **Real-Time UI Updates**: Frontend automatically refreshes after saves showing updated crew member information
- **Complete API Integration**: Full REST endpoints (GET/POST/PUT) with detailed logging and error handling for crew management
- **Professional Interface**: Glassmorphism dark theme with responsive design matching FLAPS system aesthetics
- **Dual-Purpose Design**: Settings page functions as both crew management and contacts directory with search/filter capabilities
- **Timeline Integration**: Settings button added to timeline interface for seamless navigation between schedule and crew management

### July 24, 2025 - Enhanced Crew Metrics Field Mapping Fix
- **API Field Compatibility**: Fixed crew metrics counting by supporting both API format (startDate/endDate/code) and database format (start_date/end_date/duty_code)
- **Universal Field Handling**: Added fallback logic to handle different naming conventions between API responses and database structures
- **Center Column Alignment**: All crew metrics table columns now center-justified except left-aligned pilot names for professional appearance
- **Comprehensive Debugging**: Added detailed console logging showing assignment processing with pilot IDs, codes, and calculated durations
- **Data Structure Verification**: Sample assignment objects logged to verify exact field names from API responses match processing logic

### July 24, 2025 - Comprehensive Crew Metrics Analytics Dashboard
- **Complete Statistics System**: Added "Crew Metrics" panel with comprehensive pilot scheduling analytics
- **Five Key Metrics**: Days Available (P,S,H,T,R), Days Worked (P,S,H,T,R,V), Incentive Days (I), Requested Off (X), Schedule Changes (coming soon)
- **Individual Pilot Tracking**: Per-pilot breakdown with color-coded values (zero=gray, high=green, warning=orange)
- **Fleet Summary Dashboard**: Total fleet statistics with real-time calculations from database assignments
- **Professional UI Panel**: Fixed-position sliding panel with glassmorphism styling and tabular data presentation
- **Real-Time Calculations**: Metrics update automatically from live schedule data with assignment duration calculations
- **Smart Color Coding**: Visual indicators for performance levels - zero values grayed out, high performers highlighted
- **Cross-Row Drag Integration**: Crew metrics recalculate when assignments are moved between pilots
- **Toggle Button Access**: One-click access via "Crew Metrics" button in timeline controls section

### July 24, 2025 - Advanced DOW Stability System for Timeline Editing
- **Aggressive DOM Monitoring**: Implemented multi-layered observer system with MutationObserver, continuous monitoring, and editing-state detection
- **Real-Time Recovery**: Added immediate formatting restoration during active drag/resize operations with 5-10ms response times
- **Enhanced Event Handling**: Extended timeline event listeners to include itemMoving, itemResizing for instant DOM change detection
- **Continuous Background Monitoring**: 100ms interval checking for missing DOW indicators and active editing states
- **Smart Content Comparison**: DOW update logic now compares existing HTML content to prevent unnecessary DOM manipulation
- **Multiple Observer Layers**: Time axis observer, content observer, and continuous polling ensure comprehensive coverage
- **Editing State Detection**: System detects when items are being dragged/resized and immediately restores formatting
- **Resilient DOW Logic**: Enhanced DOW extraction from both plain text and existing HTML structures for maximum compatibility

### July 24, 2025 - DOW Integration Workaround for vis-timeline Limitations
- **vis-timeline DOM Limitation Identified**: Confirmed vis-timeline tightly controls header DOM structure preventing custom header row additions
- **Alternative DOW Solution**: Implemented DOW indicators directly within existing date labels using enhanced HTML structure
- **Weekend Column Indicators**: Added vertical "SAT"/"SUN" text overlays positioned over weekend columns for clear weekend identification
- **Enhanced Date Labels**: Date numbers now include small DOW badges (S, M, T, W, T, F, S) with weekend highlighting
- **Multiple DOW Approaches**: Combined in-label DOW indicators with vertical weekend column markers for comprehensive day-of-week identification
- **Timeline Integration**: All DOW elements update dynamically with timeline scrolling and range changes
- **Weekend Visual Enhancement**: DOW indicators use red highlighting for weekends, gray for weekdays with rounded badge styling

### July 24, 2025 - License-Free Timeline Gantt with Full Database Integration
- **License-Free Solution**: Migrated from Syncfusion to vis-timeline library eliminating all licensing issues
- **Complete Database Connection**: Full integration with PostgreSQL showing live data for 4 pilots and 19 assignments
- **Single-Row Pilot Structure**: Each pilot represented by one timeline row with all assignment codes on same horizontal line
- **Full Code Support**: P (PIC), S (SIC), H (Cabin Server), I (Incentive), T (Travel Training), R (Recurrent), X (Requested Off), V (Vacation)
- **Interactive Features**: Drag/resize blocks, right-click context menus, hover tooltips with full metadata
- **Real-Time Database Updates**: All changes save immediately to PostgreSQL with proper API integration
- **Advanced Filtering**: Toggle filters to highlight specific code types with visual badges
- **Export Functionality**: CSV export of current view with complete assignment details
- **Multi-View Timeline**: Month/Quarter/Year zoom levels with proper timeline scaling
- **Statistics Dashboard**: Real-time P/S/H day counting, schedule change tracking, pilot activity metrics
- **Professional UI**: Dark glassmorphism theme with Bootstrap integration and aviation color scheme
- **Full CRUD Operations**: Create, read, update, delete schedule blocks and pilots through API endpoints
- **Enhanced Pilot Management**: Complete pilot creation with employee ID, base location, PTO balance tracking
- **Zero Licensing Issues**: Open-source vis-timeline library with professional timeline functionality

### July 23, 2025 - Performance Optimization & Infinite Loop Fixes

### July 23, 2025 - Step 1 Multi-Line Crew Structure with Role Validation
- **Three-Line Crew Structure**: Implemented hierarchical crew member structure with P,S,I,H on line 1; T,R on line 2; X,V on line 3
- **Step 1 "Days Worked" Restriction**: First line limited to only P (PIC), S (SIC), and I (Incentive) roles with complete validation
- **Dynamic Context Menus**: Right-click menus show only valid role options based on which line is clicked
- **Role Validation System**: Prevents assignments from being moved to incorrect lines with comprehensive error handling
- **Enhanced Text Readability**: 18px pilot names with gradient backgrounds, text shadows, and improved contrast
- **Full Interactive Features**: Drag/drop, copy/paste, keyboard shortcuts (Ctrl+C, Ctrl+V, Delete key)
- **Cross-Line Prevention**: Disabled row drag-and-drop to prevent assignments from moving between incompatible lines
- **Professional UX**: Contextual paste options, confirmation dialogs, and real-time validation feedback

### July 23, 2025 - Syncfusion Gantt Chart Integration & Timeline Migration
- **Major Timeline Architecture Change**: Migrated from FullCalendar to Syncfusion Gantt Chart for enhanced project timeline functionality
- **Professional Gantt Implementation**: Full Syncfusion EJ2 Gantt Chart with hierarchical pilot/assignment structure
- **Enhanced Data Model**: Pilots as parent tasks with role assignments as subtasks with proper start/end dates and durations
- **Advanced Timeline Views**: Day, Week, Month, Quarter, and Year timeline modes with customizable unit sizing
- **Interactive Editing**: Taskbar editing, resizing, drag-and-drop with real-time pilot schedule updates
- **Context Menu Integration**: Right-click menus for role changes and task management
- **Dark Theme Integration**: Custom CSS overrides for glassmorphism dark theme matching FLAPS design
- **Fallback System**: FullCalendar timeline remains as backup if Syncfusion fails to load
- **Performance Tables Compatibility**: Maintained existing crew performance and PTO tracking systems
- **Multi-View Calendar**: Standard calendar view with Month/Quarter/Year options preserved alongside new Gantt timeline

### July 23, 2025 - Fit-to-Screen Timeline Views & Complete Navigation System
- **2 Month View Compression**: Exactly 2 months fit on screen with no horizontal scrolling required
- **Ultra-Low SlotMinWidth**: Set to 5px to allow maximum compression for fit-to-screen views
- **Disabled Horizontal Scrolling**: CSS overflow-x: hidden prevents any horizontal scroll on timeline views
- **Flexible Slot Sizing**: Timeline slots use flex-grow/flex-shrink for automatic width adjustment
- **Dynamic Day-Based Zoom**: Eliminated fixed zoom levels for continuous 1-365 day range with 7-day increments
- **Flash-Free Rendering**: Optimized zoom without view switching eliminates visual flashing during zoom operations
- **Preserved Three-Level Headers**: Month/Date/DOW headers remain consistent across all zoom levels without reset
- **Enhanced Button States**: Zoom buttons show disabled state and visual feedback when reaching min/max limits
- **Multi-Input Zoom Control**: Works with +/- buttons, Ctrl+scroll wheel, touch/pinch gestures, and keyboard shortcuts
- **Intelligent Toast Notifications**: Shows meaningful zoom level labels ("4 Weeks", "2 Months", "1 Day") with boundary warnings
- **Fit-to-Screen Priority**: Timeline scrolling disabled to prioritize compression and screen-fitting behavior

### July 23, 2025 - FullCalendar Premium Native Date Formatting Implementation
- **Native slotLabelFormat Implementation**: Proper two-row timeline headers using FullCalendar's built-in formatting
- **Correct Header Structure**: Top row shows day numbers (1, 2, 3), bottom row shows single-letter weekdays (M, T, W)
- **Removed Custom DOM Manipulation**: Eliminated updateSlotLabels function and MutationObserver that overrode native formatting
- **Pure FullCalendar Approach**: Using array format `[{ day: 'numeric' }, { weekday: 'narrow' }]` across all timeline views
- **Weekend Classification**: Proper slotLabelClassNames returning arrays for Saturday/Sunday highlighting
- **No Manual Text Editing**: All date formatting now handled by FullCalendar's native Intl.DateTimeFormat engine
- **Consistent Across Views**: Applied to resourceTimelineMonth, resourceTimelineWeek, resourceTimeline2Months, resourceTimelineQuarter, resourceTimelineYear

### July 23, 2025 - Aggressive Timeline Jitter Fixes & Performance Optimization
- **Nuclear Hover Disable**: Force disabled all hover pointer events to eliminate jittery behavior completely
- **3D Hardware Acceleration**: Applied translate3d(0,0,0) transforms for maximum GPU acceleration
- **Backface Visibility Hidden**: Optimized rendering by hiding element back faces during transforms
- **Subpixel Font Smoothing**: Enhanced text rendering with -webkit-font-smoothing optimization
- **CSS Containment**: Added layout/style/paint containment to timeline container to prevent redraws
- **Debounced Hover Events**: Added 50ms timeout to itemover/itemout handlers to reduce event noise
- **Timeline Performance**: Enhanced timeline options with animation:false, throttleRedraw:100, optimized tooltips
- **Snap Function Integration**: Real-time day-level snapping with noon threshold during drag operations

### July 22, 2025 - Complete vis-timeline Integration with Full Business Logic Restoration  
- **Major Architecture Transition**: Replaced custom table-based schedule system with professional vis-timeline library
- **New API Endpoint**: Added `/api/timeline` endpoint providing schedule data in array format for vis-timeline consumption
- **Business Logic Integration**: Restored all original functions: calculatePilotStats(), calculatePTOStats(), getCrewCountForDay(), detectOverlapDays()
- **Performance Tables Restoration**: Re-integrated Crew Performance Overview and PTO Balance Tracking tables with real-time updates
- **Complete Event System**: Implemented vis-timeline event handlers for itemmove, itemresize, select, itemcontextmenu, itemover/itemout
- **Context Menus & Tooltips**: Restored right-click context menus for role changes and hover tooltips with pilot details
- **CSV Export**: Re-implemented CSV export functionality compatible with vis-timeline data structure
- **Data Synchronization**: Established in-memory data updates with database persistence for all drag/resize operations
- **Professional UI**: Maintained glassmorphism dark theme with Bootstrap integration and aviation color scheme
- **Eliminated Technical Debt**: Removed thousands of lines of custom drag/resize code by leveraging vis-timeline's proven functionality
- **Enhanced Maintainability**: System now uses industry-standard timeline library with robust drag/resize capabilities

### July 19, 2025 - Dynamic Bar Scaling & Enhanced View Compression
- **Adaptive Bar Heights**: Schedule bars now scale dynamically - 28px (1-month), 20px (2-month), 16px (quarter view)
- **View-Responsive Sizing**: Font sizes and border radius adjust automatically for optimal readability at each compression level
- **Fixed 2-Month View Rendering**: Resolved bar visibility issues in compressed views with explicit styling and positioning
- **Improved Compression Minimums**: Higher pixel-per-day minimums ensure bars remain visible in all view modes
- **Clean Visual Hierarchy**: Thinner bars in expanded views reduce visual clutter while maintaining clear role identification

### July 19, 2025 - Simplified Crew Count Monitoring with Focused Visual Alerts
- **Decluttered Interface**: Crew count row only appears when there are actual shortages
- **Focused Cell Highlighting**: Blue overlay for pilot overlaps (>2 per aircraft), yellow for cabin server overlaps (>1 per aircraft)
- **Role-Specific Alerts**: Only highlights specific pilot/cabin server cells where their role type exceeds requirements
- **Column-Precise Indicators**: Exact day-column highlighting preserves role colors while showing overlap issues
- **Clean Status System**: Shortage indicators in red bottom row, overlap highlighting only where needed

### July 19, 2025 - Core Functionality Restoration  
- **Crew Performance Overview**: Restored working performance tables with quarterly/annual statistics
- **PTO Balance Tracking**: Real vacation time tracking with available vs used calculations
- **Database Integration**: All performance metrics calculated from actual schedule data

### July 19, 2025 - View Switching Data Loss Fix & Complete System Debugging  
- **Data Loss Protection**: Added backup/restore mechanism to prevent pilots data loss during view switches
- **Comprehensive Debug Logging**: Enhanced all view switching functions with detailed state tracking
- **Dynamic Compression**: Fixed 2-month view to use proper compression calculation instead of fixed 40px
- **Automatic Recovery**: System now detects and recovers from data loss with database reload fallback
- **Enhanced Performance Counting**: Fixed crew performance calculations to include all work types (P, S, R, T, H)
- **Visual Column Dividers**: Added week separators and enhanced column borders for better readability

### July 19, 2025 - True Compression Zoom & Seamless Navigation (Previous Issue)
- **Smart Compression System**: View buttons now properly expand data range (31/62/92 days) and compress to fit viewport
- **Viewport-Fitted Display**: All view modes automatically calculate compression to show entire period in one window
- **Seamless Year Navigation**: Previous/Next buttons move by half-window for continuous data access with overlap
- **Zoom Within Views**: +/- buttons adjust compression density (0.25x to 3.0x) within current view mode
- **Data Persistence**: Navigation maintains full year data access while keeping selected view compression
- **Quarter View Fix**: Shows actual 92 days compressed, not reverting to 1 month view
- **No Data Overflow**: All zoom levels and view modes keep data within viewport boundaries

### July 19, 2025 - Emergency Schedule Recovery & Complete Interactive Restoration
- **Complete System Recovery**: Replaced broken interactive_schedule.js with clean minimal implementation
- **Full Interactive Features**: Restored drag/drop, resize, copy/paste, and cross-row transfers
- **Advanced Tooltips**: Hover tooltips showing pilot name, role details, dates, and duration
- **Cross-Row Drag & Drop**: Visual preview with confirmation dialogs for moving blocks between pilots
- **Smart Context Menus**: Right-click menus for role changes, copy/paste, create blocks, and deletion
- **Controlled Resize**: Fixed hyper-sensitive resizing with day-boundary snapping and thresholds
- **Visual Feedback**: Notifications, row highlighting, and floating drag previews
- **Professional Polish**: Bubble styling, glassmorphism effects, and smooth animations

### July 19, 2025 - Schedule Conflict Resolution & Column Monitoring
- **Fixed Overlap Detection**: Eliminated false positive conflict popups by excluding current block during move operations
- **Column Counter System**: Added "Crewing Status" row at bottom showing P+S/H count for each day
- **Subtle Counter Styling**: Transparent background with white text, red background with pink text when under capacity
- **Improved Conflict Accuracy**: Same-row conflicts now only trigger for actual overlaps, not block moves within same position
- **Enhanced Column Monitoring**: Real-time pilot and cabin server counts with capacity warnings
- **Future Enhancement**: Aircraft configuration to move to Profile page for commander role

### July 18, 2025 - Database Infrastructure & Bug Fixes
- **Database Migration**: Transitioned from JSON file storage to PostgreSQL database for scalability
- **Data Models**: Created comprehensive models for users, pilots, schedules, duty types, and system configuration
- **API Transformation**: Updated all endpoints to read from database instead of static JSON files
- **Seeded Database**: Populated with 4 sample pilots and realistic schedule data
- **Date Calculation Fixes**: Fixed tooltip hover to show correct dates relative to today instead of January 1st
- **Weekend Styling Fix**: Resolved weekend column alignment persistence when switching viewing windows
- **Consistent Date Logic**: Both header and body weekend styling now use today as the base date
- **Phase 1 Complete**: Database foundation ready for multi-user authentication system

### July 18, 2025 - Advanced Interactive Schedule with Complete Copy/Paste System
- **Homepage Transformation**: Replaced traditional dashboard with interactive schedule as primary interface
- **Combined Functionality**: Integrated performance tables with interactive schedule
- **Clean Interface**: Streamlined UI by removing dashboard statistics boxes for cleaner focus on schedule
- **Performance Tables**: Crew performance overview with active/off/vacation day counts and current status
- **PTO Management**: PTO balance tracking showing available and used vacation days
- **Viewing Window Controls**: 1 Month, 2 Months, and Quarter view options with dynamic date ranges
- **Variable Zoom**: Zoom controls (50%-200%) with mouse wheel support for detailed viewing
- **Month Grouping**: Visual month separation with colored headers and boundary indicators
- **Enhanced UX**: Month headers with gradient colors, separators, and improved navigation
- **Modern Dark Theme**: Glassmorphism effects with gradient backgrounds and professional Inter typography
- **Mobile Compatibility**: Touch-friendly drag/drop with long-press menus and optimized touch targets
- **Complete Copy/Paste System**: Full block copy/paste functionality for existing blocks and empty cells
- **Empty Cell Context Menu**: Right-click on empty days to create new blocks or paste copied blocks
- **Persistent Context References**: Fixed event handler issues with reliable context menu target tracking
- **Cross-Pilot Drag & Drop**: Real-time visual feedback when dragging blocks between pilots with confirmation popup
- **Color-coded Legend**: Moved legend to bottom with color squares matching actual schedule bar colors
- **Aviation Role Updates**: Updated role terminology and colors per aviation standards
  - P (Pilot) → PIC (Pilot in Command) - Dark blue
  - S (Second) → SIC (Second in Command) - Light blue with dark border
  - H (Server) → CS (Cabin Server) - Orange
  - V (Vacation) → Banana yellow with palm tree icon
  - R (Recurrent) → Deep purple with schoolhouse icon
  - I (Incentive) → Dark green with money bag icon
- **Copy/Paste Fix**: Fixed block copy/paste to preserve original block length and only update role/duration at target position
- **Critical Data Sync Fix**: Resolved issue where visual resize operations weren't updating underlying data structure
  - Added `updateBlockLength()` function to sync block length changes with data model
  - Fixed copy/paste operations reverting to original static data lengths
  - Visual resizing now properly persists through copy/paste operations

### July 17, 2025 - Enhanced Interactive Scheduler Implementation
- **Native JavaScript Interactivity**: Removed interact.js dependency, implemented custom drag/resize with native mouse events
- **Full-Month Calendar**: Extended to show complete August 2025 (31 days) with proper date headers
- **Snap-to-Grid System**: Bars snap to center of day columns for precise alignment
- **Resize Handles**: Added left/right resize handles with visual feedback on hover
- **Boundary Constraints**: Drag and resize operations constrained to table boundaries
- **Improved Tooltips**: Real-time tooltip updates showing pilot name and date ranges
- **Context Menu**: Right-click functionality for role changes (P/S/H/X/V/T/R/I)
- **CSV Export**: Direct export of current schedule positions and assignments
- **External Script**: Moved interactive logic to separate script.js file for better organization

### Interactive Features
- **Drag Bars**: Click and drag to move assignments between dates
- **Resize Bars**: Drag left/right edges to adjust assignment duration
- **Role Changes**: Right-click context menu for changing role assignments
- **Visual Feedback**: Hover effects, cursor changes, and boundary highlighting
- **Grid Snapping**: Automatic alignment to day boundaries with smooth transitions

### Technical Implementation
- Grid-based positioning with 40px per day
- Centered bar positioning for better visual alignment
- Custom resize handles with transparent hover zones
- Event delegation for dynamic bar creation
- Real-time data model updates during interactions

### Data Structure Confirmed
- JSON format with pilot objects containing id, name, role, and schedule array
- Schedule array represents daily codes starting from today (index 0)
- Status codes: P=PIC, S=SIC, H=Cabin Server, X=Off duty, ""=Available
- Blocks format: {start: dayIndex, length: dayCount, role: statusCode}

The system is designed for internal aviation operations use, with a focus on simplicity and reliability rather than complex user management or external integrations.