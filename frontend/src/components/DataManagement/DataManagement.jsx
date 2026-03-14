import React, { useState, useEffect } from 'react';
import { getPatients, createPatient, deletePatient, updatePatient, uploadCSV, addMetric } from '../../api';
import { Plus, Trash2, Upload, Edit, X } from 'lucide-react';

const METRIC_UNITS = {
    'Heart Rate': 'bpm',
    'Blood Pressure': 'mmHg',
    'Oxygen Saturation': '%',
    'Temperature': '°C',
    'Glucose': 'mg/dL'
};

const DataManagement = () => {
    const [patients, setPatients] = useState([]);
    const [newPatient, setNewPatient] = useState({ name: '', age: '', gender: 'Male' });
    const [metricData, setMetricData] = useState({ type: '', value: '' });
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadPatients();
    }, []);

    const loadPatients = async () => {
        try {
            const res = await getPatients();
            setPatients(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleCreate = async () => {
        if (!newPatient.name) return;
        try {
            const res = await createPatient(newPatient);

            // If metric data provided, add it
            if (metricData.type && metricData.value) {
                await addMetric({
                    patient_id: res.data.id,
                    metric_type: metricData.type,
                    value: metricData.value,
                    unit: METRIC_UNITS[metricData.type]
                });
            }

            setNewPatient({ name: '', age: '', gender: 'Male' });
            setMetricData({ type: '', value: '' });
            loadPatients();
        } catch (err) {
            alert('Error creating patient');
        }
    };

    const handleUpdate = async () => {
        if (!newPatient.name || !editingId) return;
        try {
            await updatePatient(editingId, newPatient);
            setNewPatient({ name: '', age: '', gender: 'Male' });
            setMetricData({ type: '', value: '' });
            setEditingId(null);
            loadPatients();
        } catch (err) {
            alert('Error updating patient');
        }
    };

    const startEdit = (patient) => {
        setNewPatient({ name: patient.name, age: patient.age, gender: patient.gender });
        setEditingId(patient.id);
    };

    const cancelEdit = () => {
        setNewPatient({ name: '', age: '', gender: 'Male' });
        setMetricData({ type: '', value: '' });
        setEditingId(null);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete patient?')) return;
        try {
            await deletePatient(id);
            loadPatients();
        } catch (err) {
            alert('Error deleting patient');
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);

        setLoading(true);
        try {
            await uploadCSV(formData);
            alert('Upload successful');
            loadPatients();
        } catch (err) {
            alert('Upload failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fade-in">
            <h1>Data Management</h1>

            <div className="card" style={{ marginBottom: '2rem' }}>
                <h3>{editingId ? 'Update Patient' : 'Add New Patient'}</h3>
                <div className="grid grid-cols-2 gap-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', alignItems: 'end' }}>
                    <div>
                        <label className="text-muted block mb-1">Name</label>
                        <input
                            className="input"
                            value={newPatient.name}
                            onChange={e => setNewPatient({ ...newPatient, name: e.target.value })}
                            placeholder="Full Name"
                        />
                    </div>
                    <div>
                        <label className="text-muted block mb-1">Age</label>
                        <input
                            className="input"
                            type="number"
                            value={newPatient.age}
                            onChange={e => setNewPatient({ ...newPatient, age: e.target.value })}
                            placeholder="Age"
                        />
                    </div>
                    <div>
                        <label className="text-muted block mb-1">Gender</label>
                        <select
                            className="input"
                            value={newPatient.gender}
                            onChange={e => setNewPatient({ ...newPatient, gender: e.target.value })}
                        >
                            <option>Male</option>
                            <option>Female</option>
                            <option>Other</option>
                        </select>
                    </div>

                    {!editingId && (
                        <>
                            <div>
                                <label className="text-muted block mb-1">Metric (Optional)</label>
                                <select
                                    className="input"
                                    value={metricData.type}
                                    onChange={e => setMetricData({ ...metricData, type: e.target.value })}
                                >
                                    <option value="">Select Metric</option>
                                    {Object.keys(METRIC_UNITS).map(m => (
                                        <option key={m} value={m}>{m}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-muted block mb-1">Value {metricData.type && `(${METRIC_UNITS[metricData.type]})`}</label>
                                <input
                                    className="input"
                                    type="number"
                                    value={metricData.value}
                                    onChange={e => setMetricData({ ...metricData, value: e.target.value })}
                                    placeholder="Value"
                                    disabled={!metricData.type}
                                />
                            </div>
                        </>
                    )}

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {editingId ? (
                            <>
                                <button className="btn btn-primary" onClick={handleUpdate}>
                                    Update
                                </button>
                                <button className="btn btn-secondary" onClick={cancelEdit}>
                                    <X size={18} /> Cancel
                                </button>
                            </>
                        ) : (
                            <button className="btn btn-primary" onClick={handleCreate}>
                                <Plus size={18} /> Add
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="card" style={{ marginBottom: '2rem' }}>
                <h3>Bulk Import</h3>
                <p className="text-muted" style={{ marginBottom: '1rem' }}>Upload CSV with columns: name, age, gender, metric_type, value, unit</p>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <label className="btn btn-secondary">
                        <Upload size={18} /> Select CSV
                        <input type="file" hidden accept=".csv" onChange={handleFileUpload} />
                    </label>
                    {loading && <span className="text-muted">Uploading...</span>}
                </div>
            </div>

            <div className="card">
                <h3>Patient Directory</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                            <th style={{ padding: '0.5rem' }}>ID</th>
                            <th style={{ padding: '0.5rem' }}>Name</th>
                            <th style={{ padding: '0.5rem' }}>Age</th>
                            <th style={{ padding: '0.5rem' }}>Gender</th>
                            <th style={{ padding: '0.5rem' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {patients.map(p => (
                            <tr key={p.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <td style={{ padding: '0.5rem' }}>{p.id}</td>
                                <td style={{ padding: '0.5rem' }}>{p.name}</td>
                                <td style={{ padding: '0.5rem' }}>{p.age}</td>
                                <td style={{ padding: '0.5rem' }}>{p.gender}</td>
                                <td style={{ padding: '0.5rem' }}>
                                    <button className="btn" style={{ color: '#3b82f6', padding: '0.25rem', marginRight: '0.5rem' }} onClick={() => startEdit(p)}>
                                        <Edit size={16} />
                                    </button>
                                    <button className="btn" style={{ color: 'var(--danger)', padding: '0.25rem' }} onClick={() => handleDelete(p.id)}>
                                        <Trash2 size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default DataManagement;
