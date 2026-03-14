import React, { useState, useEffect } from 'react';
import { getPatients, uploadImage, processImage, getImageUrl } from '../../api';

const ImageProcessing = () => {
    const [patients, setPatients] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState('');
    const [uploadedImage, setUploadedImage] = useState(null); // Object from DB
    const [processedImageUrl, setProcessedImageUrl] = useState(null);
    const [loading, setLoading] = useState(false);

    // Params
    const [operation, setOperation] = useState('edge'); // grayscale, blur, edge, threshold
    const [threshold, setThreshold] = useState(100);

    useEffect(() => {
        getPatients().then(res => setPatients(res.data));
    }, []);

    const handleUpload = async (e) => {
        if (!e.target.files[0] || !selectedPatient) return;
        const formData = new FormData();
        formData.append('file', e.target.files[0]);
        formData.append('patient_id', selectedPatient);
        formData.append('modality', 'X-ray'); // Hardcoded for demo

        setLoading(true);
        try {
            const res = await uploadImage(formData);
            setUploadedImage(res.data);
            setProcessedImageUrl(null);
        } catch (err) {
            alert('Upload failed');
        } finally {
            setLoading(false);
        }
    };

    const runProcessing = async () => {
        if (!uploadedImage) return;
        setLoading(true);
        try {
            const res = await processImage({
                image_id: uploadedImage.id,
                operation: operation,
                params: { threshold1: threshold, threshold2: threshold * 2, threshold: threshold }
            });
            setProcessedImageUrl(res.data.processed_url);
        } catch (err) {
            alert('Processing failed');
        } finally {
            setLoading(false);
        }
    };

    const [patientImages, setPatientImages] = useState([]);

    useEffect(() => {
        if (selectedPatient) {
            import('../../api').then(module => {
                module.getPatientImages(selectedPatient).then(res => setPatientImages(res.data));
            });
        }
    }, [selectedPatient]);

    const handleSelectImage = (imgId) => {
        const img = patientImages.find(i => i.id === parseInt(imgId));
        if (img) {
            setUploadedImage(img);
            setProcessedImageUrl(null);
        }
    };

    return (
        <div className="fade-in">
            <h1>Medical Image Processing</h1>

            <div className="card" style={{ marginBottom: '2rem' }}>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-muted block mb-1">Select Patient</label>
                        <select className="input" onChange={e => setSelectedPatient(e.target.value)} value={selectedPatient}>
                            <option value="">-- Choose --</option>
                            {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-muted block mb-1">Upload New Image</label>
                        <input type="file" className="input" onChange={handleUpload} disabled={!selectedPatient} />
                    </div>
                </div>
                {patientImages.length > 0 && (
                    <div style={{ marginTop: '1rem' }}>
                        <label className="text-muted block mb-1">Or Select Existing Context</label>
                        <select className="input" onChange={e => handleSelectImage(e.target.value)}>
                            <option value="">-- Select Previous Image --</option>
                            {patientImages.map(img => (
                                <option key={img.id} value={img.id}>{img.filename} ({img.modality}) - {new Date(img.upload_date).toLocaleString()}</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            <div className="card" style={{ marginBottom: '2rem' }}>
                <div className="flex gap-4 items-center">
                    <select className="input" value={operation} onChange={e => setOperation(e.target.value)} style={{ width: 200 }}>
                        <option value="grayscale">Grayscale Conversion</option>
                        <option value="blur">Gaussian Blur</option>
                        <option value="edge">Edge Detection (Canny)</option>
                        <option value="threshold">Threshold Segmentation</option>
                    </select>

                    {(operation === 'edge' || operation === 'threshold') && (
                        <div className="flex items-center gap-2">
                            <span className="text-muted">Threshold: {threshold}</span>
                            <input
                                type="range" min="0" max="255"
                                value={threshold} onChange={e => setThreshold(Number(e.target.value))}
                            />
                        </div>
                    )}

                    <button className="btn btn-primary" onClick={runProcessing} disabled={!uploadedImage || loading}>
                        {loading ? 'Processing...' : 'Apply Filter'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4" style={{ minHeight: 400 }}>
                {/* Original */}
                <div className="card" style={{ position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000' }}>
                    <span style={{ position: 'absolute', top: 10, left: 10, color: 'white', background: 'rgba(0,0,0,0.5)', padding: '2px 8px', borderRadius: 4 }}>Original</span>
                    {uploadedImage ? (
                        <img src={getImageUrl(uploadedImage.filename)} alt="Original" style={{ maxWidth: '100%', maxHeight: '100%' }} />
                    ) : (
                        <span className="text-muted">No Image Loaded</span>
                    )}
                </div>

                {/* Processed */}
                <div className="card" style={{ position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000' }}>
                    <span style={{ position: 'absolute', top: 10, left: 10, color: '#10b981', background: 'rgba(0,0,0,0.5)', padding: '2px 8px', borderRadius: 4 }}>Processed</span>
                    {processedImageUrl ? (
                        <img src={`http://localhost:5000${processedImageUrl}`} alt="Processed" style={{ maxWidth: '100%', maxHeight: '100%' }} />
                    ) : (
                        <span className="text-muted">Result will appear here</span>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ImageProcessing;
