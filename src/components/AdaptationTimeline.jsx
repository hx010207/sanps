import React from 'react';
import {
    Zap, TrendingUp, TrendingDown, Clock,
    AlertCircle, CheckCircle, Activity, RefreshCw
} from 'lucide-react';

/**
 * AdaptationTimeline - Shows protocol adaptation events in real-time
 */
function AdaptationTimeline({ events, protocolState }) {
    const getEventIcon = (type) => {
        switch (type) {
            case 'congestion_detected':
                return <AlertCircle size={14} className="event-icon congestion" />;
            case 'congestion_cleared':
                return <CheckCircle size={14} className="event-icon cleared" />;
            case 'rate_reduced':
                return <TrendingDown size={14} className="event-icon decrease" />;
            case 'rate_increased':
                return <TrendingUp size={14} className="event-icon increase" />;
            case 'timeout_adjusted':
                return <Clock size={14} className="event-icon timeout" />;
            case 'recovery_successful':
                return <RefreshCw size={14} className="event-icon recovery" />;
            case 'connection_degraded':
                return <TrendingDown size={14} className="event-icon degraded" />;
            case 'connection_improved':
                return <TrendingUp size={14} className="event-icon improved" />;
            case 'offline_detected':
                return <AlertCircle size={14} className="event-icon offline" />;
            case 'online_restored':
                return <CheckCircle size={14} className="event-icon online" />;
            default:
                return <Activity size={14} className="event-icon default" />;
        }
    };

    const getEventTitle = (type) => {
        const titles = {
            'congestion_detected': 'Congestion Detected',
            'congestion_cleared': 'Congestion Cleared',
            'rate_reduced': 'Rate Reduced',
            'rate_increased': 'Rate Increased',
            'timeout_adjusted': 'Timeout Adjusted',
            'route_optimized': 'Route Optimized',
            'recovery_initiated': 'Recovery Started',
            'recovery_successful': 'Recovery Complete',
            'connection_degraded': 'Connection Degraded',
            'connection_improved': 'Connection Improved',
            'offline_detected': 'Went Offline',
            'online_restored': 'Back Online',
        };
        return titles[type] || type;
    };

    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    const formatDetails = (details) => {
        if (!details) return null;

        const items = [];
        if (details.reason) items.push(details.reason);
        if (details.newSendRate !== undefined) items.push(`Rate: ${details.newSendRate.toFixed(0)}`);
        if (details.newCwnd !== undefined) items.push(`CWND: ${details.newCwnd}`);
        if (details.newTimeout !== undefined) items.push(`Timeout: ${details.newTimeout.toFixed(0)}ms`);
        if (details.stabilityScore !== undefined) items.push(`Stability: ${details.stabilityScore.toFixed(0)}%`);

        return items.length > 0 ? items.join(' • ') : null;
    };

    const getStateColor = (state) => {
        switch (state) {
            case 'optimal': return 'var(--color-success)';
            case 'adjusting': return 'var(--color-warning)';
            case 'recovering': return 'var(--color-primary)';
            case 'degraded': return 'var(--color-error)';
            case 'offline': return 'var(--text-muted)';
            default: return 'var(--text-secondary)';
        }
    };

    const recentEvents = events.slice(-20).reverse();

    return (
        <div className="card adaptation-timeline">
            <div className="card-header">
                <span className="card-title">
                    <Activity size={16} />
                    Adaptation Timeline
                </span>
                {protocolState && (
                    <span
                        className="protocol-state-badge"
                        style={{ backgroundColor: `${getStateColor(protocolState.state)}20`, color: getStateColor(protocolState.state) }}
                    >
                        {protocolState.state}
                    </span>
                )}
            </div>

            {/* Protocol Parameters Summary */}
            {protocolState && (
                <div className="protocol-params">
                    <div className="param">
                        <span className="param-label">Send Rate</span>
                        <span className="param-value">{protocolState.sendRate.toFixed(0)}/s</span>
                    </div>
                    <div className="param">
                        <span className="param-label">CWND</span>
                        <span className="param-value">{protocolState.congestionWindow}</span>
                    </div>
                    <div className="param">
                        <span className="param-label">Timeout</span>
                        <span className="param-value">{protocolState.timeout.toFixed(0)}ms</span>
                    </div>
                    <div className="param">
                        <span className="param-label">SRTT</span>
                        <span className="param-value">{protocolState.srtt.toFixed(0)}ms</span>
                    </div>
                </div>
            )}

            {/* Events Timeline */}
            <div className="timeline-container">
                {recentEvents.length === 0 ? (
                    <div className="no-events">
                        <Zap size={24} />
                        <span>No adaptation events yet</span>
                        <span className="hint">Events will appear as the protocol adapts</span>
                    </div>
                ) : (
                    <div className="timeline">
                        {recentEvents.map((event, index) => (
                            <div
                                key={event.id || index}
                                className={`timeline-event ${index === 0 ? 'latest' : ''}`}
                            >
                                <div className="event-time">{formatTime(event.timestamp)}</div>
                                <div className="event-marker">
                                    {getEventIcon(event.type)}
                                </div>
                                <div className="event-content">
                                    <div className="event-title">{getEventTitle(event.type)}</div>
                                    {formatDetails(event.details) && (
                                        <div className="event-details">{formatDetails(event.details)}</div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <style>{`
        .adaptation-timeline {
          max-height: 450px;
          display: flex;
          flex-direction: column;
        }

        .protocol-state-badge {
          font-size: 0.625rem;
          font-weight: 600;
          padding: 4px 8px;
          border-radius: var(--radius-full);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .protocol-params {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: var(--spacing-sm);
          padding: var(--spacing-md) 0;
          border-bottom: 1px solid var(--border-primary);
          margin-bottom: var(--spacing-md);
        }

        .param {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
        }

        .param-label {
          font-size: 0.625rem;
          text-transform: uppercase;
          color: var(--text-muted);
        }

        .param-value {
          font-family: var(--font-mono);
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--color-primary);
        }

        .timeline-container {
          flex: 1;
          overflow-y: auto;
          min-height: 150px;
        }

        .no-events {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          min-height: 150px;
          color: var(--text-muted);
          gap: var(--spacing-sm);
        }

        .no-events svg {
          opacity: 0.3;
        }

        .no-events .hint {
          font-size: 0.75rem;
          opacity: 0.6;
        }

        .timeline {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-xs);
        }

        .timeline-event {
          display: grid;
          grid-template-columns: 60px 24px 1fr;
          gap: var(--spacing-sm);
          padding: var(--spacing-sm);
          border-radius: var(--radius-md);
          transition: background 0.2s;
        }

        .timeline-event:hover {
          background: var(--bg-tertiary);
        }

        .timeline-event.latest {
          background: rgba(0, 212, 255, 0.05);
          border-left: 2px solid var(--color-primary);
        }

        .event-time {
          font-family: var(--font-mono);
          font-size: 0.625rem;
          color: var(--text-muted);
          display: flex;
          align-items: center;
        }

        .event-marker {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .event-icon {
          padding: 4px;
          border-radius: 50%;
        }

        .event-icon.congestion { color: var(--color-error); background: rgba(239, 68, 68, 0.1); }
        .event-icon.cleared { color: var(--color-success); background: rgba(34, 197, 94, 0.1); }
        .event-icon.decrease { color: var(--color-warning); background: rgba(245, 158, 11, 0.1); }
        .event-icon.increase { color: var(--color-success); background: rgba(34, 197, 94, 0.1); }
        .event-icon.timeout { color: var(--color-primary); background: rgba(0, 212, 255, 0.1); }
        .event-icon.recovery { color: var(--color-primary); background: rgba(0, 212, 255, 0.1); }
        .event-icon.degraded { color: var(--color-error); background: rgba(239, 68, 68, 0.1); }
        .event-icon.improved { color: var(--color-success); background: rgba(34, 197, 94, 0.1); }
        .event-icon.offline { color: var(--color-error); background: rgba(239, 68, 68, 0.1); }
        .event-icon.online { color: var(--color-success); background: rgba(34, 197, 94, 0.1); }
        .event-icon.default { color: var(--text-muted); background: rgba(107, 114, 128, 0.1); }

        .event-content {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }

        .event-title {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--text-primary);
        }

        .event-details {
          font-size: 0.625rem;
          color: var(--text-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `}</style>
        </div>
    );
}

export default AdaptationTimeline;
