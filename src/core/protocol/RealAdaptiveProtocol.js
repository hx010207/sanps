/**
 * SNAPS - Real Adaptive Protocol Engine
 * 
 * Responds to real network conditions detected from the device.
 * Makes autonomous decisions based on actual metrics.
 * 
 * @module core/protocol/RealAdaptiveProtocol
 */

/**
 * Adaptation events for timeline visualization
 */
export const AdaptationEventType = {
    CONGESTION_DETECTED: 'congestion_detected',
    CONGESTION_CLEARED: 'congestion_cleared',
    RATE_REDUCED: 'rate_reduced',
    RATE_INCREASED: 'rate_increased',
    TIMEOUT_ADJUSTED: 'timeout_adjusted',
    ROUTE_OPTIMIZED: 'route_optimized',
    RECOVERY_INITIATED: 'recovery_initiated',
    RECOVERY_SUCCESSFUL: 'recovery_successful',
    CONNECTION_DEGRADED: 'connection_degraded',
    CONNECTION_IMPROVED: 'connection_improved',
    OFFLINE_DETECTED: 'offline_detected',
    ONLINE_RESTORED: 'online_restored',
};

/**
 * Protocol adaptation state
 */
export const AdaptationState = {
    OPTIMAL: 'optimal',
    ADJUSTING: 'adjusting',
    DEGRADED: 'degraded',
    RECOVERING: 'recovering',
    OFFLINE: 'offline',
};

/**
 * RealAdaptiveProtocol - Self-adjusting protocol for real network conditions
 */
export class RealAdaptiveProtocol {
    constructor(config = {}) {
        // ===== Transmission Parameters =====
        this.sendRate = config.initialSendRate || 100;      // packets per second (logical)
        this.minSendRate = 10;
        this.maxSendRate = 1000;

        this.congestionWindow = config.initialCwnd || 10;
        this.minCwnd = 1;
        this.maxCwnd = 100;

        this.timeout = config.initialTimeout || 1000;       // ms
        this.minTimeout = 100;
        this.maxTimeout = 30000;

        this.retryCount = config.maxRetries || 3;

        // ===== RTT Tracking (EWMA) =====
        this.srtt = 0;                // Smoothed RTT
        this.rttvar = 0;              // RTT variance
        this.minRtt = Infinity;       // Minimum observed RTT
        this.maxRtt = 0;              // Maximum observed RTT
        this.alpha = 0.125;           // SRTT smoothing factor
        this.beta = 0.25;             // RTTVAR smoothing factor

        // ===== Congestion Detection =====
        this.congestionThreshold = 1.5;   // RTT spike ratio for congestion
        this.isCongestedFlag = false;
        this.consecutiveLossCount = 0;
        this.lossThreshold = 3;

        // ===== State =====
        this.state = AdaptationState.OPTIMAL;
        this.previousNetworkCondition = null;

        // ===== History & Events =====
        this.adaptationEvents = [];
        this.maxEventHistory = 100;
        this.metricsHistory = {
            sendRate: [],
            cwnd: [],
            timeout: [],
            rtt: [],
        };
        this.maxMetricsHistory = 200;

        // ===== Adaptation Weights =====
        this.weights = {
            rttWeight: 0.35,
            jitterWeight: 0.25,
            lossWeight: 0.25,
            stabilityWeight: 0.15,
        };

        // ===== Cooldown =====
        this.lastAdjustmentTime = 0;
        this.adjustmentCooldown = 500;   // ms between adjustments

        this.listeners = new Map();
    }

