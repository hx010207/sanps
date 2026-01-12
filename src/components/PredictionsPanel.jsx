import React from 'react';
import {
    Brain, TrendingUp, TrendingDown, AlertTriangle,
    CheckCircle, Clock, Zap, Eye, ArrowRight
} from 'lucide-react';

/**
 * PredictionsPanel - Shows predictive intelligence and proactive actions
 */
function PredictionsPanel({ predictions, trends, fingerprint, onActionTaken }) {
    const activePredictions = predictions?.filter(p => p.expiresAt > Date.now()) || [];

    const getPredictionIcon = (type) => {
        const icons = {
            'congestion_imminent': <AlertTriangle size={14} className="icon-error" />,
            'rtt_spike': <Clock size={14} className="icon-warning" />,
            'bandwidth_drop': <TrendingDown size={14} className="icon-warning" />,
            'stability_decline': <TrendingDown size={14} className="icon-error" />,
            'recovery_expected': <TrendingUp size={14} className="icon-success" />,
            'network_improving': <CheckCircle size={14} className="icon-success" />,
        };
        return icons[type] || <Eye size={14} />;
    };

    const getTrendIndicator = (direction) => {
        if (direction === 'increasing' || direction === 'improving') {
            return <TrendingUp size={12} className="trend-up" />;
        }
        if (direction === 'decreasing' || direction === 'declining') {
            return <TrendingDown size={12} className="trend-down" />;
        }
        return <span className="trend-stable">—</span>;
    };

    const getConfidenceColor = (confidence) => {
        if (confidence === 'high') return 'var(--color-error)';
        if (confidence === 'medium') return 'var(--color-warning)';
        return 'var(--text-muted)';
    };

    return (
        <div className="card predictions-panel">
            <div className="card-header">
                <span className="card-title">
                    <Brain size={16} />
                    Predictive Intelligence
                </span>
                <span className="ai-badge">
                    <Zap size={10} />
                    AI-Powered
                </span>
            </div>

            {/* Trend Indicators */}
            <div className="trend-grid">
                {trends && Object.entries(trends).map(([metric, data]) => (
                    <div key={metric} className="trend-item">
                        <span className="trend-metric">{metric.toUpperCase()}</span>
                        <div className="trend-indicator">
                            {getTrendIndicator(data.direction)}
                            <span className="trend-direction">{data.direction}</span>
                        </div>
                        <div className="trend-confidence">
                            <div
                                className="confidence-bar"
                                style={{ width: `${(data.confidence || 0) * 100}%` }}
                            />
                        </div>
                    </div>
                ))}
            </div>

            {/* Active Predictions */}
            <div className="predictions-section">
                <div className="section-header">
                    <span>Active Predictions</span>
                    <span className="prediction-count">{activePredictions.length}</span>
                </div>

                {activePredictions.length === 0 ? (
                    <div className="no-predictions">
                        <CheckCircle size={20} />
                        <span>No actionable predictions</span>
                        <span className="hint">Network conditions stable</span>
                    </div>
                ) : (
                    <div className="predictions-list">
                        {activePredictions.slice(0, 5).map((prediction) => (
                            <div
                                key={prediction.id}
                                className={`prediction-item ${prediction.confidence}`}
                            >
                                <div className="prediction-icon">
                                    {getPredictionIcon(prediction.type)}
                                </div>
                                <div className="prediction-content">
                                    <div className="prediction-message">{prediction.message}</div>
                                    <div className="prediction-meta">
                                        <span
                                            className="confidence-badge"
                                            style={{ color: getConfidenceColor(prediction.confidence) }}
                                        >
                                            {prediction.confidence} confidence
                                        </span>
                                        <span className="time-remaining">
                                            expires in {Math.round((prediction.expiresAt - Date.now()) / 1000)}s
                                        </span>
                                    </div>
                                </div>
                                {prediction.type.includes('congestion') && (
                                    <button
                                        className="action-btn"
                                        onClick={() => onActionTaken?.(prediction)}
                                        title="Take preventive action"
                                    >
                                        <Zap size={12} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Network Fingerprint */}
            {fingerprint && (
                <div className="fingerprint-section">
                    <div className="section-header">
                        <span>Network Fingerprint</span>
                        <span className="fingerprint-type">{fingerprint.connectionType}</span>
                    </div>

                    <div className="fingerprint-grid">
                        <div className="fp-item">
                            <span className="fp-label">Avg RTT</span>
                            <span className="fp-value">{fingerprint.avgRtt?.toFixed(0) || 0}ms</span>
                        </div>
                        <div className="fp-item">
                            <span className="fp-label">Avg Speed</span>
                            <span className="fp-value">{fingerprint.avgThroughput?.toFixed(1) || 0} Mbps</span>
                        </div>
                        <div className="fp-item">
                            <span className="fp-label">Stability</span>
                            <span className="fp-value">{fingerprint.avgStability?.toFixed(0) || 0}%</span>
                        </div>
                        <div className="fp-item">
                            <span className="fp-label">Volatility</span>
                            <span className="fp-value">{fingerprint.volatility?.toFixed(2) || 0}</span>
                        </div>
                    </div>

                    {fingerprint.commonIssues?.length > 0 && (
                        <div className="common-issues">
                            <span className="issues-label">Common Issues:</span>
                            <div className="issues-list">
                                {fingerprint.commonIssues.map((issue, i) => (
                                    <span key={i} className="issue-tag">
                                        {issue.replace('_', ' ')}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            <style>{`
        .predictions-panel {
          background: linear-gradient(135deg, rgba(17, 24, 39, 0.95) 0%, rgba(31, 41, 55, 0.95) 100%);
        }

        .ai-badge {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.5rem;
          font-weight: 700;
          padding: 3px 8px;
          background: linear-gradient(135deg, var(--color-primary) 0%, var(--color-accent) 100%);
          color: var(--bg-primary);
          border-radius: var(--radius-full);
          text-transform: uppercase;
          letter-spacing: 0.1em;
        }

        .trend-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: var(--spacing-sm);
          padding: var(--spacing-md) 0;
          border-bottom: 1px solid var(--border-primary);
        }

        .trend-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }

        .trend-metric {
          font-size: 0.5rem;
          color: var(--text-muted);
          letter-spacing: 0.1em;
        }

        .trend-indicator {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .trend-direction {
          font-size: 0.625rem;
          color: var(--text-secondary);
          text-transform: capitalize;
        }

        .trend-up { color: var(--color-success); }
        .trend-down { color: var(--color-error); }
        .trend-stable { color: var(--text-muted); }

        .trend-confidence {
          width: 100%;
          height: 2px;
          background: var(--bg-tertiary);
          border-radius: 1px;
          overflow: hidden;
        }

        .confidence-bar {
          height: 100%;
          background: var(--color-primary);
          transition: width 0.3s;
        }

        .predictions-section {
          padding: var(--spacing-md) 0;
        }

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-secondary);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: var(--spacing-sm);
        }

        .prediction-count {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 20px;
          height: 20px;
          background: var(--color-primary);
          color: var(--bg-primary);
          border-radius: 50%;
          font-size: 0.625rem;
          font-weight: 700;
        }

        .no-predictions {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: var(--spacing-lg);
          color: var(--text-muted);
          gap: var(--spacing-xs);
        }

        .no-predictions svg {
          color: var(--color-success);
          opacity: 0.5;
        }

        .no-predictions .hint {
          font-size: 0.625rem;
          opacity: 0.6;
        }

        .predictions-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-sm);
        }

        .prediction-item {
          display: flex;
          align-items: flex-start;
          gap: var(--spacing-sm);
          padding: var(--spacing-sm);
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          border-left: 3px solid var(--text-muted);
        }

        .prediction-item.high { border-left-color: var(--color-error); }
        .prediction-item.medium { border-left-color: var(--color-warning); }
        .prediction-item.low { border-left-color: var(--text-muted); }

        .prediction-icon {
          padding: 4px;
          background: var(--bg-secondary);
          border-radius: var(--radius-sm);
        }

        .icon-error { color: var(--color-error); }
        .icon-warning { color: var(--color-warning); }
        .icon-success { color: var(--color-success); }

        .prediction-content {
          flex: 1;
          min-width: 0;
        }

        .prediction-message {
          font-size: 0.75rem;
          color: var(--text-primary);
          line-height: 1.4;
        }

        .prediction-meta {
          display: flex;
          gap: var(--spacing-sm);
          margin-top: 4px;
        }

        .confidence-badge,
        .time-remaining {
          font-size: 0.5rem;
          text-transform: uppercase;
        }

        .time-remaining {
          color: var(--text-muted);
        }

        .action-btn {
          padding: 6px;
          background: var(--color-primary);
          border: none;
          border-radius: var(--radius-sm);
          color: var(--bg-primary);
          cursor: pointer;
          transition: transform 0.2s;
        }

        .action-btn:hover {
          transform: scale(1.1);
        }

        .fingerprint-section {
          padding-top: var(--spacing-md);
          border-top: 1px solid var(--border-primary);
        }

        .fingerprint-type {
          font-size: 0.625rem;
          padding: 2px 6px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-sm);
          color: var(--color-primary);
          text-transform: capitalize;
        }

        .fingerprint-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: var(--spacing-sm);
          margin-top: var(--spacing-sm);
        }

        .fp-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }

        .fp-label {
          font-size: 0.5rem;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .fp-value {
          font-family: var(--font-mono);
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .common-issues {
          margin-top: var(--spacing-sm);
          padding-top: var(--spacing-sm);
          border-top: 1px dashed var(--border-primary);
        }

        .issues-label {
          font-size: 0.625rem;
          color: var(--text-muted);
        }

        .issues-list {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          margin-top: 4px;
        }

        .issue-tag {
          font-size: 0.5rem;
          padding: 2px 6px;
          background: rgba(239, 68, 68, 0.1);
          color: var(--color-error);
          border-radius: var(--radius-sm);
          text-transform: capitalize;
        }
      `}</style>
        </div>
    );
}

export default PredictionsPanel;
