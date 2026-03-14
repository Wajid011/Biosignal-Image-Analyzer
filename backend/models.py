from datetime import datetime
from extensions import db

class Patient(db.Model):
    __tablename__ = 'patients'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    age = db.Column(db.Integer, nullable=False)
    gender = db.Column(db.String(20), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    metrics = db.relationship('HealthMetric', backref='patient', lazy=True, cascade="all, delete-orphan")
    images = db.relationship('MedicalImage', backref='patient', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'age': self.age,
            'gender': self.gender,
            'created_at': self.created_at.isoformat()
        }

class HealthMetric(db.Model):
    __tablename__ = 'health_metrics'
    
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False)
    metric_type = db.Column(db.String(50), nullable=False) # e.g., 'Heart Rate', 'Blood Pressure'
    value = db.Column(db.Float, nullable=False)
    unit = db.Column(db.String(20))
    recorded_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'metric_type': self.metric_type,
            'value': self.value,
            'unit': self.unit,
            'recorded_at': self.recorded_at.isoformat()
        }

class MedicalImage(db.Model):
    __tablename__ = 'medical_images'
    
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    processed_filename = db.Column(db.String(255), nullable=True) # If processed
    modality = db.Column(db.String(50), nullable=False) # X-ray, MRI, CT
    upload_date = db.Column(db.DateTime, default=datetime.utcnow)
    metadata_json = db.Column(db.Text, nullable=True) # JSON string for extra details


    def to_dict(self):
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'filename': self.filename,
            'processed_filename': self.processed_filename,
            'modality': self.modality,
            'upload_date': self.upload_date.isoformat(),
            'metadata': self.metadata_json
        }

class CorrelationResult(db.Model):
    __tablename__ = 'correlation_results'
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False)
    metric1 = db.Column(db.String(50), nullable=False)
    metric2 = db.Column(db.String(50), nullable=False)
    correlation_coefficient = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'metric1': self.metric1,
            'metric2': self.metric2,
            'correlation_coefficient': self.correlation_coefficient,
            'created_at': self.created_at.isoformat()
        }

from sqlalchemy.dialects.mysql import LONGTEXT

class SpectrumResult(db.Model):
    __tablename__ = 'spectrum_results'
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=True) 
    signal_type = db.Column(db.String(50), nullable=False)
    frequency_data = db.Column(LONGTEXT, nullable=False) # JSON
    power_data = db.Column(LONGTEXT, nullable=False) # JSON
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'signal_type': self.signal_type,
            # We assume these are stored as JSON strings
            'frequency_data': self.frequency_data,
            'power_data': self.power_data,
            'created_at': self.created_at.isoformat()
        }

class SignalData(db.Model):
    __tablename__ = 'signal_data'
    
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False)
    signal_type = db.Column(db.String(20), nullable=False)  # 'ECG' or 'EEG'
    signal_data = db.Column(LONGTEXT, nullable=False)  # JSON array of signal values
    sampling_rate = db.Column(db.Float, nullable=False)  # Hz
    duration = db.Column(db.Float, nullable=True)  # seconds
    signal_metadata = db.Column(db.Text, nullable=True)  # JSON for additional info
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    patient = db.relationship('Patient', backref='signals')
    
    def to_dict(self):
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'signal_type': self.signal_type,
            'signal_data': self.signal_data,
            'sampling_rate': self.sampling_rate,
            'duration': self.duration,
            'metadata': self.signal_metadata,
            'created_at': self.created_at.isoformat()
        }

class ProcessedImage(db.Model):
    __tablename__ = 'processed_images'
    id = db.Column(db.Integer, primary_key=True)
    original_image_id = db.Column(db.Integer, db.ForeignKey('medical_images.id'), nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    processing_method = db.Column(db.String(50), nullable=False)
    params = db.Column(db.Text, nullable=True) # JSON
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    original_image = db.relationship('MedicalImage', backref='processed_versions')

    def to_dict(self):
        return {
            'id': self.id,
            'original_image_id': self.original_image_id,
            'filename': self.filename,
            'processing_method': self.processing_method,
            'params': self.params,
            'created_at': self.created_at.isoformat()
        }

