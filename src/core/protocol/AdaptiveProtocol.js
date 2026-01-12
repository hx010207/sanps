/**
 * SNAPS - Adaptive Protocol Implementation
 * Implements AIMD congestion control with dynamic routing
 * @module core/protocol/AdaptiveProtocol
 */

import { dijkstra, createCompositeCostFunction } from '../network/Pathfinding.js';

export const ProtocolState = {
    SLOW_START: 'slow_start',
    CONGESTION_AVOIDANCE: 'congestion_avoidance',
    FAST_RECOVERY: 'fast_recovery',
};

export class AdaptiveProtocol {
    constructor(config = {}) {
        // AIMD parameters
        this.cwnd = config.initialCwnd || 4;
        this.ssthresh = config.ssthresh || 64;
        this.minCwnd = 1;
        this.maxCwnd = config.maxCwnd || 256;

        // RTT tracking (EWMA)
        this.srtt = 0;
        this.rttvar = 0;
        this.rto = 1000;
        this.alpha = 0.125;
        this.beta = 0.25;

        // State
        this.state = ProtocolState.SLOW_START;
        this.duplicateAcks = 0;

        // Metrics
        this.packetsInFlight = 0;
        this.packetsSent = 0;
        this.packetsAcked = 0;
        this.packetsLost = 0;
        this.throughput = 0;
        this.deliveryRatio = 1;

        // Routing
        this.currentPath = [];
        this.alternativePaths = [];
        this.pathScores = new Map();

        // Adaptation weights
        this.costWeights = {
            latency: 0.4,
            bandwidth: 0.3,
            loss: 0.2,
            utilization: 0.1,
        };

        // History for decisions
        this.rttHistory = [];
        this.throughputHistory = [];
        this.maxHistoryLength = 50;

        this.listeners = new Map();
    }

    updateRTT(measuredRtt) {
        if (this.srtt === 0) {
            this.srtt = measuredRtt;
            this.rttvar = measuredRtt / 2;
        } else {
            this.rttvar = (1 - this.beta) * this.rttvar + this.beta * Math.abs(this.srtt - measuredRtt);
            this.srtt = (1 - this.alpha) * this.srtt + this.alpha * measuredRtt;
        }
        this.rto = Math.max(200, Math.min(60000, this.srtt + 4 * this.rttvar));

        this.rttHistory.push({ time: Date.now(), rtt: measuredRtt, srtt: this.srtt });
        if (this.rttHistory.length > this.maxHistoryLength) this.rttHistory.shift();

        this._emit('rtt-updated', { measuredRtt, srtt: this.srtt, rto: this.rto });
    }

    onPacketAcked() {
        this.packetsAcked++;
        this.packetsInFlight = Math.max(0, this.packetsInFlight - 1);
        this.duplicateAcks = 0;

        if (this.state === ProtocolState.SLOW_START) {
            this.cwnd = Math.min(this.cwnd * 2, this.maxCwnd);
            if (this.cwnd >= this.ssthresh) {
                this.state = ProtocolState.CONGESTION_AVOIDANCE;
            }
        } else if (this.state === ProtocolState.CONGESTION_AVOIDANCE) {
            this.cwnd = Math.min(this.cwnd + 1 / this.cwnd, this.maxCwnd);
        } else if (this.state === ProtocolState.FAST_RECOVERY) {
            this.cwnd = this.ssthresh;
            this.state = ProtocolState.CONGESTION_AVOIDANCE;
        }

        this._updateMetrics();
        this._emit('ack-received', this.getState());
    }

    onPacketLost() {
        this.packetsLost++;
        this.packetsInFlight = Math.max(0, this.packetsInFlight - 1);

        this.ssthresh = Math.max(this.minCwnd * 2, Math.floor(this.cwnd / 2));
        this.cwnd = Math.max(this.minCwnd, this.ssthresh);
        this.state = ProtocolState.CONGESTION_AVOIDANCE;

        this._updateMetrics();
        this._emit('packet-lost', this.getState());
    }

    onDuplicateAck() {
        this.duplicateAcks++;
        if (this.duplicateAcks === 3) {
            this.ssthresh = Math.max(this.minCwnd * 2, Math.floor(this.cwnd / 2));
            this.cwnd = this.ssthresh + 3;
            this.state = ProtocolState.FAST_RECOVERY;
            this._emit('fast-recovery', this.getState());
        } else if (this.state === ProtocolState.FAST_RECOVERY) {
            this.cwnd++;
        }
    }

    canSendPacket() {
        return this.packetsInFlight < this.cwnd;
    }

