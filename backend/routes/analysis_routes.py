from flask import Blueprint, request, jsonify
from extensions import db
from models import HealthMetric, CorrelationResult
import pandas as pd
import numpy as np

analysis_bp = Blueprint('analysis_bp', __name__)

@analysis_bp.route('/analysis/filter', methods=['POST'])
def filter_data():
    try:
        data = request.json
        patient_id = data.get('patient_id')
        metric_type = data.get('metric_type')
        method = data.get('method', 'moving_average')
        window_size = int(data.get('window_size', 3))
        
        query = HealthMetric.query.filter_by(patient_id=patient_id, metric_type=metric_type).order_by(HealthMetric.recorded_at.asc())
        metrics = query.all()
        
        if not metrics:
            return jsonify({'message': 'No data found'}), 404
            
        values = [m.value for m in metrics]
        timestamps = [m.recorded_at for m in metrics]
        
        if method == 'moving_average':
            series = pd.Series(values)
            filtered_values = series.rolling(window=window_size).mean().fillna(0).tolist()
        else:
            filtered_values = values # Fallback
            
        if data.get('save', False):
            # Save filtered data as new metrics
            new_metric_type = f"{metric_type} (Filtered)"
            for i, val in enumerate(filtered_values):
                # Use original timestamp
                new_metric = HealthMetric(
                    patient_id=patient_id,
                    metric_type=new_metric_type,
                    value=val,
                    unit=metrics[i].unit,
                    recorded_at=metrics[i].recorded_at
                )
                db.session.add(new_metric)
            db.session.commit()

        return jsonify({
            'original': values,
            'filtered': filtered_values,
            'timestamps': timestamps
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 400

@analysis_bp.route('/analysis/correlation', methods=['POST'])
def calculate_correlation():
    try:
        data = request.json
        patient_id = data.get('patient_id')
        metric1 = data.get('metric1') # e.g. "Heart Rate"
        metric2 = data.get('metric2') # e.g. "Blood Pressure"
        
        # Fetch data
        m1_data = HealthMetric.query.filter_by(patient_id=patient_id, metric_type=metric1).order_by(HealthMetric.recorded_at).all()
        m2_data = HealthMetric.query.filter_by(patient_id=patient_id, metric_type=metric2).order_by(HealthMetric.recorded_at).all()
        
        if not m1_data or not m2_data:
            return jsonify({'error': 'Insufficient data for correlation'}), 400

        # Align data by timestamp (simplified: just taking lists if lengths match, or intersection)
        # For robustness, we should merge on timestamp.
        df1 = pd.DataFrame([(m.recorded_at, m.value) for m in m1_data], columns=['time', 'val1'])
        df2 = pd.DataFrame([(m.recorded_at, m.value) for m in m2_data], columns=['time', 'val2'])
        
        
        
        if len(df1) != len(df2):
             # Try to take the intersection of timestamps
             merged = pd.merge(df1, df2, on='time')
             if merged.empty:
                 return jsonify({'error': 'Data timestamps do not align for correlation'}), 400
             v1 = merged['val1']
             v2 = merged['val2']
        else:
            v1 = df1['val1']
            v2 = df2['val2']
            
        correlation = v1.corr(v2, method='pearson')
        corr_val = correlation if not np.isnan(correlation) else 0
        
        # Save if requested
        if data.get('save', False):
            result = CorrelationResult(
                patient_id=patient_id,
                metric1=metric1,
                metric2=metric2,
                correlation_coefficient=float(corr_val)
            )
            db.session.add(result)
            db.session.commit()
        
        return jsonify({
            'metric1': metric1,
            'metric2': metric2,
            'correlation_coefficient': corr_val,
            'scatter_data': [{'x': x, 'y': y} for x, y in zip(v1, v2)]
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500

@analysis_bp.route('/analysis/correlation_matrix', methods=['POST'])
def correlation_matrix():
    try:
        data = request.json
        patient_id = data.get('patient_id')
        
        # Fetch all metrics for patient
        metrics = HealthMetric.query.filter_by(patient_id=patient_id).order_by(HealthMetric.recorded_at).all()
        
        if not metrics:
            return jsonify({'error': 'No data found'}), 404
            
        # Create DataFrame
        df_list = [{'time': m.recorded_at, 'type': m.metric_type, 'value': m.value} for m in metrics]
        df = pd.DataFrame(df_list)
        
        if df.empty:
             return jsonify({'error': 'Insufficient data'}), 400
             
        # Pivot: index=time, columns=type, values=value
        # We need to handle duplicate timestamps or near-matches.
        # Simple pivot might fail if multiple values for same time/type.
        # Let's group by time and type first?
        # A simpler approach for this demo: Pivot with aggregation (mean)
        pivot_df = df.pivot_table(index='time', columns='type', values='value', aggfunc='mean')
        
        # Calculate correlation matrix
        corr_matrix = pivot_df.corr(method='pearson').fillna(0)
        
        labels = corr_matrix.columns.tolist()
        matrix = corr_matrix.values.tolist() # List of lists
        
        return jsonify({
            'labels': labels,
            'matrix': matrix
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

