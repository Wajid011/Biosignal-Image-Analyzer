from flask import Blueprint, request, jsonify
import numpy as np
from scipy.fft import fft, fftfreq

from extensions import db
from models import SpectrumResult, SignalData, Patient
import json

spectrum_bp = Blueprint('spectrum_bp', __name__)

@spectrum_bp.route('/spectrum/upload-signal', methods=['POST'])
def upload_signal():
    """Upload ECG/EEG signal data for a patient"""
    try:
        data = request.json
        patient_id = data.get('patient_id')
        signal_type = data.get('signal_type')  # 'ECG' or 'EEG'
        signal_values = data.get('signal_data')  # List of float values
        sampling_rate = data.get('sampling_rate', 100)
        metadata = data.get('metadata', {})
        
        if not patient_id or not signal_type or not signal_values:
            return jsonify({'error': 'Missing required fields'}), 400
        
        # Verify patient exists
        patient = Patient.query.get(patient_id)
        if not patient:
            return jsonify({'error': 'Patient not found'}), 404
        
        # Calculate duration
        duration = len(signal_values) / sampling_rate
        
        # Create signal record
        signal = SignalData(
            patient_id=patient_id,
            signal_type=signal_type,
            signal_data=json.dumps(signal_values),
            sampling_rate=sampling_rate,
            duration=duration,
            signal_metadata=json.dumps(metadata)
        )
        
        db.session.add(signal)
        db.session.commit()
        
        return jsonify({
            'message': 'Signal uploaded successfully',
            'signal': signal.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@spectrum_bp.route('/spectrum/signals/<int:patient_id>', methods=['GET'])
def get_patient_signals(patient_id):
    """Get all signals for a specific patient"""
    try:
        signal_type = request.args.get('signal_type')  # Optional filter
        
        query = SignalData.query.filter_by(patient_id=patient_id)
        if signal_type:
            query = query.filter_by(signal_type=signal_type)
        
        signals = query.order_by(SignalData.created_at.desc()).all()
        
        return jsonify({
            'signals': [s.to_dict() for s in signals]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@spectrum_bp.route('/spectrum/signal/<int:signal_id>', methods=['GET'])
def get_signal(signal_id):
    """Get specific signal data"""
    try:
        signal = SignalData.query.get(signal_id)
        if not signal:
            return jsonify({'error': 'Signal not found'}), 404
        
        return jsonify(signal.to_dict()), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@spectrum_bp.route('/spectrum/signal/<int:signal_id>', methods=['DELETE'])
def delete_signal(signal_id):
    """Delete a signal"""
    try:
        signal = SignalData.query.get(signal_id)
        if not signal:
            return jsonify({'error': 'Signal not found'}), 404
        
        db.session.delete(signal)
        db.session.commit()
        
        return jsonify({'message': 'Signal deleted successfully'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@spectrum_bp.route('/spectrum/fft', methods=['POST'])
def perform_fft():
    try:
        data = request.json
        signal_id = data.get('signal_id')  # Optional: load from DB
        signal_data = data.get('signal')  # List of float values
        sampling_rate = data.get('sampling_rate', 100)  # Hz
        patient_id = data.get('patient_id')  # Optional
        signal_type = data.get('signal_type', 'Unknown')
        
        # If signal_id provided, load from database
        if signal_id:
            signal_record = SignalData.query.get(signal_id)
            if not signal_record:
                return jsonify({'error': 'Signal not found'}), 404
            
            signal_data = json.loads(signal_record.signal_data)
            sampling_rate = signal_record.sampling_rate
            signal_type = signal_record.signal_type
            patient_id = signal_record.patient_id
        
        if not signal_data:
            return jsonify({'error': 'No signal data provided'}), 400
             
        # Convert to numpy array
        y = np.array(signal_data)
        N = len(y)
        
        # Compute FFT
        yf = fft(y)
        xf = fftfreq(N, 1 / sampling_rate)
        
        # Take the positive half of the spectrum
        half_N = N // 2
        power = 2.0/N * np.abs(yf[0:half_N])
        frequencies = xf[0:half_N]
        
        freq_list = frequencies.tolist()
        power_list = power.tolist()

        if data.get('save', False):
            result = SpectrumResult(
                patient_id=patient_id,
                signal_type=signal_type,
                frequency_data=json.dumps(freq_list),
                power_data=json.dumps(power_list)
            )
            db.session.add(result)
            db.session.commit()

        return jsonify({
            'frequencies': freq_list,
            'power': power_list
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500
