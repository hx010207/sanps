import React from 'react';
import {
    Activity, TrendingUp, TrendingDown, Zap,
    Package, AlertCircle, CheckCircle, Clock
} from 'lucide-react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, Area, AreaChart
} from 'recharts';

function MetricsDashboard({ metrics, adaptiveState, staticState, graph }) {

    const formatChartData = (data, key = 'value') => {
        return data.map((d, i) => ({
            time: i,
            [key]: typeof d === 'object' ? d.value : d,
        }));
    };

    const throughputData = metrics.adaptive.throughput.map((d, i) => ({
        time: i,
        adaptive: d.value,
        static: metrics.static.throughput[i]?.value || 0,
    }));

    const latencyData = metrics.adaptive.latency.map((d, i) => ({
        time: i,
        adaptive: d.value,
        static: metrics.static.latency[i]?.value || 0,
    }));

    const cwndData = metrics.adaptive.cwnd.map((d, i) => ({
        time: i,
        value: d.value,
    }));

    const utilizationData = metrics.network.utilization.map((d, i) => ({
        time: i,
        value: d.value,
    }));

    // Calculate network stats
    const activeLinks = graph.links.filter(l => l.status === 'active').length;
    const congestedLinks = graph.links.filter(l => l.status === 'congested').length;
    const failedLinks = graph.links.filter(l => l.status === 'failed').length;

    return (
        <div className="metrics-dashboard">
            {/* Quick Stats */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">
                        <Activity size={16} />
                        Protocol Metrics
                    </span>
                </div>

                <div className="metrics-grid">
                    <div className="metric">
                        <span className="metric-value" style={{ color: 'var(--color-primary)' }}>
                            {adaptiveState.packetsAcked}
                        </span>
                        <span className="metric-label">SNAPS Delivered</span>
                    </div>

                    <div className="metric">
                        <span className="metric-value" style={{ color: 'var(--color-accent)' }}>
                            {staticState.packetsAcked}
                        </span>
                        <span className="metric-label">Static Delivered</span>
                    </div>

                    <div className="metric">
                        <span className="metric-value" style={{ color: 'var(--color-success)' }}>
                            {(adaptiveState.deliveryRatio * 100).toFixed(1)}%
                        </span>
                        <span className="metric-label">SNAPS PDR</span>
                    </div>

                    <div className="metric">
                        <span className="metric-value" style={{ color: 'var(--color-warning)' }}>
                            {adaptiveState.cwnd.toFixed(1)}
                        </span>
                        <span className="metric-label">CWND</span>
                    </div>
                </div>
            </div>

            {/* Throughput Chart */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">
                        <TrendingUp size={16} />
                        Throughput Comparison
                    </span>
                </div>

                <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={throughputData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(75, 85, 99, 0.3)" />
                            <XAxis
                                dataKey="time"
                                tick={{ fill: '#6b7280', fontSize: 10 }}
                                axisLine={{ stroke: '#374151' }}
                            />
                            <YAxis
                                tick={{ fill: '#6b7280', fontSize: 10 }}
                                axisLine={{ stroke: '#374151' }}
                            />
                            <Tooltip
                                contentStyle={{
                                    background: 'rgba(17, 24, 39, 0.95)',
                                    border: '1px solid #374151',
                                    borderRadius: '8px',
                                }}
                                labelStyle={{ color: '#9ca3af' }}
                            />
                            <Line
                                type="monotone"
                                dataKey="adaptive"
                                stroke="#00d4ff"
                                strokeWidth={2}
                                dot={false}
                                name="SNAPS"
                            />
                            <Line
                                type="monotone"
                                dataKey="static"
                                stroke="#a855f7"
                                strokeWidth={2}
                                dot={false}
                                name="Static"
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Latency Chart */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">
                        <Clock size={16} />
                        Latency (RTT)
                    </span>
                </div>

                <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={latencyData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(75, 85, 99, 0.3)" />
                            <XAxis
                                dataKey="time"
                                tick={{ fill: '#6b7280', fontSize: 10 }}
                                axisLine={{ stroke: '#374151' }}
                            />
                            <YAxis
                                tick={{ fill: '#6b7280', fontSize: 10 }}
                                axisLine={{ stroke: '#374151' }}
                            />
                            <Tooltip
                                contentStyle={{
                                    background: 'rgba(17, 24, 39, 0.95)',
                                    border: '1px solid #374151',
                                    borderRadius: '8px',
                                }}
                            />
                            <Area
                                type="monotone"
                                dataKey="adaptive"
                                stroke="#00d4ff"
                                fill="rgba(0, 212, 255, 0.2)"
                                name="SNAPS RTT"
                            />
                            <Area
                                type="monotone"
                                dataKey="static"
                                stroke="#a855f7"
                                fill="rgba(168, 85, 247, 0.2)"
                                name="Static RTT"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* CWND Chart */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">
                        <Zap size={16} />
                        Congestion Window
                    </span>
                </div>

                <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={cwndData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(75, 85, 99, 0.3)" />
                            <XAxis
                                dataKey="time"
                                tick={{ fill: '#6b7280', fontSize: 10 }}
                                axisLine={{ stroke: '#374151' }}
                            />
                            <YAxis
                                tick={{ fill: '#6b7280', fontSize: 10 }}
                                axisLine={{ stroke: '#374151' }}
                            />
                            <Tooltip
                                contentStyle={{
                                    background: 'rgba(17, 24, 39, 0.95)',
                                    border: '1px solid #374151',
                                    borderRadius: '8px',
                                }}
                            />
                            <Area
                                type="stepAfter"
                                dataKey="value"
                                stroke="#22c55e"
                                fill="rgba(34, 197, 94, 0.2)"
                                name="CWND"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Network Health */}
            <div className="card">
                <div className="card-header">
                    <span className="card-title">
                        <Activity size={16} />
                        Network Health
                    </span>
                </div>

                <div className="health-stats">
                    <div className="health-item">
                        <CheckCircle size={16} className="icon-success" />
                        <span className="health-value">{activeLinks}</span>
                        <span className="health-label">Active</span>
                    </div>

                    <div className="health-item">
                        <AlertCircle size={16} className="icon-warning" />
                        <span className="health-value">{congestedLinks}</span>
                        <span className="health-label">Congested</span>
                    </div>

                    <div className="health-item">
                        <AlertCircle size={16} className="icon-error" />
                        <span className="health-value">{failedLinks}</span>
                        <span className="health-label">Failed</span>
                    </div>
                </div>

                <div className="chart-container" style={{ height: '120px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={utilizationData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(75, 85, 99, 0.3)" />
                            <XAxis hide />
                            <YAxis
                                domain={[0, 100]}
                                tick={{ fill: '#6b7280', fontSize: 10 }}
                                axisLine={{ stroke: '#374151' }}
                            />
                            <Tooltip
                                contentStyle={{
                                    background: 'rgba(17, 24, 39, 0.95)',
                                    border: '1px solid #374151',
                                    borderRadius: '8px',
                                }}
                            />
                            <Area
                                type="monotone"
                                dataKey="value"
                                stroke="#f59e0b"
                                fill="rgba(245, 158, 11, 0.2)"
                                name="Utilization %"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <style>{`
        .metrics-dashboard {
          display: flex;
          flex-direction: column;
          gap: var(--spacing-md);
        }

        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: var(--spacing-sm);
        }

        .chart-container {
          height: 150px;
        }

        .health-stats {
          display: flex;
          justify-content: space-around;
          padding: var(--spacing-md) 0;
          border-bottom: 1px solid var(--border-primary);
          margin-bottom: var(--spacing-md);
        }

        .health-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: var(--spacing-xs);
        }

        .health-value {
          font-family: var(--font-mono);
          font-size: 1.25rem;
          font-weight: 700;
          color: var(--text-primary);
        }

        .health-label {
          font-size: 0.625rem;
          text-transform: uppercase;
          color: var(--text-muted);
        }

        .icon-success { color: var(--color-success); }
        .icon-warning { color: var(--color-warning); }
        .icon-error { color: var(--color-error); }
      `}</style>
        </div>
    );
}

export default MetricsDashboard;