    onPacketSent() {
        this.packetsSent++;
        this.packetsInFlight++;
        this._emit('packet-sent', this.getState());
    }

    calculateOptimalPath(graph, sourceId, targetId) {
        const costFn = createCompositeCostFunction(this.costWeights);
        const result = dijkstra(graph, sourceId, targetId, costFn);

        if (result.found) {
            this.currentPath = result.path;
            this._emit('path-updated', { path: result.path, cost: result.cost });
        }

        return result;
    }

    shouldReroute(graph) {
        if (this.currentPath.length === 0) return true;

        for (let i = 0; i < this.currentPath.length - 1; i++) {
            const link = graph.getLinkBetween(this.currentPath[i], this.currentPath[i + 1]);
            if (!link || link.status === 'failed') return true;
            if (link.status === 'congested' && link.utilization > 90) return true;
        }

        if (this.rttHistory.length >= 10) {
            const recentRtts = this.rttHistory.slice(-10);
            const avgRtt = recentRtts.reduce((s, r) => s + r.rtt, 0) / recentRtts.length;
            if (avgRtt > this.srtt * 2) return true;
        }

        return false;
    }

    adjustWeightsBasedOnConditions(graph) {
        let totalUtilization = 0;
        let totalLoss = 0;
        let linkCount = 0;

        for (const [, link] of graph.links) {
            totalUtilization += link.utilization;
            totalLoss += link.currentPacketLoss;
            linkCount++;
        }

        if (linkCount === 0) return;

        const avgUtil = totalUtilization / linkCount;
        const avgLoss = totalLoss / linkCount;

        if (avgUtil > 70) {
            this.costWeights.utilization = 0.3;
            this.costWeights.latency = 0.3;
            this.costWeights.bandwidth = 0.25;
            this.costWeights.loss = 0.15;
        } else if (avgLoss > 5) {
            this.costWeights.loss = 0.4;
            this.costWeights.latency = 0.3;
            this.costWeights.bandwidth = 0.2;
            this.costWeights.utilization = 0.1;
        } else {
            this.costWeights = { latency: 0.4, bandwidth: 0.3, loss: 0.2, utilization: 0.1 };
        }

        this._emit('weights-adjusted', this.costWeights);
    }

    _updateMetrics() {
        this.deliveryRatio = this.packetsSent > 0
            ? this.packetsAcked / this.packetsSent
            : 1;

        const now = Date.now();
        this.throughputHistory.push({ time: now, acked: this.packetsAcked });
        if (this.throughputHistory.length > this.maxHistoryLength) {
            this.throughputHistory.shift();
        }

        if (this.throughputHistory.length >= 2) {
            const first = this.throughputHistory[0];
            const last = this.throughputHistory[this.throughputHistory.length - 1];
            const timeDiff = (last.time - first.time) / 1000;
            const packetsDiff = last.acked - first.acked;
            this.throughput = timeDiff > 0 ? packetsDiff / timeDiff : 0;
        }
    }

    getState() {
        return {
            cwnd: this.cwnd,
            ssthresh: this.ssthresh,
            state: this.state,
            srtt: this.srtt,
            rto: this.rto,
            packetsInFlight: this.packetsInFlight,
            packetsSent: this.packetsSent,
            packetsAcked: this.packetsAcked,
            packetsLost: this.packetsLost,
            throughput: this.throughput,
            deliveryRatio: this.deliveryRatio,
            currentPath: this.currentPath,
            costWeights: { ...this.costWeights },
        };
    }

    reset() {
        this.cwnd = 4;
        this.ssthresh = 64;
        this.srtt = 0;
        this.rttvar = 0;
        this.rto = 1000;
        this.state = ProtocolState.SLOW_START;
        this.duplicateAcks = 0;
        this.packetsInFlight = 0;
        this.packetsSent = 0;
        this.packetsAcked = 0;
        this.packetsLost = 0;
        this.throughput = 0;
        this.deliveryRatio = 1;
        this.currentPath = [];
        this.rttHistory = [];
        this.throughputHistory = [];
        this._emit('reset', this.getState());
    }

    on(event, callback) {
        if (!this.listeners.has(event)) this.listeners.set(event, []);
        this.listeners.get(event).push(callback);
        return () => {
            const cbs = this.listeners.get(event);
            const idx = cbs.indexOf(callback);
            if (idx !== -1) cbs.splice(idx, 1);
        };
    }

    _emit(event, data) {
        (this.listeners.get(event) || []).forEach(cb => cb(data));
    }
}

export default AdaptiveProtocol;
