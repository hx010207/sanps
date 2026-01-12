import React, { useMemo } from 'react';
import {
  Wifi, WifiOff, Signal, Activity,
  Clock, TrendingUp, AlertCircle, CheckCircle,
  Gauge, Zap, Radio
} from 'lucide-react';

/**
 * RealNetworkStatus - Enhanced with proper signal classification
 * Fixes the Unknown/Excellent conflict from before
 */
function RealNetworkStatus({ condition, capabilities }) {
  // Calculate proper signal strength based on metrics
  const signalInfo = useMemo(() => {
    if (!condition || !condition.isOnline) {
      return { strength: 'offline', label: 'Offline', color: 'var(--color-error)' };
    }

    // Calculate signal from stability and RTT
    const stability = condition.stabilityScore || 0;
    const rtt = condition.rtt || 0;

    if (stability >= 80 && rtt < 100) {
      return { strength: 'excellent', label: 'Excellent', color: 'var(--color-success)' };
    }
    if (stability >= 60 && rtt < 200) {
      return { strength: 'good', label: 'Good', color: '#4ade80' };
    }
    if (stability >= 40 && rtt < 400) {
      return { strength: 'fair', label: 'Fair', color: 'var(--color-warning)' };
    }
    if (stability >= 20) {
      return { strength: 'poor', label: 'Poor', color: '#f97316' };
    }
    return { strength: 'critical', label: 'Critical', color: 'var(--color-error)' };
  }, [condition]);

  const formatConnectionType = (type) => {
    const types = {
      'wifi': 'WiFi',
      'cellular': 'Cellular',
      'ethernet': 'Ethernet',
      'bluetooth': 'Bluetooth',
      'wimax': 'WiMAX',
      'other': 'Other',
      'none': 'None',
      'unknown': 'Network',
    };
    return types[type] || 'Network';
  };

  const formatEffectiveType = (type) => {
    const types = {
      'slow-2g': 'Slow 2G',
      '2g': '2G',
      '3g': '3G',
      '4g': '4G/LTE',
    };
    return types[type] || '4G/LTE';
  };

  const getSignalBars = () => {
    const bars = 5;
    let filled = 0;

    switch (signalInfo.strength) {
      case 'excellent': filled = 5; break;
      case 'good': filled = 4; break;
      case 'fair': filled = 3; break;
      case 'poor': filled = 2; break;
      case 'critical': filled = 1; break;
      default: filled = 0;
    }

    return Array.from({ length: bars }, (_, i) => (
      <div
        key={i}
        className={`signal-bar ${i < filled ? 'filled' : ''}`}
        style={{
          height: `${(i + 1) * 4 + 4}px`,
          backgroundColor: i < filled ? signalInfo.color : 'var(--bg-tertiary)',
        }}
      />
    ));
  };

  if (!condition) {
    return (
      <div className="card network-status-card loading">
        <div className="loading-content">
          <Radio size={24} className="loading-icon" />
          <span>Detecting Network...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="card network-status-card">
      {/* Header with Online Badge */}
      <div className="status-header">
        <div className="status-title">
          <Wifi size={18} className="wifi-icon" />
          <span>Live Network Status</span>
        </div>
        <div className={`online-indicator ${condition.isOnline ? 'online' : 'offline'}`}>
          <span className="indicator-dot" />
          {condition.isOnline ? 'ONLINE' : 'OFFLINE'}
        </div>
      </div>

      {/* Signal Overview */}
      <div className="signal-overview">
        <div className="signal-visual">
          <div className="signal-bars">
            {getSignalBars()}
          </div>
          <div className="signal-info">
            <span className="signal-strength" style={{ color: signalInfo.color }}>
              {signalInfo.label}
            </span>
            <span className="connection-type">
              {formatEffectiveType(condition.effectiveType)}
            </span>
          </div>
        </div>

        <div className="stability-gauge">
          <svg viewBox="0 0 120 60" className="gauge-svg">
            {/* Background arc */}
            <path
              d="M 10 55 A 50 50 0 0 1 110 55"
              fill="none"
              stroke="var(--bg-tertiary)"
              strokeWidth="8"
              strokeLinecap="round"
            />
            {/* Filled arc */}
            <path
              d="M 10 55 A 50 50 0 0 1 110 55"
              fill="none"
              stroke={signalInfo.color}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${(condition.stabilityScore / 100) * 157} 157`}
              className="gauge-fill"
            />
            {/* Value text */}
            <text x="60" y="45" textAnchor="middle" className="gauge-value">
              {condition.stabilityScore?.toFixed(0) || 0}%
            </text>
            <text x="60" y="58" textAnchor="middle" className="gauge-label">
              Stability
            </text>
          </svg>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="metrics-grid">
        <div className="metric-box">
          <div className="metric-icon">
            <Clock size={14} />
          </div>
          <div className="metric-info">
            <span className="metric-value">{condition.rtt?.toFixed(0) || 0}</span>
            <span className="metric-unit">ms</span>
          </div>
          <span className="metric-label">RTT</span>
        </div>

        <div className="metric-box">
          <div className="metric-icon">
            <Activity size={14} />
          </div>
          <div className="metric-info">
            <span className="metric-value">{condition.jitter?.toFixed(1) || 0}</span>
            <span className="metric-unit">ms</span>
          </div>
          <span className="metric-label">Jitter</span>
        </div>

        <div className="metric-box">
          <div className="metric-icon">
            <TrendingUp size={14} />
          </div>
          <div className="metric-info">
            <span className="metric-value">{condition.downlink?.toFixed(1) || 0}</span>
            <span className="metric-unit">Mbps</span>
          </div>
          <span className="metric-label">Downlink</span>
        </div>

        <div className="metric-box">
          <div className="metric-icon">
            <AlertCircle size={14} />
          </div>
          <div className="metric-info">
            <span className="metric-value">{condition.packetLoss?.toFixed(1) || 0}</span>
            <span className="metric-unit">%</span>
          </div>
          <span className="metric-label">Loss</span>
        </div>
      </div>

      {/* API Support */}
      <div className="api-support">
        <span className="api-label">Detection APIs:</span>
        <div className="api-list">
          <span className={`api-badge ${capabilities?.networkInfo ? 'active' : ''}`}>
            Network Info
          </span>
          <span className={`api-badge ${capabilities?.performanceAPI ? 'active' : ''}`}>
            Performance
          </span>
          <span className={`api-badge ${capabilities?.webRTC ? 'active' : ''}`}>
            WebRTC
          </span>
        </div>
      </div>

      <style>{`
        .network-status-card {
          background: linear-gradient(135deg, rgba(17, 24, 39, 0.98) 0%, rgba(31, 41, 55, 0.98) 100%);
          border: 1px solid rgba(0, 212, 255, 0.2);
        }

        .network-status-card.loading {
          min-height: 280px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .loading-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--spacing-md);
          color: var(--text-muted);
        }

        .loading-icon {
          animation: pulse 1.5s ease infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.4; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.1); }
        }

        .status-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: var(--spacing-md);
        }

        .status-title {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .wifi-icon {
          color: var(--color-primary);
        }

        .online-indicator {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.625rem;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: var(--radius-full);
          text-transform: uppercase;
          letter-spacing: 0.1em;
        }

        .online-indicator.online {
          background: rgba(34, 197, 94, 0.15);
          color: var(--color-success);
        }

        .online-indicator.offline {
          background: rgba(239, 68, 68, 0.15);
          color: var(--color-error);
        }

        .indicator-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: currentColor;
          animation: blink 2s ease infinite;
        }

        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }

        .signal-overview {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-md);
          background: var(--bg-tertiary);
          border-radius: var(--radius-lg);
          margin-bottom: var(--spacing-md);
        }

        .signal-visual {
          display: flex;
          align-items: center;
          gap: var(--spacing-md);
        }

        .signal-bars {
          display: flex;
          align-items: flex-end;
          gap: 3px;
          height: 24px;
        }

        .signal-bar {
          width: 6px;
          border-radius: 2px;
          transition: background-color 0.3s;
        }

        .signal-info {
          display: flex;
          flex-direction: column;
        }

        .signal-strength {
          font-size: 1.125rem;
          font-weight: 700;
        }

        .connection-type {
          font-size: 0.75rem;
          color: var(--color-primary);
          font-weight: 500;
        }

        .stability-gauge {
          width: 100px;
        }

        .gauge-svg {
          width: 100%;
          height: auto;
        }

        .gauge-fill {
          transition: stroke-dasharray 0.5s ease;
        }

        .gauge-value {
          font-family: var(--font-mono);
          font-size: 16px;
          font-weight: 700;
          fill: var(--text-primary);
        }

        .gauge-label {
          font-size: 8px;
          fill: var(--text-muted);
          text-transform: uppercase;
        }

        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: var(--spacing-sm);
          margin-bottom: var(--spacing-md);
        }

        .metric-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: var(--spacing-sm);
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          text-align: center;
        }

        .metric-icon {
          color: var(--color-primary);
          margin-bottom: 4px;
        }

        .metric-info {
          display: flex;
          align-items: baseline;
          gap: 2px;
        }

        .metric-value {
          font-family: var(--font-mono);
          font-size: 1rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .metric-unit {
          font-size: 0.625rem;
          color: var(--text-muted);
        }

        .metric-label {
          font-size: 0.5rem;
          text-transform: uppercase;
          color: var(--text-muted);
          letter-spacing: 0.1em;
        }

        .api-support {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
          padding-top: var(--spacing-md);
          border-top: 1px solid var(--border-primary);
        }

        .api-label {
          font-size: 0.625rem;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .api-list {
          display: flex;
          gap: var(--spacing-xs);
        }

        .api-badge {
          font-size: 0.5rem;
          padding: 3px 8px;
          background: rgba(107, 114, 128, 0.2);
          color: var(--text-muted);
          border-radius: var(--radius-sm);
          transition: all 0.2s;
        }

        .api-badge.active {
          background: rgba(34, 197, 94, 0.15);
          color: var(--color-success);
        }
      `}</style>
    </div>
  );
}

export default RealNetworkStatus;
