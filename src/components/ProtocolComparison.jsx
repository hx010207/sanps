import React from 'react';
import {
    Zap, Box, TrendingUp, TrendingDown,
    ArrowRight, CheckCircle, XCircle, Clock
} from 'lucide-react';

function ProtocolComparison({ adaptiveState, staticState }) {
    // Calculate comparison metrics
    const throughputDiff = adaptiveState.throughput - staticState.throughput;
    const throughputImprovement = staticState.throughput > 0
        ? ((throughputDiff / staticState.throughput) * 100).toFixed(1)
        : 0;

    const deliveryDiff = (adaptiveState.deliveryRatio - staticState.deliveryRatio) * 100;

    const lossReduction = staticState.packetsLost > 0
        ? (((staticState.packetsLost - adaptiveState.packetsLost) / staticState.packetsLost) * 100).toFixed(1)
        : 0;

    const rttDiff = adaptiveState.srtt - staticState.avgRtt;

    const getChangeIndicator = (value, inverse = false) => {
        const isPositive = inverse ? value < 0 : value > 0;
        return isPositive ? (
            <TrendingUp size={14} className="trend-up" />
        ) : value < 0 ? (
            <TrendingDown size={14} className="trend-down" />
        ) : null;
    };

    return (
        <div className="card protocol-comparison">
            <div className="card-header">
                <span className="card-title">
                    <Zap size={16} />
                    Protocol Comparison
                </span>
                <span className="comparison-badge">
                    SNAPS vs Static
                </span>
            </div>

            <div className="comparison-grid">
                {/* SNAPS Protocol */}
                <div className="protocol-card adaptive">
                    <div className="protocol-header">
                        <div className="protocol-icon">
                            <Zap size={20} />
                        </div>
                        <div className="protocol-info">
                            <h4>SNAPS Protocol</h4>
                            <span className="protocol-badge">Adaptive</span>
                        </div>
                    </div>

                    <div className="protocol-stats">
                        <div className="stat-row">
                            <span className="stat-label">State</span>
                            <span className="stat-value state-badge">
                                {adaptiveState.state.replace('_', ' ')}
                            </span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">CWND</span>
                            <span className="stat-value mono">{adaptiveState.cwnd.toFixed(1)}</span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">Throughput</span>
                            <span className="stat-value mono">{adaptiveState.throughput.toFixed(2)} pkt/s</span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">SRTT</span>
                            <span className="stat-value mono">{adaptiveState.srtt.toFixed(1)} ms</span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">Delivered</span>
                            <span className="stat-value mono success">{adaptiveState.packetsAcked}</span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">Lost</span>
                            <span className="stat-value mono error">{adaptiveState.packetsLost}</span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">PDR</span>
                            <span className="stat-value mono">
                                {(adaptiveState.deliveryRatio * 100).toFixed(1)}%
                            </span>
                        </div>
                    </div>

                    <div className="protocol-features">
                        <div className="feature">
                            <CheckCircle size={12} />
                            Dynamic AIMD
                        </div>
                        <div className="feature">
                            <CheckCircle size={12} />
                            Smart Routing
                        </div>
                        <div className="feature">
                            <CheckCircle size={12} />
                            Auto Reroute
                        </div>
                    </div>
                </div>

                {/* Comparison Column */}
                <div className="comparison-column">
                    <div className="vs-badge">VS</div>

                    <div className="comparison-items">
                        <div className="comparison-item">
                            <span className="comp-label">Throughput</span>
                            <div className={`comp-value ${throughputDiff >= 0 ? 'positive' : 'negative'}`}>
                                {getChangeIndicator(throughputDiff)}
                                <span>
                                    {throughputDiff >= 0 ? '+' : ''}{throughputImprovement}%
                                </span>
                            </div>
                        </div>

                        <div className="comparison-item">
                            <span className="comp-label">Delivery</span>
                            <div className={`comp-value ${deliveryDiff >= 0 ? 'positive' : 'negative'}`}>
                                {getChangeIndicator(deliveryDiff)}
                                <span>
                                    {deliveryDiff >= 0 ? '+' : ''}{deliveryDiff.toFixed(1)}%
                                </span>
                            </div>
                        </div>

                        <div className="comparison-item">
                            <span className="comp-label">Loss Red.</span>
                            <div className={`comp-value ${parseFloat(lossReduction) >= 0 ? 'positive' : 'negative'}`}>
                                {getChangeIndicator(parseFloat(lossReduction))}
                                <span>{lossReduction}%</span>
                            </div>
                        </div>

                        <div className="comparison-item">
                            <span className="comp-label">RTT Δ</span>
                            <div className={`comp-value ${rttDiff <= 0 ? 'positive' : 'negative'}`}>
                                {getChangeIndicator(rttDiff, true)}
                                <span>{rttDiff >= 0 ? '+' : ''}{rttDiff.toFixed(1)} ms</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Static Protocol */}
                <div className="protocol-card static">
                    <div className="protocol-header">
                        <div className="protocol-icon">
                            <Box size={20} />
                        </div>
                        <div className="protocol-info">
                            <h4>Static Protocol</h4>
                            <span className="protocol-badge">Fixed</span>
                        </div>
                    </div>

                    <div className="protocol-stats">
                        <div className="stat-row">
                            <span className="stat-label">Window</span>
                            <span className="stat-value mono">{staticState.windowSize} (fixed)</span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">Timeout</span>
                            <span className="stat-value mono">{staticState.timeout} ms</span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">Throughput</span>
                            <span className="stat-value mono">{staticState.throughput.toFixed(2)} pkt/s</span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">Avg RTT</span>
                            <span className="stat-value mono">{staticState.avgRtt.toFixed(1)} ms</span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">Delivered</span>
                            <span className="stat-value mono success">{staticState.packetsAcked}</span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">Lost</span>
                            <span className="stat-value mono error">{staticState.packetsLost}</span>
                        </div>

                        <div className="stat-row">
                            <span className="stat-label">PDR</span>
                            <span className="stat-value mono">
                                {(staticState.deliveryRatio * 100).toFixed(1)}%
                            </span>
                        </div>
                    </div>

                    <div className="protocol-features disabled">
                        <div className="feature">
                            <XCircle size={12} />
                            No Adaptation
                        </div>
                        <div className="feature">
                            <XCircle size={12} />
                            Fixed Path
                        </div>
                        <div className="feature">
                            <XCircle size={12} />
                            No Recovery
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
        .protocol-comparison .card-header {
          position: relative;
        }

        .comparison-badge {
          font-size: 0.625rem;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          padding: var(--spacing-xs) var(--spacing-sm);
          background: var(--bg-tertiary);
          border-radius: var(--radius-full);
          color: var(--text-muted);
        }

        .comparison-grid {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          gap: var(--spacing-md);
        }

        .protocol-card {
          padding: var(--spacing-md);
          background: var(--bg-tertiary);
          border-radius: var(--radius-md);
          border: 1px solid var(--border-primary);
        }

        .protocol-card.adaptive {
          border-color: rgba(0, 212, 255, 0.3);
        }

        .protocol-card.static {
          border-color: rgba(168, 85, 247, 0.3);
        }

        .protocol-header {
          display: flex;
          align-items: center;
          gap: var(--spacing-sm);
          margin-bottom: var(--spacing-md);
          padding-bottom: var(--spacing-sm);
          border-bottom: 1px solid var(--border-primary);
        }

        .protocol-icon {
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: var(--radius-md);
        }

        .adaptive .protocol-icon {
          background: rgba(0, 212, 255, 0.2);
          color: var(--color-primary);
        }

        .static .protocol-icon {
          background: rgba(168, 85, 247, 0.2);
          color: var(--color-accent);
        }

        .protocol-info h4 {
          font-size: 0.875rem;
          font-weight: 600;
          margin: 0;
          color: var(--text-primary);
        }

        .protocol-badge {
          font-size: 0.625rem;
          text-transform: uppercase;
          color: var(--text-muted);
        }

        .protocol-stats {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-xs);
        }

        .stat-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: var(--spacing-xs) 0;
        }

        .stat-label {
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .stat-value {
          font-size: 0.75rem;
          color: var(--text-primary);
        }

        .stat-value.mono {
          font-family: var(--font-mono);
        }

        .stat-value.success {
          color: var(--color-success);
        }

        .stat-value.error {
          color: var(--color-error);
        }

        .state-badge {
          padding: 2px 6px;
          background: rgba(34, 197, 94, 0.2);
          border-radius: var(--radius-sm);
          font-size: 0.625rem;
          text-transform: uppercase;
          color: var(--color-success);
        }

        .protocol-features {
          display: flex;
          flex-wrap: wrap;
          gap: var(--spacing-xs);
          margin-top: var(--spacing-md);
          padding-top: var(--spacing-sm);
          border-top: 1px solid var(--border-primary);
        }

        .feature {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.625rem;
          color: var(--color-success);
        }

        .protocol-features.disabled .feature {
          color: var(--text-muted);
        }

        .comparison-column {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--spacing-md);
          padding: var(--spacing-md) var(--spacing-sm);
        }

        .vs-badge {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-secondary);
          border: 2px solid var(--border-primary);
          border-radius: 50%;
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--text-muted);
        }

        .comparison-items {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-sm);
        }

        .comparison-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }

        .comp-label {
          font-size: 0.625rem;
          color: var(--text-muted);
          text-transform: uppercase;
        }

        .comp-value {
          display: flex;
          align-items: center;
          gap: 4px;
          font-family: var(--font-mono);
          font-size: 0.75rem;
          font-weight: 600;
        }

        .comp-value.positive {
          color: var(--color-success);
        }

        .comp-value.negative {
          color: var(--color-error);
        }

        .trend-up {
          color: var(--color-success);
        }

        .trend-down {
          color: var(--color-error);
        }

        @media (max-width: 900px) {
          .comparison-grid {
            grid-template-columns: 1fr;
          }
          
          .comparison-column {
            flex-direction: row;
            justify-content: center;
            padding: var(--spacing-sm);
          }
          
          .comparison-items {
            flex-direction: row;
            gap: var(--spacing-lg);
          }
        }
      `}</style>
        </div>
    );
}

export default ProtocolComparison;
