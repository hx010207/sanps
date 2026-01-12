/**
 * SNAPS - Predictive Network Intelligence Engine
 * 
 * Provides trend analysis, congestion prediction, and proactive adaptation.
 * Uses statistical methods to forecast network degradation before it occurs.
 * 
 * @module core/intelligence/PredictiveEngine
 */

/**
 * Prediction confidence levels
 */
export const PredictionConfidence = {
    HIGH: 'high',       // 80%+ confidence
    MEDIUM: 'medium',   // 50-80% confidence  
    LOW: 'low',         // <50% confidence
};

/**
 * Prediction types
 */
export const PredictionType = {
    CONGESTION_IMMINENT: 'congestion_imminent',
    RTT_SPIKE: 'rtt_spike',
    BANDWIDTH_DROP: 'bandwidth_drop',
    STABILITY_DECLINE: 'stability_decline',
    RECOVERY_EXPECTED: 'recovery_expected',
    NETWORK_IMPROVING: 'network_improving',
};

/**
 * PredictiveEngine - Forecasts network conditions
 */
export class PredictiveEngine {
    constructor(config = {}) {
        // Configuration
        this.windowSize = config.windowSize || 20;        // Samples for trend analysis
        this.predictionHorizon = config.horizon || 5000;  // ms into future
        this.sensitivityThreshold = config.sensitivity || 0.15;

        // Historical data
        this.rttHistory = [];
        this.throughputHistory = [];
        this.stabilityHistory = [];
        this.jitterHistory = [];

        // Trend state
        this.trends = {
            rtt: { slope: 0, direction: 'stable', confidence: 0 },
            throughput: { slope: 0, direction: 'stable', confidence: 0 },
            stability: { slope: 0, direction: 'stable', confidence: 0 },
            jitter: { slope: 0, direction: 'stable', confidence: 0 },
        };

        // Current predictions
        this.predictions = [];
        this.maxPredictions = 10;

        // Proactive actions taken
        this.proactiveActions = [];

        // Session learning
        this.networkFingerprint = {
            avgRtt: 0,
            avgThroughput: 0,
            avgStability: 0,
            volatility: 0,
            connectionType: 'unknown',
            peakHours: [],
            commonIssues: [],
        };

        this.listeners = new Map();
    }

    /**
     * Process new network condition and update predictions
     * 
     * @param {NetworkCondition} condition - Current network state
     * @returns {Array} - New predictions generated
     */
    analyze(condition) {
        const timestamp = Date.now();

        // Record data points
        this._recordDataPoint('rtt', timestamp, condition.rtt);
        this._recordDataPoint('throughput', timestamp, condition.downlink);
        this._recordDataPoint('stability', timestamp, condition.stabilityScore);
        this._recordDataPoint('jitter', timestamp, condition.jitter);

        // Calculate trends
        this._updateTrends();

        // Generate predictions
        const newPredictions = this._generatePredictions(condition);

        // Update network fingerprint
        this._updateFingerprint(condition);

        // Emit analysis event
        this._emit('analyzed', {
            trends: this.trends,
            predictions: newPredictions,
            fingerprint: this.networkFingerprint,
        });

        return newPredictions;
    }

    /**
     * Record a data point to history
     */
    _recordDataPoint(metric, timestamp, value) {
        const history = this[`${metric}History`];
        history.push({ time: timestamp, value });

        // Keep only recent history
        while (history.length > this.windowSize * 3) {
            history.shift();
        }
    }

    /**
     * Update trend calculations using linear regression
     */
    _updateTrends() {
        ['rtt', 'throughput', 'stability', 'jitter'].forEach(metric => {
            const history = this[`${metric}History`];

            if (history.length < 5) {
                this.trends[metric] = { slope: 0, direction: 'stable', confidence: 0 };
                return;
            }

            // Get recent window
            const recent = history.slice(-this.windowSize);

            // Linear regression
            const regression = this._linearRegression(recent);

            // Determine direction
            let direction = 'stable';
            const normalizedSlope = regression.slope / (this._getMean(recent.map(d => d.value)) || 1);

            if (Math.abs(normalizedSlope) > this.sensitivityThreshold) {
                if (metric === 'stability' || metric === 'throughput') {
                    direction = normalizedSlope > 0 ? 'improving' : 'declining';
                } else {
                    direction = normalizedSlope > 0 ? 'increasing' : 'decreasing';
                }
            }

            this.trends[metric] = {
                slope: regression.slope,
                direction,
                confidence: regression.r2,
                predicted: regression.predict(Date.now() + this.predictionHorizon),
            };
        });
    }

