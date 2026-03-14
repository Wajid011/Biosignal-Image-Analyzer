import pymysql
import os
from app import create_app
from extensions import db
from models import Patient, HealthMetric, MedicalImage, CorrelationResult, SpectrumResult, ProcessedImage, SignalData # Import to ensure tables are registered

def init_db():
    # 1. Create Database if it doesn't exist
    db_user = os.getenv('DB_USER', 'root')
    db_pass = os.getenv('DB_PASS', '') 
    db_host = os.getenv('DB_HOST', 'localhost')
    db_name = os.getenv('DB_NAME', 'healthcare_db')

    print(f"Connecting to MySQL at {db_host} as {db_user}...")
    
    try:
        conn = pymysql.connect(host=db_host, user=db_user, password=db_pass)
        cursor = conn.cursor()
        cursor.execute(f"CREATE DATABASE IF NOT EXISTS {db_name}")
        print(f"Database '{db_name}' check/creation successful.")
        conn.close()
    except Exception as e:
        print(f"Error creating database: {e}")
        return

    # 2. Create Tables
    app = create_app()
    with app.app_context():
        print("Creating tables...")
        db.create_all()
        print("Tables created successfully.")

if __name__ == '__main__':
    init_db()
