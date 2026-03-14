import os
from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
from extensions import db

load_dotenv()

def create_app():
    app = Flask(__name__)
    CORS(app)

    # Database Configuration
    # Default to local MySQL if not specified in .env
    db_user = os.getenv('DB_USER', 'root')
    db_pass = os.getenv('DB_PASS', '') 
    db_host = os.getenv('DB_HOST', 'localhost')
    db_name = os.getenv('DB_NAME', 'healthcare_db')
    
    app.config['SQLALCHEMY_DATABASE_URI'] = f"mysql+pymysql://{db_user}:{db_pass}@{db_host}/{db_name}"
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    # Upload folder for images
    app.config['UPLOAD_FOLDER'] = os.path.join(app.root_path, 'uploads')
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

    db.init_app(app)

    with app.app_context():
        from routes.data_routes import data_bp
        from routes.analysis_routes import analysis_bp
        from routes.spectrum_routes import spectrum_bp
        from routes.image_routes import image_bp
        
        app.register_blueprint(data_bp, url_prefix='/api')
        app.register_blueprint(analysis_bp, url_prefix='/api')
        app.register_blueprint(spectrum_bp, url_prefix='/api')
        app.register_blueprint(image_bp, url_prefix='/api')


    @app.route('/')
    def index():
        return {'message': 'Healthcare Tool API is running. Go to /health for status.'}

    @app.route('/health')
    def health_check():
        return {'status': 'healthy', 'message': 'Healthcare Tool API is running'}

    return app

if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, port=5000)