    /**
     * Linear regression calculation
     */
    _linearRegression(data) {
        const n = data.length;
        if (n < 2) return { slope: 0, intercept: 0, r2: 0, predict: () => 0 };

        // Normalize timestamps
        const t0 = data[0].time;
        const points = data.map(d => ({ x: (d.time - t0) / 1000, y: d.value }));

        // Calculate means
        const xMean = points.reduce((s, p) => s + p.x, 0) / n;
        const yMean = points.reduce((s, p) => s + p.y, 0) / n;

        // Calculate slope and intercept
        let numerator = 0;
        let denominator = 0;
        let ssTotal = 0;

        points.forEach(p => {
            numerator += (p.x - xMean) * (p.y - yMean);
            denominator += Math.pow(p.x - xMean, 2);
            ssTotal += Math.pow(p.y - yMean, 2);
        });

        const slope = denominator !== 0 ? numerator / denominator : 0;
        const intercept = yMean - slope * xMean;

        // Calculate R² (coefficient of determination)
        let ssResidual = 0;
        points.forEach(p => {
            const predicted = slope * p.x + intercept;
            ssResidual += Math.pow(p.y - predicted, 2);
        });

        const r2 = ssTotal !== 0 ? 1 - (ssResidual / ssTotal) : 0;

        return {
            slope,
            intercept,
            r2: Math.max(0, Math.min(1, r2)),
            predict: (timestamp) => {
                const x = (timestamp - t0) / 1000;
                return slope * x + intercept;
            },
        };
    }

    /**
     * Generate predictions based on trends
     */
    _generatePredictions(condition) {
        const newPredictions = [];
        const now = Date.now();

        // Congestion prediction
        if (this.trends.rtt.direction === 'increasing' &&
            this.trends.rtt.confidence > 0.5) {
            const predictedRtt = this.trends.rtt.predicted;
            const currentRtt = condition.rtt;

            if (predictedRtt > currentRtt * 1.5) {
                newPredictions.push(this._createPrediction(
                    PredictionType.CONGESTION_IMMINENT,
                    'RTT trending upward - congestion likely in next few seconds',
                    this.trends.rtt.confidence,
                    { currentRtt, predictedRtt, timeToImpact: this.predictionHorizon }
                ));
            }
        }

        // RTT spike prediction
        if (this.trends.jitter.direction === 'increasing' &&
            this.trends.jitter.confidence > 0.4) {
            newPredictions.push(this._createPrediction(
                PredictionType.RTT_SPIKE,
                'Jitter increasing - RTT spikes expected',
                this.trends.jitter.confidence,
                { currentJitter: condition.jitter, trend: this.trends.jitter.slope }
            ));
        }

        // Bandwidth drop prediction
        if (this.trends.throughput.direction === 'declining' &&
            this.trends.throughput.confidence > 0.5) {
            const predictedBw = this.trends.throughput.predicted;
            newPredictions.push(this._createPrediction(
                PredictionType.BANDWIDTH_DROP,
                'Bandwidth trending down - may need rate reduction',
                this.trends.throughput.confidence,
                { currentBandwidth: condition.downlink, predictedBandwidth: Math.max(0, predictedBw) }
            ));
        }

        // Stability decline prediction
        if (this.trends.stability.direction === 'declining' &&
            this.trends.stability.confidence > 0.5) {
            newPredictions.push(this._createPrediction(
                PredictionType.STABILITY_DECLINE,
                'Network stability declining - proactive measures recommended',
                this.trends.stability.confidence,
                { currentStability: condition.stabilityScore, predictedStability: this.trends.stability.predicted }
            ));
        }

        // Recovery prediction
        if (condition.stabilityScore < 70 &&
            this.trends.stability.direction === 'improving' &&
            this.trends.stability.confidence > 0.4) {
            newPredictions.push(this._createPrediction(
                PredictionType.RECOVERY_EXPECTED,
                'Network conditions improving - recovery expected',
                this.trends.stability.confidence,
                { currentStability: condition.stabilityScore }
            ));
        }

        // Network improving prediction
        if (this.trends.rtt.direction === 'decreasing' &&
            this.trends.throughput.direction === 'improving' &&
            this.trends.rtt.confidence > 0.4) {
            newPredictions.push(this._createPrediction(
                PredictionType.NETWORK_IMPROVING,
                'Network performance improving across metrics',
                (this.trends.rtt.confidence + this.trends.throughput.confidence) / 2,
                {}
            ));
        }

        // Store predictions
        newPredictions.forEach(p => {
            this.predictions.push(p);
            this._emit('prediction', p);
        });

        // Trim old predictions
        while (this.predictions.length > this.maxPredictions) {
            this.predictions.shift();
        }

        return newPredictions;
    }

