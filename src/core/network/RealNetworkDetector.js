/**
 * SNAPS - Real Network Detection Module
 * 
 * Detects actual network conditions from the user's device using:
 * - Network Information API
 * - Performance API (Navigation/Resource Timing)
 * - WebRTC RTT probing
 * - WebSocket latency sampling
 * - Adaptive polling
 * 
 * @module core/network/RealNetworkDetector
 */

/**
 * NetworkCondition - Current detected network state
 */
export class NetworkCondition {
    constructor() {
        this.timestamp = Date.now();
        this.connectionType = 'unknown';     // wifi, cellular, ethernet, none
        this.effectiveType = 'unknown';       // slow-2g, 2g, 3g, 4g
        this.downlink = 0;                    // Mbps
        this.uplink = 0;                      // Mbps (estimated)
        this.rtt = 0;                         // ms
        this.jitter = 0;                      // ms (RTT variance)
        this.packetLoss = 0;                  // % estimated
        this.isOnline = true;
        this.saveData = false;
        this.stabilityScore = 100;            // 0-100
        this.signalStrength = 'unknown';
    }
}

/**
 * RealNetworkDetector - Detects real network conditions
 */
export class RealNetworkDetector {
    constructor() {
        this.isSupported = this._checkSupport();
        this.condition = new NetworkCondition();
        this.rttHistory = [];
        this.throughputHistory = [];
        this.maxHistoryLength = 50;
        this.pollingInterval = null;
        this.pollingRate = 1000; // ms

        // WebRTC for latency probing
        this.peerConnection = null;
        this.dataChannel = null;

        // WebSocket for active probing
        this.probeSocket = null;
        this.probeUrl = null;

        // Event listeners
        this.listeners = new Map();

        // Bind network change handlers
        this._onOnline = this._onOnline.bind(this);
        this._onOffline = this._onOffline.bind(this);
        this._onConnectionChange = this._onConnectionChange.bind(this);
    }

    /**
     * Check browser API support
     */
    _checkSupport() {
        return {
            networkInfo: 'connection' in navigator || 'mozConnection' in navigator || 'webkitConnection' in navigator,
            performanceAPI: 'performance' in window && 'getEntriesByType' in performance,
            webRTC: 'RTCPeerConnection' in window,
            onlineStatus: 'onLine' in navigator,
            beacon: 'sendBeacon' in navigator,
        };
    }

    /**
     * Initialize detector and start monitoring
     */
    async initialize() {
        // Set up online/offline listeners
        window.addEventListener('online', this._onOnline);
        window.addEventListener('offline', this._onOffline);

        // Set up Network Information API listener
        const connection = this._getConnection();
        if (connection) {
            connection.addEventListener('change', this._onConnectionChange);
        }

        // Initial detection
        await this.detect();

        // Start polling for continuous monitoring
        this.startPolling();

        this._emit('initialized', {
            supported: this.isSupported,
            condition: this.condition,
        });

        return this.condition;
    }

    /**
     * Get the Network Information API connection object
     */
    _getConnection() {
        return navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    }

