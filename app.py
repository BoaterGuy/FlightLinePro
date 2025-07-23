import os
import json
import logging
from flask import Flask, render_template, send_from_directory, jsonify, make_response
from flask_cors import CORS
from datetime import datetime, date, timedelta
from sqlalchemy.orm import DeclarativeBase
from flask_sqlalchemy import SQLAlchemy
from werkzeug.middleware.proxy_fix import ProxyFix

# Configure logging
logging.basicConfig(level=logging.DEBUG)

class Base(DeclarativeBase):
    pass

# Initialize database
db = SQLAlchemy(model_class=Base)

app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "flaps-dev-secret-key")
app.wsgi_app = ProxyFix(app.wsgi_app, x_proto=1, x_host=1)

# Enable CORS for API endpoints
CORS(app, origins="*")

# Configure the database
app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL")
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
    "pool_recycle": 300,
    "pool_pre_ping": True,
}

# Initialize the app with the extension
db.init_app(app)

# Initialize database and models
with app.app_context():
    # Import models to ensure tables are created
    import models
    db.create_all()
    logging.info("Database tables created successfully")

@app.route('/')
def index():
    """Serve the main dashboard with cache busting"""
    with open('static/index.html', 'r') as f:
        content = f.read()
    response = make_response(content)
    response.headers['Content-Type'] = 'text/html'
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response

@app.route('/calendar')
def calendar():
    """Serve the calendar view"""
    return send_from_directory('static/calendar', 'index.html')

@app.route('/debug-context-menu')
def debug_context_menu():
    return send_from_directory('.', 'debug_context_menu.html')

@app.route('/structured-gantt')
def structured_gantt():
    """Serve the structured Gantt chart demo"""
    return send_from_directory('static', 'structured_gantt_demo.html')

@app.route('/horizontal-gantt')
def horizontal_gantt():
    """Serve the horizontal timeline Gantt chart demo"""
    return send_from_directory('static', 'horizontal_gantt_demo.html')

@app.route('/api/schedule')
def get_schedule():
    """API endpoint to return pilot schedule data"""
    try:
        with open('data/pilots.json', 'r') as f:
            pilots_data = json.load(f)
        return jsonify(pilots_data)
    except FileNotFoundError:
        return jsonify({'error': 'Schedule data not found'}), 404
    except json.JSONDecodeError:
        return jsonify({'error': 'Invalid schedule data format'}), 500

@app.route('/api/structured-schedule')
def get_structured_schedule():
    """API endpoint to return schedule data in structured format for Gantt"""
    try:
        # Import models to access database
        from models import User, ScheduleBlock
        
        # Get all pilots with their schedules
        pilots = User.query.filter_by(role='pilot').all()
        structured_data = []
        
        for pilot in pilots:
            # Get pilot's schedule blocks
            schedule_blocks = ScheduleBlock.query.filter_by(user_id=pilot.id).all()
            
            for block in schedule_blocks:
                # Convert each block to the flat structure expected by structured Gantt
                current_date = block.start_date
                while current_date <= block.end_date:
                    structured_data.append({
                        'pilotId': pilot.id,
                        'name': pilot.name,
                        'date': current_date.strftime('%Y-%m-%d'),
                        'code': block.duty_type_code
                    })
                    current_date += timedelta(days=1)
        
        logging.info(f"Retrieved structured schedule data for {len(pilots)} pilots")
        return jsonify(structured_data)
        
    except Exception as e:
        logging.error(f"Error retrieving structured schedule: {str(e)}")
        return jsonify({'error': 'Failed to retrieve structured schedule data'}), 500

# Flask automatically serves static files from the 'static' folder

@app.route('/script.js')
def serve_script():
    """Serve the main script.js file with cache busting"""
    with open('static/script.js', 'r') as f:
        content = f.read()
    response = make_response(content)
    response.headers['Content-Type'] = 'application/javascript'
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response

@app.route('/interactive_schedule.js')
def serve_interactive_script():
    """Serve the interactive_schedule.js file with cache busting"""
    with open('static/interactive_schedule.js', 'r') as f:
        content = f.read()
    response = make_response(content)
    response.headers['Content-Type'] = 'application/javascript'
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response

@app.route('/horizontal_gantt.js')
def serve_horizontal_gantt_js():
    """Serve the horizontal Gantt JavaScript file"""
    return send_from_directory('static', 'horizontal_gantt.js', mimetype='application/javascript')

@app.route('/structured_gantt.js')
def serve_structured_gantt_js():
    """Serve the structured Gantt JavaScript file"""
    return send_from_directory('static', 'structured_gantt.js', mimetype='application/javascript')

@app.route('/static/calendar/<path:filename>')
def serve_calendar_static(filename):
    """Serve calendar static files"""
    return send_from_directory('static/calendar', filename)

@app.route('/style.css')
def serve_style():
    """Serve the main style.css file with cache busting"""
    with open('static/style.css', 'r') as f:
        content = f.read()
    response = make_response(content)
    response.headers['Content-Type'] = 'text/css'
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response

@app.route('/debug')
def debug():
    """Debug page"""
    return send_from_directory('.', 'debug_bars.html')

@app.route('/test')
def test():
    """Test page"""
    return send_from_directory('static', 'test.html')

@app.route('/test_interactive.html')
def test_interactive():
    """Test interactive draggable bars with cache busting"""
    with open('test_interactive.html', 'r') as f:
        content = f.read()
    response = make_response(content)
    response.headers['Content-Type'] = 'text/html'
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response

@app.route('/interactive')
def interactive():
    """Alternative route for interactive schedule with cache busting"""
    with open('test_interactive.html', 'r') as f:
        content = f.read()
    response = make_response(content)
    response.headers['Content-Type'] = 'text/html'
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response

@app.route('/interactive-new')
def interactive_new():
    """Cache-busted route for updated interactive schedule"""
    response = make_response(send_from_directory('.', 'test_interactive.html'))
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response

@app.route('/modern_schedule.html')
def modern_schedule():
    """Modern design preview"""
    return send_from_directory('.', 'modern_schedule.html')

@app.route('/fresh')
def fresh_schedule():
    """Fresh cache-busted modern schedule"""
    response = make_response(send_from_directory('.', 'modern_schedule.html'))
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    response.headers['Last-Modified'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S GMT')
    return response

@app.route('/test_cache.html')
def test_cache():
    """Test cache with red page"""
    response = make_response(send_from_directory('.', 'test_cache.html'))
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    return response

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