    /**
     * Create a prediction object
     */
    _createPrediction(type, message, confidence, details) {
        return {
            id: `pred-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type,
            message,
            confidence: this._classifyConfidence(confidence),
            confidenceValue: confidence,
            details,
            timestamp: Date.now(),
            expiresAt: Date.now() + this.predictionHorizon,
        };
    }

    /**
     * Classify confidence level
     */
    _classifyConfidence(value) {
        if (value >= 0.8) return PredictionConfidence.HIGH;
        if (value >= 0.5) return PredictionConfidence.MEDIUM;
        return PredictionConfidence.LOW;
    }

    /**
     * Update network fingerprint for session learning
     */
    _updateFingerprint(condition) {
        const fp = this.networkFingerprint;

        // Running averages
        const alpha = 0.1; // Smoothing factor
        fp.avgRtt = fp.avgRtt === 0 ? condition.rtt : (1 - alpha) * fp.avgRtt + alpha * condition.rtt;
        fp.avgThroughput = fp.avgThroughput === 0 ? condition.downlink : (1 - alpha) * fp.avgThroughput + alpha * condition.downlink;
        fp.avgStability = fp.avgStability === 0 ? condition.stabilityScore : (1 - alpha) * fp.avgStability + alpha * condition.stabilityScore;

        // Calculate volatility (average of trend magnitudes)
        const volatility = (
            Math.abs(this.trends.rtt.slope) +
            Math.abs(this.trends.throughput.slope) +
            Math.abs(this.trends.jitter.slope)
        ) / 3;
        fp.volatility = (1 - alpha) * fp.volatility + alpha * volatility;

        // Update connection type
        fp.connectionType = condition.connectionType;

        // Track common issues
        if (condition.rtt > 200 && !fp.commonIssues.includes('high_latency')) {
            fp.commonIssues.push('high_latency');
        }
        if (condition.packetLoss > 5 && !fp.commonIssues.includes('packet_loss')) {
            fp.commonIssues.push('packet_loss');
        }
        if (condition.jitter > 50 && !fp.commonIssues.includes('high_jitter')) {
            fp.commonIssues.push('high_jitter');
        }
    }

    /**
     * Get recommended proactive action based on predictions
     */
    getRecommendedAction() {
        const activePredictions = this.predictions.filter(p => p.expiresAt > Date.now());

        if (activePredictions.length === 0) {
            return null;
        }

        // Prioritize by type
        const congestion = activePredictions.find(p => p.type === PredictionType.CONGESTION_IMMINENT);
        if (congestion) {
            return {
                action: 'reduce_rate',
                reason: congestion.message,
                prediction: congestion,
                reduction: 0.3, // Reduce by 30%
            };
        }

        const rttSpike = activePredictions.find(p => p.type === PredictionType.RTT_SPIKE);
        if (rttSpike) {
            return {
                action: 'increase_timeout',
                reason: rttSpike.message,
                prediction: rttSpike,
                increase: 1.5, // Increase by 50%
            };
        }

        const bwDrop = activePredictions.find(p => p.type === PredictionType.BANDWIDTH_DROP);
        if (bwDrop) {
            return {
                action: 'reduce_rate',
                reason: bwDrop.message,
                prediction: bwDrop,
                reduction: 0.2,
            };
        }

        return null;
    }

    /**
     * Record that a proactive action was taken
     */
    recordProactiveAction(action, result) {
        this.proactiveActions.push({
            ...action,
            result,
            timestamp: Date.now(),
        });

        this._emit('proactive-action', { action, result });
    }

    /**
     * Get utility methods
     */
    _getMean(values) {
        return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
    }

    /**
     * Get current state
     */
    getState() {
        return {
            trends: { ...this.trends },
            predictions: [...this.predictions].filter(p => p.expiresAt > Date.now()),
            fingerprint: { ...this.networkFingerprint },
            proactiveActions: [...this.proactiveActions].slice(-20),
        };
    }

    /**
     * Reset the engine
     */
    reset() {
        this.rttHistory = [];
        this.throughputHistory = [];
        this.stabilityHistory = [];
        this.jitterHistory = [];
        this.predictions = [];
        this.proactiveActions = [];
        this.trends = {
            rtt: { slope: 0, direction: 'stable', confidence: 0 },
            throughput: { slope: 0, direction: 'stable', confidence: 0 },
            stability: { slope: 0, direction: 'stable', confidence: 0 },
            jitter: { slope: 0, direction: 'stable', confidence: 0 },
        };
        this._emit('reset');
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

    _emit(event, data) {
        (this.listeners.get(event) || []).forEach(cb => cb(data));
    }
}

export default PredictiveEngine;
