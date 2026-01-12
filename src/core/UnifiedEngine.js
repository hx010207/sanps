/**
 * SNAPS - Unified Engine (Real + Simulation Mode)
 * 
 * Provides a unified interface that supports both:
 * 1. REAL MODE - Uses actual device network conditions
 * 2. SIMULATION MODE - Uses simulated network topology
 * 
 * @module core/UnifiedEngine
 */

import { RealNetworkDetector } from './network/RealNetworkDetector.js';
import { RealAdaptiveProtocol, AdaptationEventType } from './protocol/RealAdaptiveProtocol.js';
import { SimulationEngine } from './simulation/SimulationEngine.js';

export const OperatingMode = {
    REAL: 'real',
    SIMULATION: 'simulation',
};

/**
 * UnifiedEngine - Combines real network detection with simulation
 */
export class UnifiedEngine {
    constructor() {
        // Operating mode
        this.mode = OperatingMode.REAL;

        // Real network components
        this.networkDetector = new RealNetworkDetector();
        this.realProtocol = new RealAdaptiveProtocol();

        // Simulation components
        this.simulationEngine = new SimulationEngine();

        // Unified state
        this.isRunning = false;
        this.startTime = 0;

        // Metrics history (unified)
        this.unifiedMetrics = {
            rtt: [],
            throughput: [],
            stability: [],
            adaptations: [],
        };
        this.maxHistory = 300;

        // Update interval for real mode
        this.updateInterval = null;
        this.updateRate = 100; // ms

        // Event listeners
        this.listeners = new Map();

        // Bind methods
        this._onNetworkDetected = this._onNetworkDetected.bind(this);
        this._onProtocolAdapted = this._onProtocolAdapted.bind(this);
    }

    /**
     * Initialize the engine
     */
    async initialize(mode = OperatingMode.REAL) {
        this.mode = mode;

        if (mode === OperatingMode.REAL) {
            // Initialize real network detection
            await this.networkDetector.initialize();

            // Subscribe to network events
            this.networkDetector.on('detected', this._onNetworkDetected);
            this.realProtocol.on('adapted', this._onProtocolAdapted);
            this.realProtocol.on('event', (event) => this._emit('adaptation-event', event));

            this._emit('initialized', {
                mode: 'real',
                capabilities: this.networkDetector.getCapabilityReport(),
                initialCondition: this.networkDetector.getCondition(),
            });
        } else {
            // Initialize simulation
            this.simulationEngine.initialize('mesh');

            this._emit('initialized', {
                mode: 'simulation',
                topology: 'mesh',
            });
        }

        return this.getState();
    }

    /**
     * Start the engine
     */
    start() {
        if (this.isRunning) return;

        this.isRunning = true;
        this.startTime = Date.now();

        if (this.mode === OperatingMode.REAL) {
            // Start real-time updates
            this.networkDetector.startPolling(1000);

            this.updateInterval = setInterval(() => {
                this._updateRealMode();
            }, this.updateRate);
        } else {
            // Start simulation
            this.simulationEngine.start();
        }

        this._emit('started', { mode: this.mode });
    }

    /**
     * Pause/stop the engine
     */
    stop() {
        if (!this.isRunning) return;

        this.isRunning = false;

        if (this.mode === OperatingMode.REAL) {
            this.networkDetector.stopPolling();
            if (this.updateInterval) {
                clearInterval(this.updateInterval);
                this.updateInterval = null;
            }
        } else {
            this.simulationEngine.pause();
        }

        this._emit('stopped', { mode: this.mode });
    }

    /**
     * Reset the engine
     */
    reset() {
        this.stop();

        if (this.mode === OperatingMode.REAL) {
            this.realProtocol.reset();
        } else {
            this.simulationEngine.reset();
        }

        this.unifiedMetrics = {
            rtt: [],
            throughput: [],
            stability: [],
            adaptations: [],
        };

        this._emit('reset', { mode: this.mode });
    }

    /**
     * Switch operating mode
     */
    async switchMode(newMode) {
        if (newMode === this.mode) return;

        // Stop current mode
        this.stop();
        this.reset();

        // Switch and initialize
        await this.initialize(newMode);

        this._emit('mode-switched', { mode: newMode });

        return this.getState();
    }

    /**
     * Update real mode (called on interval)
     */
    _updateRealMode() {
        const condition = this.networkDetector.getCondition();
        const elapsedTime = Date.now() - this.startTime;

        // Record unified metrics
        this._recordMetric('rtt', elapsedTime, condition.rtt);
        this._recordMetric('throughput', elapsedTime, condition.downlink);
        this._recordMetric('stability', elapsedTime, condition.stabilityScore);

        // Emit tick event (similar to simulation)
        this._emit('tick', {
            mode: 'real',
            time: elapsedTime,
            networkCondition: condition,
            protocolState: this.realProtocol.getParameters(),
            metrics: this.unifiedMetrics,
        });
    }

