import React, { useState, useEffect, useRef } from 'react';
import { getPatients, getMetrics, filterData, getCorrelation, getCorrelationMatrix } from '../../api';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import { Line, Scatter } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

// Jet colormap function
const getJetColor = (value) => {
    // Normalize value to 0-1 range (assuming correlation is -1 to 1)
    const normalized = (value + 1) / 2;

    let r, g, b;
    if (normalized < 0.125) {
        r = 0;
        g = 0;
        b = 0.5 + normalized * 4;
    } else if (normalized < 0.375) {
        r = 0;
        g = (normalized - 0.125) * 4;
        b = 1;
    } else if (normalized < 0.625) {
        r = (normalized - 0.375) * 4;
        g = 1;
        b = 1 - (normalized - 0.375) * 4;
    } else if (normalized < 0.875) {
        r = 1;
        g = 1 - (normalized - 0.625) * 4;
        b = 0;
    } else {
        r = 1 - (normalized - 0.875) * 4;
        g = 0;
        b = 0;
    }

    return `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
};

// Heatmap Canvas Component
const HeatmapCanvas = ({ data }) => {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (!canvasRef.current || !data) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const { matrix, labels } = data;

        const cellSize = 60;
        const labelWidth = 120;
        const labelHeight = 30;
        const padding = 10;

        canvas.width = labelWidth + matrix[0].length * cellSize + padding * 2;
        canvas.height = labelHeight + matrix.length * cellSize + padding * 2;

        // Clear canvas
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw cells
        matrix.forEach((row, i) => {
            row.forEach((value, j) => {
                const x = labelWidth + j * cellSize + padding;
                const y = labelHeight + i * cellSize + padding;

                // Fill cell with jet color
                ctx.fillStyle = getJetColor(value);
                ctx.fillRect(x, y, cellSize, cellSize);

                // Draw cell border
                ctx.strokeStyle = '#334155';
                ctx.lineWidth = 1;
                ctx.strokeRect(x, y, cellSize, cellSize);

                // Draw value text
                ctx.fillStyle = Math.abs(value) > 0.5 ? '#ffffff' : '#000000';
                ctx.font = 'bold 12px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(value.toFixed(2), x + cellSize / 2, y + cellSize / 2);
            });
        });

        // Draw row labels
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        labels.forEach((label, i) => {
            const y = labelHeight + i * cellSize + cellSize / 2 + padding;
            ctx.fillText(label, labelWidth - 5, y);
        });

        // Draw column labels
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        labels.forEach((label, j) => {
            const x = labelWidth + j * cellSize + cellSize / 2 + padding;
            ctx.save();
            ctx.translate(x, labelHeight - 5);
            ctx.rotate(-Math.PI / 4);
            ctx.fillText(label, 0, 0);
            ctx.restore();
        });

        // Draw colorbar
        const colorbarWidth = 20;
        const colorbarHeight = matrix.length * cellSize;
        const colorbarX = canvas.width - colorbarWidth - padding * 3;
        const colorbarY = labelHeight + padding;

        for (let i = 0; i < colorbarHeight; i++) {
            const value = 1 - (i / colorbarHeight) * 2; // -1 to 1
            ctx.fillStyle = getJetColor(value);
            ctx.fillRect(colorbarX, colorbarY + i, colorbarWidth, 1);
        }

        // Colorbar border
        ctx.strokeStyle = '#334155';
        ctx.strokeRect(colorbarX, colorbarY, colorbarWidth, colorbarHeight);

        // Colorbar labels
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('1.0', colorbarX + colorbarWidth + 5, colorbarY);
        ctx.fillText('0.0', colorbarX + colorbarWidth + 5, colorbarY + colorbarHeight / 2);
        ctx.fillText('-1.0', colorbarX + colorbarWidth + 5, colorbarY + colorbarHeight);

    }, [data]);

    return (
        <div style={{ overflowX: 'auto', padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: 8 }}>
            <canvas ref={canvasRef} style={{ display: 'block' }} />
        </div>
    );
};

const HealthAnalysis = () => {
    const [patients, setPatients] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState('');

    // Filtering State
    const [filterMetric, setFilterMetric] = useState('Heart Rate');
    const [windowSize, setWindowSize] = useState(3);
    const [filterResult, setFilterResult] = useState(null);

    // Correlation State
    const [corrMetric1, setCorrMetric1] = useState('Heart Rate');
    const [corrMetric2, setCorrMetric2] = useState('Blood Pressure');
    const [corrResult, setCorrResult] = useState(null);

    useEffect(() => {
        getPatients().then(res => setPatients(res.data));
    }, []);

    const [saveFilter, setSaveFilter] = useState(false);

    const runFilter = async () => {
        if (!selectedPatient) return;
        try {
            const res = await filterData({
                patient_id: selectedPatient,
                metric_type: filterMetric,
                method: 'moving_average',
                window_size: windowSize,
                save: saveFilter
            });
            setFilterResult(res.data);
            if (saveFilter) alert('Filtered data saved as new metrics.');
        } catch (err) {
            alert('Error filtering data. Ensure metrics exist for this patient.');
        }
    };


    const [saveCorrelation, setSaveCorrelation] = useState(false);

    // Heatmap State
    const [heatmapData, setHeatmapData] = useState(null);

    const runCorrelation = async () => {
        if (!selectedPatient) return;
        try {
            const res = await getCorrelation({
                patient_id: selectedPatient,
                metric1: corrMetric1,
                metric2: corrMetric2,
                save: saveCorrelation
            });
            setCorrResult(res.data);
            if (saveCorrelation) alert('Correlation result saved to database.');
        } catch (err) {
            alert('Correlation failed. Ensure data alignment.');
        }
    };

    const runHeatmap = async () => {
        if (!selectedPatient) return;
        try {
            const res = await getCorrelationMatrix({ patient_id: selectedPatient });
            setHeatmapData(res.data);
        } catch (err) {
            alert('Heatmap generation failed. Need at least 2 metric types.');
        }
    };

    return (
        <div className="fade-in">
            <h1>Health Analysis</h1>

            <div className="card" style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1rem' }}>
                    <label>Select Patient:</label>
                    <select className="input" style={{ width: 200 }} onChange={e => setSelectedPatient(e.target.value)} value={selectedPatient}>
                        <option value="">-- Select --</option>
                        {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                {/* Filtering Section */}
                <div className="card">
                    <h3>Signal Filtering (Moving Average)</h3>
                    <div className="grid grid-cols-2 gap-4" style={{ marginBottom: '1rem' }}>
                        <select className="input" value={filterMetric} onChange={e => setFilterMetric(e.target.value)}>
                            <option>Heart Rate</option>
                            <option>Blood Pressure</option>
                            <option>Body Temperature</option>
                            <option>Oxygen Saturation</option>
                        </select>
                        <input
                            type="number"
                            className="input"
                            value={windowSize}
                            onChange={e => setWindowSize(e.target.value)}
                            placeholder="Window Size"
                        />
                    </div>
                    <div style={{ marginBottom: '1rem' }}>
                        <label>
                            <input type="checkbox" checked={saveFilter} onChange={e => setSaveFilter(e.target.checked)} /> Save Filtered Data to DB
                        </label>
                    </div>
                    <button className="btn btn-primary" onClick={runFilter} disabled={!selectedPatient}>Apply Filter</button>

                    {filterResult && (
                        <div style={{ marginTop: '1rem', height: 300 }}>
                            <Line
                                data={{
                                    labels: filterResult.timestamps.map(t => new Date(t).toLocaleTimeString()),
                                    datasets: [
                                        {
                                            label: 'Original',
                                            data: filterResult.original,
                                            borderColor: '#94a3b8',
                                            tension: 0.1
                                        },
                                        {
                                            label: 'Filtered',
                                            data: filterResult.filtered,
                                            borderColor: '#0d9488',
                                            borderWidth: 2,
                                            tension: 0.4
                                        }
                                    ]
                                }}
                                options={{ responsive: true, maintainAspectRatio: false }}
                            />
                        </div>
                    )}
                </div>

                {/* Correlation Section */}
                <div className="card">
                    <h3>Correlation Analysis</h3>
                    <div className="grid grid-cols-2 gap-4" style={{ marginBottom: '1rem' }}>
                        <select className="input" value={corrMetric1} onChange={e => setCorrMetric1(e.target.value)}>
                            <option>Heart Rate</option>
                            <option>Blood Pressure</option>
                        </select>
                        <select className="input" value={corrMetric2} onChange={e => setCorrMetric2(e.target.value)}>
                            <option>Blood Pressure</option>
                            <option>Body Temperature</option>
                            <option>Oxygen Saturation</option>
                        </select>
                    </div>
                    <div style={{ marginBottom: '1rem' }}>
                        <label>
                            <input type="checkbox" checked={saveCorrelation} onChange={e => setSaveCorrelation(e.target.checked)} /> Save Result to DB
                        </label>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button className="btn btn-primary" onClick={runCorrelation} disabled={!selectedPatient}>Compute Correlation</button>
                        <button className="btn btn-secondary" onClick={runHeatmap} disabled={!selectedPatient}>Show Heatmap</button>
                    </div>

                    {corrResult && (
                        <div style={{ marginTop: '1rem' }}>
                            <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: 8, marginBottom: '1rem', textAlign: 'center' }}>
                                <span className="text-muted">Coefficient: </span>
                                <strong style={{ fontSize: '1.2rem', color: corrResult.correlation_coefficient > 0.7 ? '#10b981' : '#facc15' }}>
                                    {corrResult.correlation_coefficient.toFixed(3)}
                                </strong>
                            </div>

                            {/* Dual Graph Layout */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                                {/* Scatter Plot */}
                                <div>
                                    <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', color: '#94a3b8' }}>Scatter Plot</h4>
                                    <div style={{ height: 250 }}>
                                        <Scatter
                                            data={{
                                                datasets: [{
                                                    label: `${corrMetric1} vs ${corrMetric2}`,
                                                    data: corrResult.scatter_data,
                                                    backgroundColor: '#ef4444'
                                                }]
                                            }}
                                            options={{
                                                responsive: true,
                                                maintainAspectRatio: false,
                                                scales: {
                                                    x: { title: { display: true, text: corrMetric1 } },
                                                    y: { title: { display: true, text: corrMetric2 } }
                                                }
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Line Chart */}
                                <div>
                                    <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem', color: '#94a3b8' }}>Time Series</h4>
                                    <div style={{ height: 250 }}>
                                        <Line
                                            data={{
                                                labels: corrResult.timestamps?.map(t => new Date(t).toLocaleTimeString()) ||
                                                    Array.from({ length: corrResult.scatter_data.length }, (_, i) => i + 1),
                                                datasets: [
                                                    {
                                                        label: corrMetric1,
                                                        data: corrResult.scatter_data.map(d => d.x),
                                                        borderColor: '#94a3b8',
                                                        tension: 0.1
                                                    },
                                                    {
                                                        label: corrMetric2,
                                                        data: corrResult.scatter_data.map(d => d.y),
                                                        borderColor: '#0d9488',
                                                        borderWidth: 2,
                                                        tension: 0.4
                                                    }
                                                ]
                                            }}
                                            options={{ responsive: true, maintainAspectRatio: false }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {heatmapData && (
                        <div style={{ marginTop: '2rem' }}>
                            <h4>Correlation Matrix Heatmap</h4>
                            <HeatmapCanvas data={heatmapData} />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default HealthAnalysis;
