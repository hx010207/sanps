import React, { useState } from 'react';
import {
    Play, Pause, RotateCcw, Settings, Network,
    Gauge, AlertTriangle, Zap, Layers, Activity
} from 'lucide-react';

function ControlPanel({
    simulationState,
    selectedTopology,
    trafficSources,
    selectedLink,
    graph,
    onStart,
    onPause,
    onReset,
    onTopologyChange,
    onTrafficRateChange,
    onLinkFail,
    onLinkRestore,
    onLinkPropertyChange,
    onRunScenario,
}) {
    const [trafficRate, setTrafficRate] = useState(trafficSources?.[0]?.rate || 10);
    const isRunning = simulationState === 'running';

    const handleTrafficChange = (e) => {
        const rate = parseInt(e.target.value, 10);
        setTrafficRate(rate);
        onTrafficRateChange(rate);
    };

    const selectedLinkData = selectedLink
        ? graph.links.find(l => l.id === selectedLink)
        : null;

    return (
        <div className="control-panel">
            {/* Simulation Controls */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">
                        <Settings size={16} />
                        Simulation Controls
                    </span>
                </div>

                <div className="control-buttons">
                    {!isRunning ? (
                        <button className="btn btn-primary btn-lg" onClick={onStart}>
                            <Play size={18} />
                            Start Simulation
                        </button>
                    ) : (
                        <button className="btn btn-secondary btn-lg" onClick={onPause}>
                            <Pause size={18} />
                            Pause
                        </button>
                    )}

                    <button className="btn btn-danger" onClick={onReset}>
                        <RotateCcw size={16} />
                        Reset
                    </button>
                </div>
            </div>

            {/* Topology Selection */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">
                        <Network size={16} />
                        Network Topology
                    </span>
                </div>

                <div className="topology-grid">
                    {['mesh', 'star', 'ring', 'tree', 'complex'].map((topo) => (
                        <button
                            key={topo}
                            className={`topology-btn ${selectedTopology === topo ? 'active' : ''}`}
                            onClick={() => onTopologyChange(topo)}
                        >
                            <Layers size={16} />
                            {topo.charAt(0).toUpperCase() + topo.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {/* Traffic Control */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">
                        <Gauge size={16} />
                        Traffic Control
                    </span>
                </div>

                <div className="slider-container">
                    <div className="slider-header">
                        <span className="form-label">Packet Rate</span>
                        <span className="slider-value">{trafficRate} pkt/s</span>
                    </div>
                    <input
                        type="range"
                        className="slider"
                        min="1"
                        max="100"
                        value={trafficRate}
                        onChange={handleTrafficChange}
                    />
                </div>
            </div>

            {/* Scenarios */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">
                        <AlertTriangle size={16} />
                        Test Scenarios
                    </span>
                </div>

                <div className="scenario-list">
                    <button
                        className="scenario-btn"
                        onClick={() => onRunScenario('congestion-storm')}
                    >
                        <div className="scenario-icon congestion">
                            <Activity size={18} />
                        </div>
                        <div className="scenario-info">
                            <span className="scenario-name">Congestion Storm</span>
                            <span className="scenario-desc">Rapidly increasing traffic load</span>
                        </div>
                    </button>

                    <button
                        className="scenario-btn"
                        onClick={() => onRunScenario('network-partition')}
                    >
                        <div className="scenario-icon partition">
                            <Zap size={18} />
                        </div>
                        <div className="scenario-info">
                            <span className="scenario-name">Network Partition</span>
                            <span className="scenario-desc">Random link failures</span>
                        </div>
                    </button>

                    <button
                        className="scenario-btn"
                        onClick={() => onRunScenario('peak-traffic')}
                    >
                        <div className="scenario-icon peak">
                            <Gauge size={18} />
                        </div>
                        <div className="scenario-info">
                            <span className="scenario-name">Peak Traffic Hour</span>
                            <span className="scenario-desc">Traffic surge simulation</span>
                        </div>
                    </button>
                </div>
            </div>

            {/* Selected Link Properties */}
            {selectedLinkData && (
                <div className="card animate-fade-in">
                    <div className="card-header">
                        <span className="card-title">
                            <Settings size={16} />
                            Link Properties
                        </span>
                    </div>

                    <div className="link-props">
                        <div className="prop-item">
                            <span className="prop-label">Status</span>
                            <span className={`prop-value status-${selectedLinkData.status}`}>
                                {selectedLinkData.status}
                            </span>
                        </div>

                        <div className="slider-container">
                            <div className="slider-header">
                                <span className="form-label">Bandwidth</span>
                                <span className="slider-value">{selectedLinkData.bandwidth} Mbps</span>
                            </div>
                            <input
                                type="range"
                                className="slider"
                                min="10"
                                max="500"
                                value={selectedLinkData.bandwidth}
                                onChange={(e) => onLinkPropertyChange(selectedLink, 'bandwidth', parseInt(e.target.value))}
                            />
                        </div>

                        <div className="slider-container">
                            <div className="slider-header">
                                <span className="form-label">Base Latency</span>
                                <span className="slider-value">{selectedLinkData.latency} ms</span>
                            </div>
                            <input
                                type="range"
                                className="slider"
                                min="1"
                                max="100"
                                value={selectedLinkData.latency}
                                onChange={(e) => onLinkPropertyChange(selectedLink, 'latency', parseInt(e.target.value))}
                            />
                        </div>

                        <div className="slider-container">
                            <div className="slider-header">
                                <span className="form-label">Packet Loss</span>
                                <span className="slider-value">{selectedLinkData.packetLoss.toFixed(1)}%</span>
                            </div>
                            <input
                                type="range"
                                className="slider"
                                min="0"
                                max="50"
                                step="0.5"
                                value={selectedLinkData.packetLoss}
                                onChange={(e) => onLinkPropertyChange(selectedLink, 'packetLoss', parseFloat(e.target.value))}
                            />
                        </div>

                        <div className="link-actions">
                            {selectedLinkData.status === 'failed' ? (
                                <button
                                    className="btn btn-success"
                                    onClick={() => onLinkRestore(selectedLink)}
                                >
                                    Restore Link
                                </button>
                            ) : (
                                <button
                                    className="btn btn-danger"
                                    onClick={() => onLinkFail(selectedLink)}
                                >
                                    Fail Link
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <style>{`
        .control-panel {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-md);
        }

        .control-buttons {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-sm);
        }

        .btn-lg {
          padding: var(--spacing-md) var(--spacing-lg);
          font-size: 1rem;
        }

        .topology-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: var(--spacing-sm);
        }

        .topology-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: var(--spacing-sm);
          padding: var(--spacing-sm) var(--spacing-md);
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          cursor: pointer;
          font-size: 0.75rem;
          font-weight: 500;
          text-transform: uppercase;
          transition: all var(--transition-fast);
        }

        .topology-btn:hover {
          background: var(--bg-secondary);
          border-color: var(--color-primary);
          color: var(--text-primary);
        }

        .topology-btn.active {
          background: rgba(0, 212, 255, 0.1);
          border-color: var(--color-primary);
          color: var(--color-primary);
        }

        .topology-btn:last-child {
          grid-column: 1 / -1;
        }

        .scenario-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-sm);
        }

        .scenario-btn {
          display: flex;
          align-items: center;
          gap: var(--spacing-md);
          width: 100%;
          padding: var(--spacing-md);
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          cursor: pointer;
          text-align: left;
          transition: all var(--transition-fast);
        }

        .scenario-btn:hover {
          background: var(--bg-secondary);
          border-color: var(--color-primary);
          transform: translateX(4px);
        }

        .scenario-icon {
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: var(--radius-md);
        }

        .scenario-icon.congestion {
          background: rgba(239, 68, 68, 0.2);
          color: var(--color-error);
        }

        .scenario-icon.partition {
          background: rgba(245, 158, 11, 0.2);
          color: var(--color-warning);
        }

        .scenario-icon.peak {
          background: rgba(168, 85, 247, 0.2);
          color: var(--color-accent);
        }

        .scenario-info {
          display: flex;
          flex-direction: column;
        }

        .scenario-name {
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .scenario-desc {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .link-props {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-md);
        }

        .prop-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .prop-label {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .prop-value {
          font-family: var(--font-mono);
          font-size: 0.875rem;
          font-weight: 600;
          padding: var(--spacing-xs) var(--spacing-sm);
          border-radius: var(--radius-sm);
        }

        .prop-value.status-active {
          background: rgba(34, 197, 94, 0.2);
          color: var(--color-success);
        }

        .prop-value.status-congested {
          background: rgba(245, 158, 11, 0.2);
          color: var(--color-warning);
        }

        .prop-value.status-failed {
          background: rgba(239, 68, 68, 0.2);
          color: var(--color-error);
        }

        .prop-value.status-degraded {
          background: rgba(234, 179, 8, 0.2);
          color: var(--color-warning);
        }

        .link-actions {
          padding-top: var(--spacing-sm);
          border-top: 1px solid var(--border-primary);
        }

        .link-actions .btn {
          width: 100%;
        }
      `}</style>
        </div>
    );
}

export default ControlPanel;
