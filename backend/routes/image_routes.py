from flask import Blueprint, request, jsonify, current_app, send_from_directory
from extensions import db
from models import MedicalImage, ProcessedImage
import os
import cv2
import numpy as np
import json
from werkzeug.utils import secure_filename
import uuid

image_bp = Blueprint('image_bp', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'bmp', 'tiff'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@image_bp.route('/images/upload', methods=['POST'])
def upload_image():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    file = request.files['file']
    patient_id = request.form.get('patient_id')
    modality = request.form.get('modality', 'Unknown')
    
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        # Unique filename to prevent overwrites
        unique_filename = f"{uuid.uuid4()}_{filename}"
        params = current_app.config['UPLOAD_FOLDER']
        
        filepath = os.path.join(params, unique_filename)
        file.save(filepath)
        
        new_image = MedicalImage(
            patient_id=patient_id,
            filename=unique_filename,
            modality=modality
        )
        db.session.add(new_image)
        db.session.commit()
        
        return jsonify(new_image.to_dict()), 201
    
    return jsonify({'error': 'Invalid file type'}), 400

@image_bp.route('/images/<filename>')
def serve_image(filename):
    return send_from_directory(current_app.config['UPLOAD_FOLDER'], filename)

@image_bp.route('/images/process', methods=['POST'])
def process_image():
    try:
        data = request.json
        image_id = data.get('image_id')
        operation = data.get('operation') # grayscale, blur, edge, threshold
        params = data.get('params', {})
        
        image_entry = MedicalImage.query.get_or_404(image_id)
        input_path = os.path.join(current_app.config['UPLOAD_FOLDER'], image_entry.filename)
        
        # Read Image
        img = cv2.imread(input_path)
        if img is None:
            return jsonify({'error': 'Failed to load image file'}), 500
            
        processed_img = img.copy()
        
        # Apply Operations
        if operation == 'grayscale':
            processed_img = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        elif operation == 'blur':
            ksize = int(params.get('ksize', 5))
            if ksize % 2 == 0: ksize += 1
            processed_img = cv2.GaussianBlur(img, (ksize, ksize), 0)
        elif operation == 'edge':
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            t1 = int(params.get('threshold1', 100))
            t2 = int(params.get('threshold2', 200))
            processed_img = cv2.Canny(gray, t1, t2)
        elif operation == 'threshold':
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            thresh_val = int(params.get('threshold', 127))
            _, processed_img = cv2.threshold(gray, thresh_val, 255, cv2.THRESH_BINARY)
            
        # Save Processed Image
        processed_filename = f"processed_{uuid.uuid4()}_{image_entry.filename}"
        output_path = os.path.join(current_app.config['UPLOAD_FOLDER'], processed_filename)
        cv2.imwrite(output_path, processed_img)
        
        # Save persistence record
        processed_record = ProcessedImage(
            original_image_id=image_id,
            filename=processed_filename,
            processing_method=operation,
            params=json.dumps(params)
        )
        db.session.add(processed_record)
        db.session.commit()
        
        return jsonify({
            'original_url': f"/api/images/{image_entry.filename}",
            'processed_url': f"/api/images/{processed_filename}",
            'processed_filename': processed_filename,
            'record_id': processed_record.id
        }), 200


    except Exception as e:
        return jsonify({'error': str(e)}), 500

@image_bp.route('/patients/<int:patient_id>/images', methods=['GET'])
def get_patient_images(patient_id):
    images = MedicalImage.query.filter_by(patient_id=patient_id).order_by(MedicalImage.upload_date.desc()).all()
    return jsonify([img.to_dict() for img in images]), 200

@image_bp.route('/images/<int:image_id>', methods=['DELETE'])
def delete_image(image_id):
    image = MedicalImage.query.get_or_404(image_id)
    try:
        # Remove file from filesystem
        file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], image.filename)
        if os.path.exists(file_path):
            os.remove(file_path)
            
        # If there is a processed version, remove it too (this logic might need refinement if we tracked it better)
        # For now, we only track 'processed_filename' in the model if it was stored there? 
        # The model has 'processed_filename' column.
        if image.processed_filename:
             proc_path = os.path.join(current_app.config['UPLOAD_FOLDER'], image.processed_filename)
             if os.path.exists(proc_path):
                 os.remove(proc_path)

        db.session.delete(image)
        db.session.commit()
        return jsonify({'message': 'Image deleted successfully'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