    /**
     * Handle network detection event
     */
    _onNetworkDetected(condition) {
        // Trigger protocol adaptation
        const result = this.realProtocol.adapt(condition);

        this._emit('network-detected', {
            condition,
            adaptationResult: result,
        });
    }

    /**
     * Handle protocol adaptation event
     */
    _onProtocolAdapted(data) {
        this._emit('protocol-adapted', data);
    }

    /**
     * Record metric to history
     */
    _recordMetric(name, time, value) {
        this.unifiedMetrics[name].push({ time, value });
        if (this.unifiedMetrics[name].length > this.maxHistory) {
            this.unifiedMetrics[name].shift();
        }
    }

    /**
     * Inject artificial network condition (for testing)
     */
    injectCondition(partialCondition) {
        if (this.mode !== OperatingMode.REAL) return;

        const condition = {
            ...this.networkDetector.getCondition(),
            ...partialCondition,
            timestamp: Date.now(),
        };

        // Force adaptation with injected condition
        const result = this.realProtocol.adapt(condition);

        this._emit('condition-injected', {
            condition,
            adaptationResult: result,
        });
    }

    /**
     * Simulate bandwidth limit
     */
    simulateBandwidthLimit(limitMbps) {
        this.injectCondition({
            downlink: limitMbps,
            effectiveType: limitMbps < 1 ? '2g' : limitMbps < 5 ? '3g' : '4g',
            stabilityScore: Math.min(100, limitMbps * 10),
        });
    }

    /**
     * Simulate high latency
     */
    simulateHighLatency(rttMs) {
        this.injectCondition({
            rtt: rttMs,
            jitter: rttMs * 0.3,
            stabilityScore: Math.max(0, 100 - rttMs / 5),
        });
    }

    /**
     * Simulate packet loss
     */
    simulatePacketLoss(lossPercent) {
        this.injectCondition({
            packetLoss: lossPercent,
            stabilityScore: Math.max(0, 100 - lossPercent * 3),
        });
    }

    /**
     * Simulation mode controls (delegate to SimulationEngine)
     */
    setSimulationTopology(topology) {
        if (this.mode !== OperatingMode.SIMULATION) return;
        this.simulationEngine.reset();
        this.simulationEngine.initialize(topology);
    }

    setSimulationTrafficRate(rate) {
        if (this.mode !== OperatingMode.SIMULATION) return;
        this.simulationEngine.setTrafficRate(rate);
    }

    runSimulationScenario(scenario) {
        if (this.mode !== OperatingMode.SIMULATION) return;
        this.simulationEngine.runScenario(scenario);
    }

    failSimulationLink(linkId) {
        if (this.mode !== OperatingMode.SIMULATION) return;
        this.simulationEngine.failLink(linkId);
    }

    /**
     * Get unified state
     */
    getState() {
        if (this.mode === OperatingMode.REAL) {
            return {
                mode: 'real',
                isRunning: this.isRunning,
                elapsedTime: this.isRunning ? Date.now() - this.startTime : 0,
                networkCondition: this.networkDetector.getCondition(),
                protocolState: this.realProtocol.getParameters(),
                adaptationEvents: this.realProtocol.getEventTimeline(),
                metrics: this.unifiedMetrics,
                capabilities: this.networkDetector.getCapabilityReport(),
            };
        } else {
            const simState = this.simulationEngine.getState();
            return {
                mode: 'simulation',
                isRunning: this.isRunning,
                ...simState,
            };
        }
    }

    /**
     * Get comparison data (SNAPS vs Static for real mode)
     */
    getComparison() {
        if (this.mode === OperatingMode.REAL) {
            const protocol = this.realProtocol.getParameters();
            const condition = this.networkDetector.getCondition();

            // Calculate what static protocol would do
            const staticParams = {
                sendRate: 100, // Fixed
                congestionWindow: 10, // Fixed
                timeout: 2000, // Fixed
                wouldHavePacketLoss: condition.packetLoss * 1.5, // No adaptation = more loss
                wouldHaveLatency: condition.rtt * 1.2, // No optimization
            };

            // Calculate improvement
            const rateImprovement = ((protocol.sendRate - staticParams.sendRate) / staticParams.sendRate * 100).toFixed(1);
            const latencyReduction = ((staticParams.wouldHaveLatency - protocol.srtt) / staticParams.wouldHaveLatency * 100).toFixed(1);

            return {
                adaptive: protocol,
                static: staticParams,
                improvement: {
                    rateChange: `${rateImprovement}%`,
                    latencyReduction: `${latencyReduction}%`,
                    stateOptimal: protocol.state === 'optimal',
                },
            };
        } else {
            const simState = this.simulationEngine.getState();
            return {
                adaptive: simState.adaptiveProtocol,
                static: simState.staticProtocol,
            };
        }
    }

    /**
     * Clean up
     */
    destroy() {
        this.stop();
        this.networkDetector.destroy();
        this.listeners.clear();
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

export default UnifiedEngine;