    /**
     * Perform full network detection
     */
    async detect() {
        const condition = new NetworkCondition();
        condition.timestamp = Date.now();
        condition.isOnline = navigator.onLine;

        // 1. Network Information API (if available)
        const connection = this._getConnection();
        if (connection) {
            condition.connectionType = connection.type || 'unknown';
            condition.effectiveType = connection.effectiveType || 'unknown';
            condition.downlink = connection.downlink || 0;
            condition.rtt = connection.rtt || 0;
            condition.saveData = connection.saveData || false;

            // Estimate uplink (typically 10-30% of downlink for most connections)
            condition.uplink = condition.downlink * 0.2;
        }

        // 2. Performance API - Analyze recent resource timings
        if (this.isSupported.performanceAPI) {
            const perfMetrics = this._analyzePerformanceEntries();
            if (perfMetrics.rtt > 0 && condition.rtt === 0) {
                condition.rtt = perfMetrics.rtt;
            }
            if (perfMetrics.throughput > 0 && condition.downlink === 0) {
                condition.downlink = perfMetrics.throughput;
            }
        }

        // 3. Active RTT probing (fetch-based)
        try {
            const probeRtt = await this._probeLatency();
            if (probeRtt > 0) {
                // Use probed RTT if Network Info API isn't available or for validation
                if (condition.rtt === 0) {
                    condition.rtt = probeRtt;
                } else {
                    // Average with navigator-reported RTT
                    condition.rtt = (condition.rtt + probeRtt) / 2;
                }
            }
        } catch (e) {
            // Probe failed - network might be degraded
        }

        // 4. Calculate jitter from RTT history
        this.rttHistory.push(condition.rtt);
        if (this.rttHistory.length > this.maxHistoryLength) {
            this.rttHistory.shift();
        }
        condition.jitter = this._calculateJitter();

        // 5. Estimate packet loss from failed probes and timing anomalies
        condition.packetLoss = this._estimatePacketLoss();

        // 6. Calculate stability score
        condition.stabilityScore = this._calculateStabilityScore(condition);

        // 7. Detect effective connection quality
        condition.signalStrength = this._classifySignalStrength(condition);

        // Update stored condition
        this.condition = condition;

        // Record throughput history
        this.throughputHistory.push({
            time: condition.timestamp,
            downlink: condition.downlink,
        });
        if (this.throughputHistory.length > this.maxHistoryLength) {
            this.throughputHistory.shift();
        }

        this._emit('detected', condition);
        return condition;
    }

    /**
     * Analyze Performance API entries for network metrics
     */
    _analyzePerformanceEntries() {
        const entries = performance.getEntriesByType('resource');
        const recentEntries = entries.filter(e =>
            Date.now() - e.startTime < 30000 && e.transferSize > 0
        );

        if (recentEntries.length === 0) {
            return { rtt: 0, throughput: 0 };
        }

        // Calculate average RTT from connect + response start times
        let totalRtt = 0;
        let rttCount = 0;
        let totalThroughput = 0;
        let throughputCount = 0;

        recentEntries.forEach(entry => {
            // RTT approximation: DNS + TCP + TLS + Time to First Byte
            const entryRtt = entry.responseStart - entry.startTime;
            if (entryRtt > 0 && entryRtt < 10000) {
                totalRtt += entryRtt;
                rttCount++;
            }

            // Throughput: bytes / duration
            const duration = entry.responseEnd - entry.responseStart;
            if (duration > 0 && entry.transferSize > 0) {
                const throughputMbps = (entry.transferSize * 8 / 1000000) / (duration / 1000);
                if (throughputMbps > 0 && throughputMbps < 1000) {
                    totalThroughput += throughputMbps;
                    throughputCount++;
                }
            }
        });

        return {
            rtt: rttCount > 0 ? totalRtt / rttCount : 0,
            throughput: throughputCount > 0 ? totalThroughput / throughputCount : 0,
        };
    }

    /**
     * Active latency probe using fetch
     */
    async _probeLatency() {
        const probeUrls = [
            `${window.location.origin}/favicon.svg?probe=${Date.now()}`,
            `https://www.google.com/favicon.ico?probe=${Date.now()}`,
        ];

        for (const url of probeUrls) {
            try {
                const start = performance.now();
                const response = await fetch(url, {
                    method: 'HEAD',
                    mode: 'no-cors',
                    cache: 'no-store',
                });
                const end = performance.now();
                return end - start;
            } catch (e) {
                continue;
            }
        }

        return 0;
    }

    /**
     * Calculate jitter (RTT variance)
     */
    _calculateJitter() {
        if (this.rttHistory.length < 2) return 0;

        const recent = this.rttHistory.slice(-10);
        const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const variance = recent.reduce((sum, rtt) => sum + Math.pow(rtt - avg, 2), 0) / recent.length;

        return Math.sqrt(variance);
    }

    /**
     * Estimate packet loss from probe failures and anomalies
     */
    _estimatePacketLoss() {
        // Track probe success rate
        const entries = performance.getEntriesByType('resource');
        const recentEntries = entries.filter(e =>
            Date.now() - e.startTime < 60000
        );

        if (recentEntries.length === 0) return 0;

        // Failed fetches show up as entries with 0 transfer size or very long durations
        const failedCount = recentEntries.filter(e =>
            e.transferSize === 0 || e.duration > 30000
        ).length;

        return Math.min(50, (failedCount / recentEntries.length) * 100);
    }

