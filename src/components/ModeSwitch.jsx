import React from 'react';
import {
    ToggleLeft, ToggleRight, Wifi, Network,
    Gauge, Clock, AlertTriangle, Zap
} from 'lucide-react';

/**
 * ModeSwitch - Toggle between Real and Simulation modes
 */
function ModeSwitch({
    mode,
    onModeChange,
    isRunning,
    onInjectCondition,
}) {
    const isRealMode = mode === 'real';

    const handleModeToggle = () => {
        onModeChange(isRealMode ? 'simulation' : 'real');
    };

    return (
        <div className="card mode-switch">
            <div className="card-header">
                <span className="card-title">
                    <Zap size={16} />
                    Operating Mode
                </span>
            </div>

            <div className="mode-toggle-container">
                <button
                    className={`mode-option ${!isRealMode ? 'active' : ''}`}
                    onClick={() => onModeChange('simulation')}
                    disabled={isRunning}
                >
                    <Network size={20} />
                    <span className="mode-name">Simulation</span>
                    <span className="mode-desc">Custom topology</span>
                </button>

                <div className="toggle-divider">
                    <button
                        className="toggle-btn"
                        onClick={handleModeToggle}
                        disabled={isRunning}
                    >
                        {isRealMode ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
                    </button>
                </div>

                <button
                    className={`mode-option ${isRealMode ? 'active' : ''}`}
                    onClick={() => onModeChange('real')}
                    disabled={isRunning}
                >
                    <Wifi size={20} />
                    <span className="mode-name">Real Network</span>
                    <span className="mode-desc">Device detection</span>
                </button>
            </div>

            {isRunning && (
                <div className="mode-warning">
                    <AlertTriangle size={14} />
                    Stop simulation to switch modes
                </div>
            )}

            {/* Injection Controls (Real Mode Only) */}
            {isRealMode && (
                <div className="injection-controls">
                    <div className="injection-header">
                        <span className="injection-title">Test Conditions</span>
                        <span className="injection-hint">Inject artificial network states</span>
                    </div>

                    <div className="injection-grid">
                        <button
                            className="inject-btn"
                            onClick={() => onInjectCondition({ type: 'bandwidth', value: 1 })}
                            title="Simulate 1 Mbps bandwidth"
                        >
                            <Gauge size={16} />
                            <span>Low BW</span>
                        </button>

                        <button
                            className="inject-btn"
                            onClick={() => onInjectCondition({ type: 'latency', value: 500 })}
                            title="Simulate 500ms latency"
                        >
                            <Clock size={16} />
                            <span>High RTT</span>
                        </button>

                        <button
                            className="inject-btn"
                            onClick={() => onInjectCondition({ type: 'loss', value: 10 })}
                            title="Simulate 10% packet loss"
                        >
                            <AlertTriangle size={16} />
                            <span>Pkt Loss</span>
                        </button>

                        <button
                            className="inject-btn congestion"
                            onClick={() => onInjectCondition({ type: 'congestion' })}
                            title="Simulate severe congestion"
                        >
                            <Zap size={16} />
                            <span>Congestion</span>
                        </button>
                    </div>
                </div>
            )}

            <style>{`
        .mode-switch {
          background: linear-gradient(135deg, rgba(17, 24, 39, 0.95) 0%, rgba(31, 41, 55, 0.95) 100%);
        }

        .mode-toggle-container {
          display: flex;
          align-items: stretch;
          gap: var(--spacing-sm);
          margin-bottom: var(--spacing-md);
        }

        .mode-option {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--spacing-xs);
          padding: var(--spacing-md);
          background: var(--bg-tertiary);
          border: 2px solid var(--border-primary);
          border-radius: var(--radius-lg);
          cursor: pointer;
          transition: all 0.2s;
        }

        .mode-option:hover:not(:disabled) {
          border-color: var(--color-primary);
        }

        .mode-option.active {
          background: rgba(0, 212, 255, 0.1);
          border-color: var(--color-primary);
        }

        .mode-option:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .mode-option svg {
          color: var(--color-primary);
        }

        .mode-name {
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .mode-desc {
          font-size: 0.625rem;
          color: var(--text-muted);
        }

        .toggle-divider {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .toggle-btn {
          background: none;
          border: none;
          color: var(--color-primary);
          cursor: pointer;
          padding: var(--spacing-xs);
          transition: transform 0.2s;
        }

        .toggle-btn:hover:not(:disabled) {
          transform: scale(1.1);
        }

        .toggle-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .mode-warning {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
          padding: var(--spacing-sm);
          background: rgba(245, 158, 11, 0.1);
          border-radius: var(--radius-md);
          font-size: 0.75rem;
          color: var(--color-warning);
          margin-bottom: var(--spacing-md);
        }

        .injection-controls {
          padding-top: var(--spacing-md);
          border-top: 1px solid var(--border-primary);
        }

        .injection-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: var(--spacing-sm);
        }

        .injection-title {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-secondary);
          text-transform: uppercase;
        }

        .injection-hint {
          font-size: 0.625rem;
          color: var(--text-muted);
        }

        .injection-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: var(--spacing-xs);
        }

        .inject-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: var(--spacing-sm);
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          cursor: pointer;
          transition: all 0.2s;
          color: var(--text-secondary);
        }

        .inject-btn:hover {
          background: var(--bg-secondary);
          border-color: var(--color-warning);
          color: var(--color-warning);
        }

        .inject-btn.congestion:hover {
          border-color: var(--color-error);
          color: var(--color-error);
        }

        .inject-btn span {
          font-size: 0.625rem;
          font-weight: 500;
        }
      `}</style>
        </div>
    );
}

export default ModeSwitch;
