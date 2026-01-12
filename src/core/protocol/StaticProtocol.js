/**
 * SNAPS - Static Protocol Implementation
 * A simple fixed-behavior protocol for comparison with adaptive protocol
 * @module core/protocol/StaticProtocol
 */

import { dijkstra, defaultCostFunction } from '../network/Pathfinding.js';

export class StaticProtocol {
    constructor(config = {}) {
        // Fixed window size (no adaptation)
        this.windowSize = config.windowSize || 16;
        this.timeout = config.timeout || 2000;

        // State
        this.packetsInFlight = 0;
        this.packetsSent = 0;
        this.packetsAcked = 0;
        this.packetsLost = 0;
        this.packetsTimedOut = 0;

        // Metrics
        this.rttSum = 0;
        this.rttCount = 0;
        this.avgRtt = 0;
        this.throughput = 0;
        this.deliveryRatio = 1;

        // Fixed path (calculated once, never changes)
        this.currentPath = [];
        this.pathCalculated = false;

        // History
        this.throughputHistory = [];
        this.maxHistoryLength = 50;

        this.listeners = new Map();
    }

    updateRTT(measuredRtt) {
        this.rttSum += measuredRtt;
        this.rttCount++;
        this.avgRtt = this.rttSum / this.rttCount;
        this._emit('rtt-updated', { measuredRtt, avgRtt: this.avgRtt });
    }

    onPacketAcked() {
        this.packetsAcked++;
        this.packetsInFlight = Math.max(0, this.packetsInFlight - 1);
        this._updateMetrics();
        this._emit('ack-received', this.getState());
    }

    onPacketLost() {
        this.packetsLost++;
        this.packetsInFlight = Math.max(0, this.packetsInFlight - 1);
        // Static protocol doesn't adapt - just records the loss
        this._updateMetrics();
        this._emit('packet-lost', this.getState());
    }

    onTimeout() {
        this.packetsTimedOut++;
        this.packetsInFlight = Math.max(0, this.packetsInFlight - 1);
        // No adaptation on timeout
        this._emit('timeout', this.getState());
    }

    canSendPacket() {
        return this.packetsInFlight < this.windowSize;
    }

    onPacketSent() {
        this.packetsSent++;
        this.packetsInFlight++;
        this._emit('packet-sent', this.getState());
    }

    calculatePath(graph, sourceId, targetId) {
        // Static protocol only calculates path once
        if (this.pathCalculated && this.currentPath.length > 0) {
            return { path: this.currentPath, found: true };
        }

        const result = dijkstra(graph, sourceId, targetId, defaultCostFunction);
        if (result.found) {
            this.currentPath = result.path;
            this.pathCalculated = true;
            this._emit('path-calculated', { path: result.path });
        }
        return result;
    }

    // Static protocol never reroutes
    shouldReroute() {
        return false;
    }

    // Static protocol doesn't check path validity
    isPathValid(graph) {
        for (let i = 0; i < this.currentPath.length - 1; i++) {
            const link = graph.getLinkBetween(this.currentPath[i], this.currentPath[i + 1]);
            if (!link || link.status === 'failed') return false;
        }
        return true;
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
            windowSize: this.windowSize,
            timeout: this.timeout,
            packetsInFlight: this.packetsInFlight,
            packetsSent: this.packetsSent,
            packetsAcked: this.packetsAcked,
            packetsLost: this.packetsLost,
            packetsTimedOut: this.packetsTimedOut,
            avgRtt: this.avgRtt,
            throughput: this.throughput,
            deliveryRatio: this.deliveryRatio,
            currentPath: this.currentPath,
        };
    }

    reset() {
        this.packetsInFlight = 0;
        this.packetsSent = 0;
        this.packetsAcked = 0;
        this.packetsLost = 0;
        this.packetsTimedOut = 0;
        this.rttSum = 0;
        this.rttCount = 0;
        this.avgRtt = 0;
        this.throughput = 0;
        this.deliveryRatio = 1;
        this.currentPath = [];
        this.pathCalculated = false;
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

export default StaticProtocol;