    /**
     * Calculate network stability score (0-100)
     */
    _calculateStabilityScore(condition) {
        let score = 100;

        // Penalize for high RTT
        if (condition.rtt > 500) score -= 30;
        else if (condition.rtt > 200) score -= 15;
        else if (condition.rtt > 100) score -= 5;

        // Penalize for high jitter
        if (condition.jitter > 100) score -= 25;
        else if (condition.jitter > 50) score -= 15;
        else if (condition.jitter > 20) score -= 5;

        // Penalize for packet loss
        score -= condition.packetLoss * 2;

        // Penalize for slow connection
        if (condition.effectiveType === 'slow-2g') score -= 30;
        else if (condition.effectiveType === '2g') score -= 20;
        else if (condition.effectiveType === '3g') score -= 10;

        // Penalize for offline
        if (!condition.isOnline) score = 0;

        return Math.max(0, Math.min(100, score));
    }

    /**
     * Classify signal strength based on metrics
     */
    _classifySignalStrength(condition) {
        if (!condition.isOnline) return 'none';
        if (condition.stabilityScore >= 80 && condition.rtt < 100) return 'excellent';
        if (condition.stabilityScore >= 60 && condition.rtt < 200) return 'good';
        if (condition.stabilityScore >= 40 && condition.rtt < 400) return 'fair';
        if (condition.stabilityScore >= 20) return 'poor';
        return 'critical';
    }

    /**
     * Start continuous polling
     */
    startPolling(interval = 1000) {
        this.pollingRate = interval;
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
        }

        this.pollingInterval = setInterval(async () => {
            await this.detect();
        }, this.pollingRate);
    }

    /**
     * Stop polling
     */
    stopPolling() {
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
            this.pollingInterval = null;
        }
    }

    /**
     * Adjust polling rate based on network stability
     */
    adjustPollingRate() {
        if (this.condition.stabilityScore < 50) {
            // Unstable network - poll more frequently
            this.startPolling(500);
        } else if (this.condition.stabilityScore < 80) {
            // Moderate stability - normal polling
            this.startPolling(1000);
        } else {
            // Stable network - poll less frequently
            this.startPolling(2000);
        }
    }

    /**
     * Online event handler
     */
    _onOnline() {
        this.condition.isOnline = true;
        this._emit('online', this.condition);
        this.detect();
    }

    /**
     * Offline event handler
     */
    _onOffline() {
        this.condition.isOnline = false;
        this.condition.stabilityScore = 0;
        this._emit('offline', this.condition);
    }

    /**
     * Connection change handler
     */
    _onConnectionChange() {
        this.detect();
        this._emit('connection-changed', this.condition);
    }

    /**
     * Get current network condition
     */
    getCondition() {
        return this.condition;
    }

    /**
     * Get RTT history for analysis
     */
    getRTTHistory() {
        return [...this.rttHistory];
    }

    /**
     * Get throughput history for analysis
     */
    getThroughputHistory() {
        return [...this.throughputHistory];
    }

    /**
     * Get detailed capability report
     */
    getCapabilityReport() {
        return {
            ...this.isSupported,
            browserInfo: {
                userAgent: navigator.userAgent,
                platform: navigator.platform,
                language: navigator.language,
                hardwareConcurrency: navigator.hardwareConcurrency,
                deviceMemory: navigator.deviceMemory,
            },
        };
    }

    /**
     * Clean up resources
     */
    destroy() {
        this.stopPolling();
        window.removeEventListener('online', this._onOnline);
        window.removeEventListener('offline', this._onOffline);

        const connection = this._getConnection();
        if (connection) {
            connection.removeEventListener('change', this._onConnectionChange);
        }

        if (this.peerConnection) {
            this.peerConnection.close();
        }
    }

    /**
     * Subscribe to events
     */
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
        return () => {
            const cbs = this.listeners.get(event);
            const idx = cbs.indexOf(callback);
            if (idx !== -1) cbs.splice(idx, 1);
        };
    }

    /**
     * Emit event
     */
    _emit(event, data) {
        (this.listeners.get(event) || []).forEach(cb => cb(data));
    }
}

export default RealNetworkDetector;