    /**
     * Main adaptation function - called when network condition changes
     * 
     * @param {NetworkCondition} condition - Current network condition
     * @returns {Object} - Adaptation result with decisions made
     */
    adapt(condition) {
        const now = Date.now();
        const decisions = [];

        // Check cooldown
        if (now - this.lastAdjustmentTime < this.adjustmentCooldown) {
            return { decisions: [], state: this.state };
        }

        // Handle offline state
        if (!condition.isOnline) {
            this._handleOffline();
            return { decisions: [this._createEvent(AdaptationEventType.OFFLINE_DETECTED)], state: this.state };
        }

        // Coming back online
        if (this.state === AdaptationState.OFFLINE && condition.isOnline) {
            this._handleOnlineRestored(condition);
            decisions.push(this._createEvent(AdaptationEventType.ONLINE_RESTORED));
        }

        // Update RTT tracking
        if (condition.rtt > 0) {
            this._updateRTT(condition.rtt);
        }

        // Detect congestion
        const wasCongested = this.isCongestedFlag;
        this.isCongestedFlag = this._detectCongestion(condition);

        if (this.isCongestedFlag && !wasCongested) {
            decisions.push(this._handleCongestionDetected(condition));
        } else if (!this.isCongestedFlag && wasCongested) {
            decisions.push(this._handleCongestionCleared(condition));
        }

        // Adjust send rate based on conditions
        const rateDecision = this._adjustSendRate(condition);
        if (rateDecision) decisions.push(rateDecision);

        // Adjust timeout based on RTT
        const timeoutDecision = this._adjustTimeout(condition);
        if (timeoutDecision) decisions.push(timeoutDecision);

        // Adjust congestion window
        const cwndDecision = this._adjustCongestionWindow(condition);
        if (cwndDecision) decisions.push(cwndDecision);

        // Check for connection quality changes
        const qualityDecision = this._checkConnectionQuality(condition);
        if (qualityDecision) decisions.push(qualityDecision);

        // Update state
        this._updateState(condition);

        // Record metrics
        this._recordMetrics();

        // Store previous condition
        this.previousNetworkCondition = condition;
        this.lastAdjustmentTime = now;

        // Emit adaptation event
        if (decisions.length > 0) {
            this._emit('adapted', {
                decisions,
                state: this.state,
                parameters: this.getParameters(),
            });
        }

        return { decisions, state: this.state };
    }

    /**
     * Update RTT estimation using EWMA (Jacobson/Karels algorithm)
     */
    _updateRTT(measuredRtt) {
        // Track min/max
        this.minRtt = Math.min(this.minRtt, measuredRtt);
        this.maxRtt = Math.max(this.maxRtt, measuredRtt);

        if (this.srtt === 0) {
            // First measurement
            this.srtt = measuredRtt;
            this.rttvar = measuredRtt / 2;
        } else {
            // EWMA update
            const rttDiff = Math.abs(this.srtt - measuredRtt);
            this.rttvar = (1 - this.beta) * this.rttvar + this.beta * rttDiff;
            this.srtt = (1 - this.alpha) * this.srtt + this.alpha * measuredRtt;
        }

        // Record RTT history
        this.metricsHistory.rtt.push({
            time: Date.now(),
            measured: measuredRtt,
            smoothed: this.srtt,
        });
        if (this.metricsHistory.rtt.length > this.maxMetricsHistory) {
            this.metricsHistory.rtt.shift();
        }
    }

    /**
     * Detect congestion based on multiple signals
     */
    _detectCongestion(condition) {
        // Signal 1: RTT spike (current RTT much higher than smoothed)
        const rttSpike = this.srtt > 0 && condition.rtt > this.srtt * this.congestionThreshold;

        // Signal 2: High jitter
        const highJitter = condition.jitter > 50;

        // Signal 3: Packet loss
        const significantLoss = condition.packetLoss > 2;

        // Signal 4: Low stability
        const unstable = condition.stabilityScore < 50;

        // Signal 5: Effective type degradation
        const degradedConnection = ['slow-2g', '2g'].includes(condition.effectiveType);

        // Weighted decision
        let congestionScore = 0;
        if (rttSpike) congestionScore += 30;
        if (highJitter) congestionScore += 20;
        if (significantLoss) congestionScore += 25;
        if (unstable) congestionScore += 15;
        if (degradedConnection) congestionScore += 10;

        return congestionScore >= 40;
    }

    /**
     * Handle congestion detected
     */
    _handleCongestionDetected(condition) {
        // Multiplicative decrease
        this.sendRate = Math.max(this.minSendRate, this.sendRate * 0.5);
        this.congestionWindow = Math.max(this.minCwnd, Math.floor(this.congestionWindow / 2));
        this.state = AdaptationState.ADJUSTING;

        const event = this._createEvent(AdaptationEventType.CONGESTION_DETECTED, {
            reason: 'Network congestion detected',
            rtt: condition.rtt,
            srtt: this.srtt,
            jitter: condition.jitter,
            newSendRate: this.sendRate,
            newCwnd: this.congestionWindow,
        });

        this._emit('congestion', { detected: true, condition, event });
        return event;
    }

