import React, { useMemo } from 'react';
import {
    Zap, TrendingUp, TrendingDown, ArrowRight,
    Shield, Clock, Activity, Award, AlertTriangle
} from 'lucide-react';

/**
 * EnhancedProtocolComparison - Three-way protocol comparison
 * SNAPS vs TCP Reno vs Static Protocol
 */
function EnhancedProtocolComparison({ comparison, networkCondition }) {
    const { protocols, improvements } = comparison || {};

    const protocolData = useMemo(() => {
        if (!protocols) return [];

        return [
            {
                id: 'snaps',
                name: 'SNAPS',
                subtitle: 'Adaptive Protocol',
                icon: <Zap size={20} />,
                color: 'var(--color-primary)',
                bgColor: 'rgba(0, 212, 255, 0.1)',
                borderColor: 'rgba(0, 212, 255, 0.4)',
                isWinner: true,
                metrics: protocols.snaps || {},
                features: ['Dynamic AIMD', 'Smart Routing', 'Predictive'],
            },
            {
                id: 'reno',
                name: 'TCP Reno',
                subtitle: 'Standard Protocol',
                icon: <Activity size={20} />,
                color: 'var(--color-accent)',
                bgColor: 'rgba(168, 85, 247, 0.1)',
                borderColor: 'rgba(168, 85, 247, 0.4)',
                isWinner: false,
                metrics: protocols.tcpReno || {},
                features: ['Basic AIMD', 'Fixed Path', 'Reactive'],
            },
            {
                id: 'static',
                name: 'Static',
                subtitle: 'No Adaptation',
                icon: <Shield size={20} />,
                color: 'var(--text-muted)',
                bgColor: 'rgba(107, 114, 128, 0.1)',
                borderColor: 'rgba(107, 114, 128, 0.4)',
                isWinner: false,
                metrics: protocols.static || {},
                features: ['Fixed Window', 'Fixed Timeout', 'No Recovery'],
            },
        ];
    }, [protocols]);

    const getStateColor = (state) => {
        const colors = {
            optimal: 'var(--color-success)',
            slow_start: 'var(--color-primary)',
            congestion_avoidance: 'var(--color-warning)',
            adjusting: 'var(--color-warning)',
            recovering: 'var(--color-primary)',
            degraded: 'var(--color-error)',
            fixed: 'var(--text-muted)',
        };
        return colors[state] || 'var(--text-muted)';
    };

    const formatMetric = (value) => {
        if (typeof value === 'number') {
            return value.toFixed(1);
        }
        return value || '0';
    };

    return (
        <div className="card enhanced-protocol-comparison">
            <div className="card-header">
                <span className="card-title">
                    <Award size={16} />
                    Protocol Comparison Engine
                </span>
                <div className="improvement-badges">
                    <span className="improvement-badge positive">
                        <TrendingUp size={12} />
                        {improvements?.throughputVsReno?.toFixed(1) || 0}% vs Reno
                    </span>
                    <span className="improvement-badge positive">
                        <TrendingUp size={12} />
                        {improvements?.throughputVsStatic?.toFixed(1) || 0}% vs Static
                    </span>
                </div>
            </div>

            <div className="comparison-grid">
                {protocolData.map((proto, index) => (
                    <React.Fragment key={proto.id}>
                        <div
                            className={`protocol-column ${proto.isWinner ? 'winner' : ''}`}
                            style={{
                                backgroundColor: proto.bgColor,
                                borderColor: proto.borderColor,
                            }}
                        >
                            {proto.isWinner && (
                                <div className="winner-badge">
                                    <Award size={12} />
                                    Best
                                </div>
                            )}

                            <div className="protocol-header" style={{ color: proto.color }}>
                                <div className="protocol-icon">{proto.icon}</div>
                                <div className="protocol-name">{proto.name}</div>
                                <div className="protocol-subtitle">{proto.subtitle}</div>
                            </div>

                            <div className="metrics-list">
                                <div className="metric-row">
                                    <span className="metric-label">Throughput</span>
                                    <span className="metric-value">
                                        {formatMetric(proto.metrics.throughput)}
                                        <span className="metric-unit">pkt/s</span>
                                    </span>
                                </div>

                                <div className="metric-row">
                                    <span className="metric-label">Latency</span>
                                    <span className="metric-value">
                                        {formatMetric(proto.metrics.effectiveLatency)}
                                        <span className="metric-unit">ms</span>
                                    </span>
                                </div>

                                <div className="metric-row">
                                    <span className="metric-label">Loss</span>
                                    <span className="metric-value">
                                        {formatMetric(proto.metrics.packetLoss)}
                                        <span className="metric-unit">%</span>
                                    </span>
                                </div>

                                <div className="metric-row">
                                    <span className="metric-label">CWND</span>
                                    <span className="metric-value">
                                        {proto.metrics.cwnd || 0}
                                    </span>
                                </div>

                                <div className="metric-row">
                                    <span className="metric-label">State</span>
                                    <span
                                        className="state-badge"
                                        style={{
                                            backgroundColor: `${getStateColor(proto.metrics.state)}20`,
                                            color: getStateColor(proto.metrics.state),
                                        }}
                                    >
                                        {proto.metrics.state?.replace('_', ' ') || 'unknown'}
                                    </span>
                                </div>
                            </div>

                            <div className="features-list">
                                {proto.features.map((feature, i) => (
                                    <span key={i} className="feature-tag">
                                        {feature}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {index < protocolData.length - 1 && (
                            <div className="comparison-arrow">
                                <ArrowRight size={16} />
                            </div>
                        )}
                    </React.Fragment>
                ))}
            </div>

            <style>{`
        .enhanced-protocol-comparison .card-header {
          flex-wrap: wrap;
          gap: var(--spacing-sm);
        }

        .improvement-badges {
          display: flex;
          gap: var(--spacing-sm);
        }

        .improvement-badge {
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          font-size: 0.625rem;
          font-weight: 600;
          border-radius: var(--radius-full);
          text-transform: uppercase;
        }

        .improvement-badge.positive {
          background: rgba(34, 197, 94, 0.15);
          color: var(--color-success);
        }

        .comparison-grid {
          display: flex;
          align-items: stretch;
          gap: var(--spacing-sm);
          margin-top: var(--spacing-md);
        }

        .protocol-column {
          flex: 1;
          padding: var(--spacing-md);
          border-radius: var(--radius-lg);
          border: 2px solid;
          position: relative;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .protocol-column:hover {
          transform: translateY(-2px);
        }

        .protocol-column.winner {
          box-shadow: 0 0 20px rgba(0, 212, 255, 0.2);
        }

        .winner-badge {
          position: absolute;
          top: -10px;
          right: 10px;
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          background: var(--color-success);
          color: white;
          font-size: 0.625rem;
          font-weight: 700;
          border-radius: var(--radius-full);
          text-transform: uppercase;
        }

        .protocol-header {
          text-align: center;
          margin-bottom: var(--spacing-md);
          padding-bottom: var(--spacing-sm);
          border-bottom: 1px solid var(--border-primary);
        }

        .protocol-icon {
          display: flex;
          justify-content: center;
          margin-bottom: var(--spacing-xs);
        }

        .protocol-name {
          font-size: 1rem;
          font-weight: 700;
        }

        .protocol-subtitle {
          font-size: 0.625rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .metrics-list {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-xs);
        }

        .metric-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-xs) 0;
        }

        .metric-label {
          font-size: 0.625rem;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .metric-value {
          font-family: var(--font-mono);
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .metric-unit {
          font-size: 0.625rem;
          color: var(--text-muted);
          margin-left: 2px;
        }

        .state-badge {
          font-size: 0.625rem;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: var(--radius-full);
          text-transform: uppercase;
        }

        .features-list {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          margin-top: var(--spacing-md);
          padding-top: var(--spacing-sm);
          border-top: 1px solid var(--border-primary);
        }

        .feature-tag {
          font-size: 0.5rem;
          padding: 2px 6px;
          background: var(--bg-tertiary);
          border-radius: var(--radius-sm);
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .comparison-arrow {
          display: flex;
          align-items: center;
          color: var(--text-muted);
          opacity: 0.3;
        }

        @media (max-width: 900px) {
          .comparison-grid {
            flex-direction: column;
          }
          
          .comparison-arrow {
            transform: rotate(90deg);
            justify-content: center;
            padding: var(--spacing-sm) 0;
          }
        }
      `}</style>
        </div>
    );
}

export default EnhancedProtocolComparison;
