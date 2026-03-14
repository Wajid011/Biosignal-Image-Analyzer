import React, { useState, useEffect } from 'react';
import { getPatients, getPatientSignals, uploadSignal, deleteSignal, computeFFT } from '../../api';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, BarElement } from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

const SpectrumAnalysis = () => {
    const [patients, setPatients] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState('');
    const [signalType, setSignalType] = useState('ECG');
    const [fs, setFs] = useState(100); // Sampling Rate
    const [signalData, setSignalData] = useState([]);
    const [fftResult, setFftResult] = useState(null);
    const [availableSignals, setAvailableSignals] = useState([]);
    const [selectedSignalId, setSelectedSignalId] = useState(null);

    // Upload state
    const [uploadData, setUploadData] = useState('');

    useEffect(() => {
        getPatients().then(res => setPatients(res.data));
    }, []);

    useEffect(() => {
        if (selectedPatient) {
            loadPatientSignals();
        } else {
            setAvailableSignals([]);
        }
    }, [selectedPatient, signalType]);

    const loadPatientSignals = async () => {
        try {
            const res = await getPatientSignals(selectedPatient, signalType);
            setAvailableSignals(res.data.signals);
        } catch (err) {
            console.error('Error loading signals:', err);
        }
    };

    const loadSignal = (signal) => {
        const data = JSON.parse(signal.signal_data);
        setSignalData(data);
        setFs(signal.sampling_rate);
        setSelectedSignalId(signal.id);
        setFftResult(null);
    };

    const handleUploadSignal = async () => {
        if (!selectedPatient || !uploadData) {
            alert('Please select a patient and provide signal data');
            return;
        }

        try {
            // Parse CSV or JSON data
            const lines = uploadData.trim().split('\n');
            const values = lines.map(line => parseFloat(line.trim())).filter(v => !isNaN(v));

            if (values.length === 0) {
                alert('No valid signal data found');
                return;
            }

            await uploadSignal({
                patient_id: selectedPatient,
                signal_type: signalType,
                signal_data: values,
                sampling_rate: fs,
                metadata: {
                    source: 'manual_upload',
                    upload_date: new Date().toISOString()
                }
            });

            alert('Signal uploaded successfully!');
            setUploadData('');
            loadPatientSignals();
        } catch (err) {
            console.error(err);
            alert('Upload failed: Please check if the data format is correct or if the file size is too large.');
        }
    };

    const handleDeleteSignal = async (signalId) => {
        if (!window.confirm('Delete this signal?')) return;

        try {
            await deleteSignal(signalId);
            alert('Signal deleted');
            loadPatientSignals();
            if (selectedSignalId === signalId) {
                setSignalData([]);
                setSelectedSignalId(null);
            }
        } catch (err) {
            alert('Delete failed');
        }
    };

    const generateSignal = () => {
        // Generate synthetic signal for demo purposes
        const t = Array.from({ length: 200 }, (_, i) => i / fs);
        let data = [];

        if (signalType === 'ECG') {
            // Mock ECG-like: Sine waves + spikes
            data = t.map(x => Math.sin(2 * Math.PI * 1 * x) + 0.5 * Math.sin(2 * Math.PI * 5 * x) + (Math.random() * 0.1));
        } else {
            // EEG-like: Random noise + alpha/beta waves
            data = t.map(x => Math.sin(2 * Math.PI * 10 * x) + Math.sin(2 * Math.PI * 20 * x) + (Math.random() * 0.5));
        }

        setSignalData(data);
        setSelectedSignalId(null);
        setFftResult(null); // Reset FFT
    };

    const [saveFFT, setSaveFFT] = useState(false);

    const runFFT = async () => {
        try {
            const payload = {
                signal: signalData,
                sampling_rate: fs,
                signal_type: signalType,
                save: saveFFT
            };

            if (selectedSignalId) {
                payload.signal_id = selectedSignalId;
                payload.patient_id = selectedPatient;
            }

            const res = await computeFFT(payload);
            setFftResult(res.data);
            if (saveFFT) alert('FFT result saved to database.');
        } catch (err) {
            alert('FFT Failed');
        }
    };

    return (
        <div className="fade-in">
            <h1>Signal Analysis</h1>

            {/* Patient Selection */}
            <div className="card" style={{ marginBottom: '2rem' }}>
                <h3>Patient Selection</h3>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <label>Select Patient:</label>
                    <select className="input" style={{ width: 200 }} onChange={e => setSelectedPatient(e.target.value)} value={selectedPatient}>
                        <option value="">-- Select --</option>
                        {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <label style={{ marginLeft: '2rem' }}>Signal Type:</label>
                    <select className="input" value={signalType} onChange={e => setSignalType(e.target.value)}>
                        <option>ECG</option>
                        <option>EEG</option>
                    </select>
                </div>
            </div>

            {/* Signal Upload */}
            {selectedPatient && (
                <div className="card" style={{ marginBottom: '2rem' }}>
                    <h3>Upload Signal Data</h3>
                    <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>
                        Paste signal values (one per line)
                    </p>
                    <textarea
                        className="input"
                        rows="5"
                        placeholder="Paste signal values here (one per line)&#10;Example:&#10;0.5&#10;0.6&#10;0.7"
                        value={uploadData}
                        onChange={e => setUploadData(e.target.value)}
                        style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
                    />
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', alignItems: 'center' }}>
                        <label>Sampling Rate (Hz):</label>
                        <input type="number" className="input" style={{ width: 100 }} value={fs} onChange={e => setFs(Number(e.target.value))} />
                        <button className="btn btn-primary" onClick={handleUploadSignal}>Upload Signal</button>
                    </div>
                </div>
            )}

            {/* Available Signals */}
            {selectedPatient && availableSignals.length > 0 && (
                <div className="card" style={{ marginBottom: '2rem' }}>
                    <h3>Available {signalType} Signals</h3>
                    <div style={{ display: 'grid', gap: '0.5rem' }}>
                        {availableSignals.map(signal => (
                            <div key={signal.id} style={{
                                padding: '0.75rem',
                                background: 'rgba(255,255,255,0.05)',
                                borderRadius: 8,
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                            }}>
                                <div>
                                    <strong>{signal.signal_type}</strong> - {signal.sampling_rate} Hz - {signal.duration?.toFixed(2)}s
                                    <br />
                                    <small className="text-muted">{new Date(signal.created_at).toLocaleString()}</small>
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button className="btn btn-secondary" onClick={() => loadSignal(signal)}>Load</button>
                                    <button className="btn" style={{ background: '#ef4444' }} onClick={() => handleDeleteSignal(signal.id)}>Delete</button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Demo Signal Generation */}
            <div className="card" style={{ marginBottom: '2rem' }}>
                <h3>Demo Signal Generator</h3>
                <p className="text-muted" style={{ fontSize: '0.9rem' }}>Generate a synthetic signal for testing</p>
                <button className="btn btn-secondary" onClick={generateSignal}>Generate Demo Signal</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
                {signalData.length > 0 && (
                    <div className="card">
                        <div className="flex justify-between items-center mb-4">
                            <h3>Time Domain Signal</h3>
                            <button className="btn btn-primary" onClick={runFFT}>Compute FFT</button>
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                            <label>
                                <input type="checkbox" checked={saveFFT} onChange={e => setSaveFFT(e.target.checked)} /> Save Result to DB
                            </label>
                        </div>
                        <div style={{ height: 250 }}>
                            <Line
                                data={{
                                    labels: signalData.map((_, i) => i),
                                    datasets: [{
                                        label: 'Amplitude',
                                        data: signalData,
                                        borderColor: '#3b82f6',
                                        borderWidth: 1.5,
                                        pointRadius: 0
                                    }]
                                }}
                                options={{ responsive: true, maintainAspectRatio: false }}
                            />
                        </div>
                    </div>
                )}

                {fftResult && (
                    <div className="card">
                        <h3>Frequency Domain (Power Spectrum)</h3>
                        <div style={{ height: 300 }}>
                            <Bar
                                data={{
                                    labels: fftResult.frequencies.map(f => f.toFixed(1)),
                                    datasets: [{
                                        label: 'Power',
                                        data: fftResult.power,
                                        backgroundColor: '#a855f7'
                                    }]
                                }}
                                options={{ responsive: true, maintainAspectRatio: false }}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SpectrumAnalysis;
