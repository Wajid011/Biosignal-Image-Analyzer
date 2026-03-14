import React, { useState, useEffect } from 'react';
import { getPatients, getMetrics, getPatientImages, getImageUrl, getPatientSignals } from '../../api';
import { User, Activity, FileText, Image as ImageIcon } from 'lucide-react';

const DataVisualization = () => {
    const [patients, setPatients] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState('');
    const [patientData, setPatientData] = useState(null);
    const [metrics, setMetrics] = useState([]);
    const [images, setImages] = useState([]);
    const [signals, setSignals] = useState([]);

    useEffect(() => {
        getPatients().then(res => setPatients(res.data));
    }, []);

    useEffect(() => {
        if (selectedPatient) {
            const p = patients.find(p => p.id === parseInt(selectedPatient));
            setPatientData(p);
            loadData(selectedPatient);
        } else {
            setPatientData(null);
            setMetrics([]);
            setImages([]);
            setSignals([]);
        }
    }, [selectedPatient, patients]);

    const loadData = async (id) => {
        try {
            const [mRes, iRes, sResECG, sResEEG] = await Promise.all([
                getMetrics(id),
                getPatientImages(id),
                getPatientSignals(id, 'ECG'),
                getPatientSignals(id, 'EEG')
            ]);
            setMetrics(mRes.data);
            setImages(iRes.data);
            setSignals([...sResECG.data.signals, ...sResEEG.data.signals]);
        } catch (err) {
            console.error('Error loading patient details:', err);
        }
    };

    return (
        <div className="fade-in">
            <h1>Patient Report Visualization</h1>

            {/* Patient Selection */}
            <div className="card" style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <label>Select Patient:</label>
                    <select className="input" style={{ width: 300 }} onChange={e => setSelectedPatient(e.target.value)} value={selectedPatient}>
                        <option value="">-- Select Patient --</option>
                        {patients.map(p => <option key={p.id} value={p.id}>{p.name} (ID: {p.id})</option>)}
                    </select>
                </div>
            </div>

            {patientData && (
                <div style={{ display: 'grid', gap: '2rem' }}>

                    {/* Patient Profile Card */}
                    <div className="card" style={{ display: 'flex', gap: '2rem', alignItems: 'center', background: 'linear-gradient(145deg, var(--card-bg) 0%, rgba(59, 130, 246, 0.1) 100%)' }}>
                        <div style={{ width: 80, height: 80, background: 'var(--primary-color)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <User size={40} color="white" />
                        </div>
                        <div>
                            <h2 style={{ margin: 0 }}>{patientData.name}</h2>
                            <p className="text-muted" style={{ margin: '0.5rem 0' }}>Patient ID: {patientData.id}</p>
                            <div style={{ display: 'flex', gap: '2rem' }}>
                                <div><strong>Age:</strong> {patientData.age}</div>
                                <div><strong>Gender:</strong> {patientData.gender}</div>
                                <div><strong>Registered:</strong> {new Date(patientData.created_at).toLocaleDateString()}</div>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>

                        {/* Health Metrics */}
                        <div className="card">
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Activity size={20} className="text-primary" /> Health Metrics
                            </h3>
                            {metrics.length > 0 ? (
                                <table style={{ width: '100%', marginTop: '1rem', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)' }}>
                                            <th style={{ padding: '0.5rem' }}>Type</th>
                                            <th style={{ padding: '0.5rem' }}>Value</th>
                                            <th style={{ padding: '0.5rem' }}>Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {metrics.slice(0, 5).map(m => (
                                            <tr key={m.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                <td style={{ padding: '0.5rem' }}>{m.metric_type}</td>
                                                <td style={{ padding: '0.5rem' }}>{m.value} <small className="text-muted">{m.unit}</small></td>
                                                <td style={{ padding: '0.5rem' }}><small className="text-muted">{new Date(m.recorded_at).toLocaleDateString()}</small></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="text-muted">No metrics recorded.</p>
                            )}
                        </div>

                        {/* Signals */}
                        <div className="card">
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Activity size={20} className="text-primary" /> Recorded Signals
                            </h3>
                            {signals.length > 0 ? (
                                <ul style={{ marginTop: '1rem', listStyle: 'none', padding: 0 }}>
                                    {signals.map(s => (
                                        <li key={s.id} style={{ padding: '0.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between' }}>
                                            <span><strong>{s.signal_type}</strong> ({s.sampling_rate} Hz)</span>
                                            <span className="text-muted">{new Date(s.created_at).toLocaleDateString()}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-muted">No ECG/EEG signals recorded.</p>
                            )}
                        </div>
                    </div>

                    {/* Medical Images Gallery */}
                    <div className="card">
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <ImageIcon size={20} className="text-primary" /> Medical Images
                        </h3>
                        {images.length > 0 ? (
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                                {images.map(img => (
                                    <div key={img.id} style={{ background: '#1e1e1e', borderRadius: 8, overflow: 'hidden' }}>
                                        <img
                                            src={getImageUrl(img.processed_filename || img.filename)}
                                            alt={img.modality}
                                            style={{ width: '100%', height: 120, objectFit: 'cover' }}
                                        />
                                        <div style={{ padding: '0.5rem' }}>
                                            <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{img.modality}</div>
                                            <small className="text-muted">{new Date(img.upload_date).toLocaleDateString()}</small>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-muted">No images uploaded.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DataVisualization;
