from flask import Blueprint, request, jsonify, current_app
from extensions import db
from models import Patient, HealthMetric
from datetime import datetime
import pandas as pd
import os

data_bp = Blueprint('data_bp', __name__)

# --- Patient Routes ---

@data_bp.route('/patients', methods=['POST'])
def create_patient():
    try:
        data = request.json
        new_patient = Patient(
            name=data['name'],
            age=data['age'],
            gender=data['gender']
        )
        db.session.add(new_patient)
        db.session.commit()
        return jsonify(new_patient.to_dict()), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@data_bp.route('/patients', methods=['GET'])
def get_patients():
    patients = Patient.query.all()
    return jsonify([p.to_dict() for p in patients]), 200

@data_bp.route('/patients/<int:id>', methods=['GET'])
def get_patient(id):
    patient = Patient.query.get_or_404(id)
    return jsonify(patient.to_dict()), 200

@data_bp.route('/patients/<int:id>', methods=['DELETE'])
def delete_patient(id):
    patient = Patient.query.get_or_404(id)
    db.session.delete(patient)
    db.session.commit()
    return jsonify({'message': 'Patient deleted'}), 200

@data_bp.route('/patients/<int:id>', methods=['PUT'])
def update_patient(id):
    patient = Patient.query.get_or_404(id)
    try:
        data = request.json
        patient.name = data.get('name', patient.name)
        patient.age = data.get('age', patient.age)
        patient.gender = data.get('gender', patient.gender)
        db.session.commit()
        return jsonify(patient.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

# --- Health Metric Routes ---

@data_bp.route('/metrics', methods=['POST'])
def add_metric():
    try:
        data = request.json
        metric = HealthMetric(
            patient_id=data['patient_id'],
            metric_type=data['metric_type'],
            value=data['value'],
            unit=data.get('unit', '')
        )
        db.session.add(metric)
        db.session.commit()
        return jsonify(metric.to_dict()), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@data_bp.route('/patients/<int:patient_id>/metrics', methods=['GET'])
def get_patient_metrics(patient_id):
    metrics = HealthMetric.query.filter_by(patient_id=patient_id).order_by(HealthMetric.recorded_at.desc()).all()
    return jsonify([m.to_dict() for m in metrics]), 200

@data_bp.route('/metrics/<int:metric_id>', methods=['DELETE'])
def delete_metric(metric_id):
    metric = HealthMetric.query.get_or_404(metric_id)
    try:
        db.session.delete(metric)
        db.session.commit()
        return jsonify({'message': 'Metric deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# --- Bulk Import (CSV) ---

@data_bp.route('/upload_csv', methods=['POST'])
def upload_csv():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
    
    if file:
        try:
            # Expecting CSV with columns: name, age, gender, metric_type, value, unit
            df = pd.read_csv(file)
            
            # Simple logic: Create patient if not exists (by Name), then add metric
            
            
            added_count = 0
            for _, row in df.iterrows():
                # Check if patient exists
                patient = Patient.query.filter_by(name=row['name']).first()
                if not patient:
                    patient = Patient(name=row['name'], age=row['age'], gender=row['gender'])
                    db.session.add(patient)
                    db.session.flush() # Get ID
                
                if 'metric_type' in row and 'value' in row:
                    metric = HealthMetric(
                        patient_id=patient.id,
                        metric_type=row['metric_type'],
                        value=row['value'],
                        unit=row.get('unit', '')
                    )
                    db.session.add(metric)
                    added_count += 1
            
            db.session.commit()
            return jsonify({'message': f'Successfully processed CSV. Added {added_count} metrics.'}), 201
        except Exception as e:
            return jsonify({'error': str(e)}), 500
