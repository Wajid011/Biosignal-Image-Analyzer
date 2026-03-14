import pymysql
import os

def update_schema():
    db_user = os.getenv('DB_USER', 'root')
    db_pass = os.getenv('DB_PASS', '') 
    db_host = os.getenv('DB_HOST', 'localhost')
    db_name = os.getenv('DB_NAME', 'healthcare_db')

    print(f"Connecting to {db_name}...")
    
    try:
        conn = pymysql.connect(host=db_host, user=db_user, password=db_pass, database=db_name)
        cursor = conn.cursor()
        
        # Update SignalData
        print("Modifying signal_data table...")
        cursor.execute("ALTER TABLE signal_data MODIFY signal_data LONGTEXT;")
        
        # Update SpectrumResult
        print("Modifying spectrum_results table...")
        cursor.execute("ALTER TABLE spectrum_results MODIFY frequency_data LONGTEXT;")
        cursor.execute("ALTER TABLE spectrum_results MODIFY power_data LONGTEXT;")
        
        conn.commit()
        print("Schema updated successfully.")
        conn.close()
    except Exception as e:
        print(f"Error updating schema: {e}")

if __name__ == '__main__':
    update_schema()
