import os
import json
import logging
from flask import Flask, render_template, send_from_directory, jsonify, make_response
from datetime import datetime

# Configure logging
logging.basicConfig(level=logging.DEBUG)

app = Flask(__name__)
app.secret_key = os.environ.get("SESSION_SECRET", "flaps-dev-secret-key")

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

@app.route('/debug_context_menu.html')
def debug_context_menu():
    return send_from_directory('.', 'debug_context_menu.html')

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
