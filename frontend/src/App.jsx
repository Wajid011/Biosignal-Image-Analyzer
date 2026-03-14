import React from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { Activity, Database, Image as ImageIcon, BarChart2, FileText } from 'lucide-react';
import DataManagement from './components/DataManagement/DataManagement';
import HealthAnalysis from './components/Analysis/HealthAnalysis';
import SpectrumAnalysis from './components/Spectrum/SpectrumAnalysis';
import ImageProcessing from './components/Imaging/ImageProcessing';
import DataVisualization from './components/Visualization/DataVisualization';

function Sidebar() {
    const location = useLocation();
    const links = [
        { to: '/', label: 'Data Management', icon: <Database size={20} /> },
        { to: '/visualization', label: 'Patient Report', icon: <FileText size={20} /> },
        { to: '/analysis', label: 'Health Analysis', icon: <Activity size={20} /> },
        { to: '/spectrum', label: 'Signal Analysis', icon: <BarChart2 size={20} /> },
        { to: '/imaging', label: 'Image Processing', icon: <ImageIcon size={20} /> },
    ];

    return (
        <div className="sidebar">
            <div style={{ padding: '1rem', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: 32, height: 32, background: 'var(--primary-color)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                    HC
                </div>
                <span style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>HealthData</span>
            </div>
            <nav>
                {links.map((link) => (
                    <NavLink
                        key={link.to}
                        to={link.to}
                        className={`nav-item ${location.pathname === link.to ? 'active' : ''}`}
                    >
                        {link.icon}
                        {link.label}
                    </NavLink>
                ))}
            </nav>
            <div style={{ marginTop: 'auto', padding: '1rem', borderTop: '1px solid var(--border-color)' }}>
                <small className="text-muted">User: Guest</small>
            </div>
        </div>
    );
}

function App() {
    return (
        <Router>
            <div className="layout-container">
                <Sidebar />
                <main className="main-content">
                    <Routes>
                        <Route path="/" element={<DataManagement />} />
                        <Route path="/visualization" element={<DataVisualization />} />
                        <Route path="/analysis" element={<HealthAnalysis />} />
                        <Route path="/spectrum" element={<SpectrumAnalysis />} />
                        <Route path="/imaging" element={<ImageProcessing />} />
                    </Routes>
                </main>
            </div>
        </Router>
    );
}

export default App;