    /**
     * Handle congestion cleared
     */
    _handleCongestionCleared(condition) {
        this.state = AdaptationState.RECOVERING;

        const event = this._createEvent(AdaptationEventType.CONGESTION_CLEARED, {
            reason: 'Network conditions improved',
            stabilityScore: condition.stabilityScore,
        });

        return event;
    }

    /**
     * Adjust send rate based on network conditions
     */
    _adjustSendRate(condition) {
        const oldRate = this.sendRate;

        if (this.isCongestedFlag) {
            // Already reduced in congestion handler
            return null;
        }

        if (this.state === AdaptationState.RECOVERING) {
            // Additive increase during recovery
            const increment = Math.max(1, this.sendRate * 0.1);
            this.sendRate = Math.min(this.maxSendRate, this.sendRate + increment);

            if (condition.stabilityScore >= 80) {
                this.state = AdaptationState.OPTIMAL;
                return this._createEvent(AdaptationEventType.RECOVERY_SUCCESSFUL, {
                    newSendRate: this.sendRate,
                    stabilityScore: condition.stabilityScore,
                });
            }
        }

        if (this.state === AdaptationState.OPTIMAL) {
            // Gradual increase in good conditions
            if (condition.stabilityScore >= 90 && condition.rtt < 100) {
                this.sendRate = Math.min(this.maxSendRate, this.sendRate * 1.05);
            }
        }

        // Scale rate based on effective connection type
        const typeMultiplier = this._getConnectionTypeMultiplier(condition.effectiveType);
        const targetRate = this.maxSendRate * typeMultiplier;

        if (this.sendRate > targetRate) {
            this.sendRate = Math.max(this.minSendRate, targetRate);
        }

        if (Math.abs(oldRate - this.sendRate) > 5) {
            return this._createEvent(
                this.sendRate > oldRate ? AdaptationEventType.RATE_INCREASED : AdaptationEventType.RATE_REDUCED,
                { oldRate, newRate: this.sendRate, reason: 'Adaptive rate adjustment' }
            );
        }

        return null;
    }

    /**
     * Get rate multiplier based on connection type
     */
    _getConnectionTypeMultiplier(effectiveType) {
        switch (effectiveType) {
            case '4g': return 1.0;
            case '3g': return 0.5;
            case '2g': return 0.2;
            case 'slow-2g': return 0.1;
            default: return 0.7;
        }
    }

    /**
     * Adjust timeout based on RTT measurements
     */
    _adjustTimeout(condition) {
        const oldTimeout = this.timeout;

        if (this.srtt > 0) {
            // TCP-style RTO calculation: SRTT + 4 * RTTVAR
            let newTimeout = this.srtt + 4 * this.rttvar;

            // Add buffer for unstable connections
            if (condition.stabilityScore < 70) {
                newTimeout *= 1.5;
            }

            // Clamp to valid range
            newTimeout = Math.max(this.minTimeout, Math.min(this.maxTimeout, newTimeout));

            // Only update if significantly different (>10% change)
            if (Math.abs(newTimeout - this.timeout) / this.timeout > 0.1) {
                this.timeout = newTimeout;

                return this._createEvent(AdaptationEventType.TIMEOUT_ADJUSTED, {
                    oldTimeout,
                    newTimeout: this.timeout,
                    srtt: this.srtt,
                    rttvar: this.rttvar,
                });
            }
        }

        return null;
    }

    /**
     * Adjust congestion window
     */
    _adjustCongestionWindow(condition) {
        const oldCwnd = this.congestionWindow;

        if (this.isCongestedFlag) {
            // Already reduced in congestion handler
            return null;
        }

        if (this.state === AdaptationState.OPTIMAL && condition.stabilityScore >= 80) {
            // Additive increase
            this.congestionWindow = Math.min(this.maxCwnd, this.congestionWindow + 1);
        } else if (condition.stabilityScore < 50) {
            // Reduce for unstable connections
            this.congestionWindow = Math.max(this.minCwnd, this.congestionWindow - 1);
        }

        if (oldCwnd !== this.congestionWindow) {
            this._recordMetrics();
        }

        return null;
    }

