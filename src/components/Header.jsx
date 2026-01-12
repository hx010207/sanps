import React from 'react';
import { Activity, Zap, Clock } from 'lucide-react';

function Header({ simulationState, time, activeScenario, mode = 'simulation' }) {
  const formatTime = (ms) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusClass = () => {
    switch (simulationState) {
      case 'running': return 'status-running';
      case 'paused': return 'status-paused';
      default: return 'status-idle';
    }
  };

  const getStatusText = () => {
    switch (simulationState) {
      case 'running': return 'Running';
      case 'paused': return 'Paused';
      default: return 'Idle';
    }
  };

  return (
    <header className="app-header">
      <div className="header-brand">
        <div className="header-logo">
          <Zap size={28} className="logo-icon" />
        </div>
        <div className="header-title">
          <h1>SNAPS</h1>
          <p className="header-subtitle">Self-Adjusting Network Protocol Simulator</p>
        </div>
      </div>

      <div className="header-stats">
        <div className="header-stat">
          <Clock size={16} />
          <span className="stat-label">Time:</span>
          <span className="stat-value">{formatTime(time)}</span>
        </div>

        {activeScenario && (
          <div className="header-stat scenario-active">
            <Activity size={16} />
            <span className="stat-label">Scenario:</span>
            <span className="stat-value">{activeScenario.replace('-', ' ')}</span>
          </div>
        )}
      </div>

      <div className="header-mode">
        <span className={`mode-badge ${mode}`}>
          {mode === 'real' ? '🔴 LIVE NETWORK' : '🔵 SIMULATION'}
        </span>
      </div>

      <div className="header-status">
        <div className={`status-indicator ${getStatusClass()}`}>
          {getStatusText()}
        </div>
      </div>

      <style>{`
        .header-brand {
          display: flex;
          align-items: center;
          gap: var(--spacing-md);
        }

        .header-logo {
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--gradient-primary);
          border-radius: var(--radius-lg);
          animation: glow 3s ease infinite;
        }

        .logo-icon {
          color: var(--bg-primary);
        }

        .header-title h1 {
          font-size: 1.5rem;
          font-weight: 800;
          margin: 0;
          background: var(--gradient-primary);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          letter-spacing: 0.1em;
        }

        .header-subtitle {
          font-size: 0.75rem;
          color: var(--text-muted);
          margin: 0;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .header-stats {
          display: flex;
          gap: var(--spacing-xl);
        }

        .header-stat {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
          padding: var(--spacing-sm) var(--spacing-md);
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
        }

        .header-stat svg {
          color: var(--color-primary);
        }

        .stat-label {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .stat-value {
          font-family: var(--font-mono);
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .scenario-active {
          background: rgba(168, 85, 247, 0.2);
          border: 1px solid var(--color-accent);
        }

        .scenario-active svg {
          color: var(--color-accent);
        }

        .header-status {
          display: flex;
          align-items: center;
        }

        .header-mode {
          display: flex;
          align-items: center;
        }

        .mode-badge {
          font-size: 0.625rem;
          font-weight: 700;
          padding: 6px 12px;
          border-radius: var(--radius-full);
          text-transform: uppercase;
          letter-spacing: 0.1em;
        }

        .mode-badge.real {
          background: rgba(239, 68, 68, 0.15);
          color: #ef4444;
          border: 1px solid rgba(239, 68, 68, 0.3);
          animation: pulse-red 2s ease infinite;
        }

        .mode-badge.simulation {
          background: rgba(59, 130, 246, 0.15);
          color: #3b82f6;
          border: 1px solid rgba(59, 130, 246, 0.3);
        }

        @keyframes pulse-red {
          0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
          50% { box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
        }

        @keyframes glow {
          0%, 100% { box-shadow: 0 0 10px var(--color-primary-glow); }
          50% { box-shadow: 0 0 25px var(--color-primary-glow); }
        }
      `}</style>
    </header>
  );
}

export default Header;
