import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:5000/api', // Direct to Flask for now
});

export const getPatients = () => api.get('/patients');
export const createPatient = (data) => api.post('/patients', data);
export const deletePatient = (id) => api.delete(`/patients/${id}`);
export const updatePatient = (id, data) => api.put(`/patients/${id}`, data);
export const uploadCSV = (formData) => api.post('/upload_csv', formData);
export const getMetrics = (patientId) => api.get(`/patients/${patientId}/metrics`);
export const addMetric = (data) => api.post('/metrics', data);

export const filterData = (data) => api.post('/analysis/filter', data);
export const getCorrelation = (data) => api.post('/analysis/correlation', data);
export const getCorrelationMatrix = (data) => api.post('/analysis/correlation_matrix', data);

export const computeFFT = (data) => api.post('/spectrum/fft', data);
export const uploadSignal = (data) => api.post('/spectrum/upload-signal', data);
export const getPatientSignals = (patientId, signalType) => api.get(`/spectrum/signals/${patientId}`, { params: { signal_type: signalType } });
export const getSignal = (signalId) => api.get(`/spectrum/signal/${signalId}`);
export const deleteSignal = (signalId) => api.delete(`/spectrum/signal/${signalId}`);

export const uploadImage = (formData) => api.post('/images/upload', formData);
export const getPatientImages = (patientId) => api.get(`/patients/${patientId}/images`);
export const processImage = (data) => api.post('/images/process', data);
export const getImageUrl = (filename) => `http://localhost:5000/api/images/${filename}`;

export default api;