    /**
     * Check for significant connection quality changes
     */
    _checkConnectionQuality(condition) {
        if (!this.previousNetworkCondition) return null;

        const prevScore = this.previousNetworkCondition.stabilityScore;
        const currScore = condition.stabilityScore;
        const diff = currScore - prevScore;

        // Significant degradation
        if (diff <= -20) {
            return this._createEvent(AdaptationEventType.CONNECTION_DEGRADED, {
                previousScore: prevScore,
                currentScore: currScore,
                effectiveType: condition.effectiveType,
            });
        }

        // Significant improvement
        if (diff >= 20) {
            return this._createEvent(AdaptationEventType.CONNECTION_IMPROVED, {
                previousScore: prevScore,
                currentScore: currScore,
                effectiveType: condition.effectiveType,
            });
        }

        return null;
    }

    /**
     * Handle offline state
     */
    _handleOffline() {
        this.state = AdaptationState.OFFLINE;
        this.sendRate = 0;
        this.congestionWindow = 0;
    }

    /**
     * Handle coming back online
     */
    _handleOnlineRestored(condition) {
        this.state = AdaptationState.RECOVERING;
        this.sendRate = this.minSendRate * 2;
        this.congestionWindow = this.minCwnd * 2;
        this.consecutiveLossCount = 0;
        this.isCongestedFlag = false;
    }

    /**
     * Update protocol state based on conditions
     */
    _updateState(condition) {
        if (!condition.isOnline) {
            this.state = AdaptationState.OFFLINE;
        } else if (this.isCongestedFlag) {
            this.state = AdaptationState.ADJUSTING;
        } else if (condition.stabilityScore >= 80 && !this.isCongestedFlag) {
            this.state = AdaptationState.OPTIMAL;
        } else if (this.state === AdaptationState.ADJUSTING && condition.stabilityScore >= 60) {
            this.state = AdaptationState.RECOVERING;
        } else if (condition.stabilityScore < 50) {
            this.state = AdaptationState.DEGRADED;
        }
    }

    /**
     * Record current parameters to history
     */
    _recordMetrics() {
        const now = Date.now();

        this.metricsHistory.sendRate.push({ time: now, value: this.sendRate });
        this.metricsHistory.cwnd.push({ time: now, value: this.congestionWindow });
        this.metricsHistory.timeout.push({ time: now, value: this.timeout });

        // Trim histories
        Object.keys(this.metricsHistory).forEach(key => {
            if (this.metricsHistory[key].length > this.maxMetricsHistory) {
                this.metricsHistory[key].shift();
            }
        });
    }

    /**
     * Create an adaptation event
     */
    _createEvent(type, details = {}) {
        const event = {
            id: `event-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type,
            timestamp: Date.now(),
            details,
            state: this.state,
        };

        this.adaptationEvents.push(event);
        if (this.adaptationEvents.length > this.maxEventHistory) {
            this.adaptationEvents.shift();
        }

        this._emit('event', event);
        return event;
    }

    /**
     * Get current protocol parameters
     */
    getParameters() {
        return {
            sendRate: this.sendRate,
            congestionWindow: this.congestionWindow,
            timeout: this.timeout,
            retryCount: this.retryCount,
            srtt: this.srtt,
            rttvar: this.rttvar,
            minRtt: this.minRtt === Infinity ? 0 : this.minRtt,
            maxRtt: this.maxRtt,
            state: this.state,
            isCongested: this.isCongestedFlag,
        };
    }

    /**
     * Get adaptation events timeline
     */
    getEventTimeline() {
        return [...this.adaptationEvents];
    }

    /**
     * Get metrics history
     */
    getMetricsHistory() {
        return { ...this.metricsHistory };
    }

    /**
     * Reset protocol to initial state
     */
    reset() {
        this.sendRate = 100;
        this.congestionWindow = 10;
        this.timeout = 1000;
        this.srtt = 0;
        this.rttvar = 0;
        this.minRtt = Infinity;
        this.maxRtt = 0;
        this.isCongestedFlag = false;
        this.consecutiveLossCount = 0;
        this.state = AdaptationState.OPTIMAL;
        this.previousNetworkCondition = null;
        this.adaptationEvents = [];
        this.metricsHistory = { sendRate: [], cwnd: [], timeout: [], rtt: [] };

        this._emit('reset', this.getParameters());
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

export default RealAdaptiveProtocol;
