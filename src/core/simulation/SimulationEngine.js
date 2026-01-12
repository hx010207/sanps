/**
 * SNAPS - Simulation Engine
 * Core simulation controller managing the network and protocols
 * @module core/simulation/SimulationEngine
 */

import { NetworkGraph, LinkStatus } from '../network/NetworkGraph.js';
import { AdaptiveProtocol } from '../protocol/AdaptiveProtocol.js';
import { StaticProtocol } from '../protocol/StaticProtocol.js';
import { v4 as uuidv4 } from 'uuid';

export const SimulationState = {
    IDLE: 'idle',
    RUNNING: 'running',
    PAUSED: 'paused',
};

export class SimulationEngine {
    constructor() {
        this.graph = new NetworkGraph();
        this.adaptiveProtocol = new AdaptiveProtocol();
        this.staticProtocol = new StaticProtocol();

        this.state = SimulationState.IDLE;
        this.tickRate = 50; // ms per tick
        this.tickCount = 0;
        this.intervalId = null;

        // Traffic generation
        this.trafficSources = [];
        this.activePackets = new Map();
        this.packetIdCounter = 0;

        // Metrics history
        this.metricsHistory = {
            adaptive: { throughput: [], latency: [], loss: [], cwnd: [] },
            static: { throughput: [], latency: [], loss: [] },
            network: { utilization: [], congestion: [] },
        };
        this.maxHistoryLength = 200;

        // Scenario state
        this.activeScenario = null;
        this.scenarioStep = 0;

        this.listeners = new Map();
    }

    initialize(topology = 'mesh') {
        this.graph.initializePreset(topology);
        this.adaptiveProtocol.reset();
        this.staticProtocol.reset();
        this._setupDefaultTrafficSources();
        this._emit('initialized', { topology, state: this.getState() });
    }

    _setupDefaultTrafficSources() {
        const nodes = Array.from(this.graph.nodes.values());
        const hosts = nodes.filter(n => n.type === 'host');
        const servers = nodes.filter(n => n.type === 'server');

        if (hosts.length > 0 && servers.length > 0) {
            this.trafficSources = [{
                id: 'default-flow',
                source: hosts[0].id,
                destination: servers[0].id,
                rate: 10, // packets per second
                active: true,
            }];
        }
    }

    start() {
        if (this.state === SimulationState.RUNNING) return;

        this.state = SimulationState.RUNNING;
        this.intervalId = setInterval(() => this._tick(), this.tickRate);
        this._emit('started', this.getState());
    }

    pause() {
        if (this.state !== SimulationState.RUNNING) return;

        this.state = SimulationState.PAUSED;
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this._emit('paused', this.getState());
    }

    reset() {
        this.pause();
        this.state = SimulationState.IDLE;
        this.tickCount = 0;
        this.activePackets.clear();
        this.packetIdCounter = 0;
        this.adaptiveProtocol.reset();
        this.staticProtocol.reset();
        this.metricsHistory = {
            adaptive: { throughput: [], latency: [], loss: [], cwnd: [] },
            static: { throughput: [], latency: [], loss: [] },
            network: { utilization: [], congestion: [] },
        };
        this.activeScenario = null;
        this.scenarioStep = 0;

        // Reset link states
        for (const [, link] of this.graph.links) {
            link.utilization = 0;
            link.currentLatency = link.latency;
            link.currentPacketLoss = link.packetLoss;
            link.status = LinkStatus.ACTIVE;
            link.packetsInFlight = 0;
        }

        this._emit('reset', this.getState());
    }

    _tick() {
        this.tickCount++;
        const time = this.tickCount * this.tickRate;

        // Process scenario events
        if (this.activeScenario) {
            this._processScenarioStep(time);
        }

        // Generate traffic
        this._generateTraffic();

        // Process packets
        this._processPackets();

        // Update link states
        this._updateLinkStates();

        // Check for rerouting (adaptive only)
        this._checkAdaptiveRerouting();

        // Record metrics
        this._recordMetrics(time);

        // Emit tick event
        this._emit('tick', {
            tickCount: this.tickCount,
            time,
            packets: Array.from(this.activePackets.values()),
            ...this.getState(),
        });
    }

    _generateTraffic() {
        for (const source of this.trafficSources) {
            if (!source.active) continue;

            const packetsPerTick = source.rate * (this.tickRate / 1000);
            const shouldGenerate = Math.random() < packetsPerTick;

            if (shouldGenerate) {
                // Generate packet for adaptive protocol
                if (this.adaptiveProtocol.canSendPacket()) {
                    this._createPacket(source, 'adaptive');
                }

                // Generate packet for static protocol
                if (this.staticProtocol.canSendPacket()) {
                    this._createPacket(source, 'static');
                }
            }
        }
    }

    _createPacket(source, protocolType) {
        const protocol = protocolType === 'adaptive'
            ? this.adaptiveProtocol
            : this.staticProtocol;

        // Calculate path
        const pathResult = protocolType === 'adaptive'
            ? protocol.calculateOptimalPath(this.graph, source.source, source.destination)
            : protocol.calculatePath(this.graph, source.source, source.destination);

        if (!pathResult.found || pathResult.path.length < 2) return;

        const packet = {
            id: `pkt-${this.packetIdCounter++}`,
            protocol: protocolType,
            source: source.source,
            destination: source.destination,
            path: pathResult.path,
            currentHop: 0,
            createdAt: this.tickCount * this.tickRate,
            progress: 0,
            status: 'in-flight',
        };

        this.activePackets.set(packet.id, packet);
        protocol.onPacketSent();

        this._emit('packet-created', packet);
    }

    _processPackets() {
        const toRemove = [];

        for (const [id, packet] of this.activePackets) {
            if (packet.status !== 'in-flight') continue;

            const currentNode = packet.path[packet.currentHop];
            const nextNode = packet.path[packet.currentHop + 1];

            if (!nextNode) {
                // Packet reached destination
                packet.status = 'delivered';
                const rtt = this.tickCount * this.tickRate - packet.createdAt;

                if (packet.protocol === 'adaptive') {
                    this.adaptiveProtocol.updateRTT(rtt);
                    this.adaptiveProtocol.onPacketAcked();
                } else {
                    this.staticProtocol.updateRTT(rtt);
                    this.staticProtocol.onPacketAcked();
                }

                toRemove.push(id);
                this._emit('packet-delivered', { packet, rtt });
                continue;
            }

            const link = this.graph.getLinkBetween(currentNode, nextNode);
            if (!link || link.status === 'failed') {
                packet.status = 'dropped';

                if (packet.protocol === 'adaptive') {
                    this.adaptiveProtocol.onPacketLost();
                } else {
                    this.staticProtocol.onPacketLost();
                }

                toRemove.push(id);
                this._emit('packet-dropped', packet);
                continue;
            }

            // Check for packet loss
            if (Math.random() * 100 < link.currentPacketLoss) {
                packet.status = 'lost';

                if (packet.protocol === 'adaptive') {
                    this.adaptiveProtocol.onPacketLost();
                } else {
                    this.staticProtocol.onPacketLost();
                }

                toRemove.push(id);
                link.totalPacketsDropped++;
                this._emit('packet-lost', packet);
                continue;
            }

            // Move packet along link
            const transitTime = link.currentLatency / this.tickRate;
            packet.progress += 1 / Math.max(1, transitTime);

            if (packet.progress >= 1) {
                packet.currentHop++;
                packet.progress = 0;
                link.totalPacketsSent++;
            }
        }

        toRemove.forEach(id => this.activePackets.delete(id));
    }

    _updateLinkStates() {
        const linkPacketCounts = new Map();

        for (const [, packet] of this.activePackets) {
            if (packet.status !== 'in-flight') continue;

            const currentNode = packet.path[packet.currentHop];
            const nextNode = packet.path[packet.currentHop + 1];
            if (!nextNode) continue;

            const link = this.graph.getLinkBetween(currentNode, nextNode);
            if (link) {
                const count = linkPacketCounts.get(link.id) || 0;
                linkPacketCounts.set(link.id, count + 1);
            }
        }

        for (const [, link] of this.graph.links) {
            const packetsOnLink = linkPacketCounts.get(link.id) || 0;
            const utilization = Math.min(100, (packetsOnLink / (link.bandwidth / 10)) * 100);

            this.graph.updateLinkTrafficState(link.id, {
                utilization,
                packetsInFlight: packetsOnLink,
                failed: link.status === 'failed',
            });
        }
    }

    _checkAdaptiveRerouting() {
        if (this.adaptiveProtocol.shouldReroute(this.graph)) {
            this.adaptiveProtocol.adjustWeightsBasedOnConditions(this.graph);

            for (const source of this.trafficSources) {
                if (source.active) {
                    this.adaptiveProtocol.calculateOptimalPath(
                        this.graph, source.source, source.destination
                    );
                    break;
                }
            }

            this._emit('rerouted', {
                newPath: this.adaptiveProtocol.currentPath,
                weights: this.adaptiveProtocol.costWeights,
            });
        }
    }

    _recordMetrics(time) {
        const adaptiveState = this.adaptiveProtocol.getState();
        const staticState = this.staticProtocol.getState();

        const record = (arr, value) => {
            arr.push({ time, value });
            if (arr.length > this.maxHistoryLength) arr.shift();
        };

        record(this.metricsHistory.adaptive.throughput, adaptiveState.throughput);
        record(this.metricsHistory.adaptive.latency, adaptiveState.srtt);
        record(this.metricsHistory.adaptive.loss, 1 - adaptiveState.deliveryRatio);
        record(this.metricsHistory.adaptive.cwnd, adaptiveState.cwnd);

        record(this.metricsHistory.static.throughput, staticState.throughput);
        record(this.metricsHistory.static.latency, staticState.avgRtt);
        record(this.metricsHistory.static.loss, 1 - staticState.deliveryRatio);

        let totalUtil = 0, congestedCount = 0;
        for (const [, link] of this.graph.links) {
            totalUtil += link.utilization;
            if (link.status === 'congested') congestedCount++;
        }

        record(this.metricsHistory.network.utilization, totalUtil / Math.max(1, this.graph.links.size));
        record(this.metricsHistory.network.congestion, congestedCount);
    }

    // Scenario methods
    runScenario(scenarioName) {
        this.activeScenario = scenarioName;
        this.scenarioStep = 0;
        this._emit('scenario-started', scenarioName);

        if (this.state !== SimulationState.RUNNING) {
            this.start();
        }
    }

    _processScenarioStep(time) {
        const scenarios = {
            'congestion-storm': [
                { time: 2000, action: () => this._setTrafficRate(30) },
                { time: 4000, action: () => this._setTrafficRate(50) },
                { time: 6000, action: () => this._setTrafficRate(80) },
                { time: 10000, action: () => this._setTrafficRate(20) },
            ],
            'network-partition': [
                { time: 2000, action: () => this._failRandomLink() },
                { time: 4000, action: () => this._failRandomLink() },
                { time: 8000, action: () => this._restoreAllLinks() },
            ],
            'peak-traffic': [
                { time: 1000, action: () => this._setTrafficRate(40) },
                { time: 3000, action: () => this._setTrafficRate(60) },
                { time: 5000, action: () => this._setTrafficRate(100) },
                { time: 7000, action: () => this._setTrafficRate(60) },
                { time: 9000, action: () => this._setTrafficRate(20) },
            ],
        };

        const steps = scenarios[this.activeScenario];
        if (!steps) return;

        while (this.scenarioStep < steps.length && time >= steps[this.scenarioStep].time) {
            steps[this.scenarioStep].action();
            this.scenarioStep++;
        }

        if (this.scenarioStep >= steps.length) {
            this.activeScenario = null;
            this._emit('scenario-completed', this.activeScenario);
        }
    }

    _setTrafficRate(rate) {
        for (const source of this.trafficSources) {
            source.rate = rate;
        }
        this._emit('traffic-rate-changed', rate);
    }

    _failRandomLink() {
        const links = Array.from(this.graph.links.values()).filter(l => l.status !== 'failed');
        if (links.length > 0) {
            const link = links[Math.floor(Math.random() * links.length)];
            link.status = 'failed';
            this._emit('link-failed', link);
        }
    }

    _restoreAllLinks() {
        for (const [, link] of this.graph.links) {
            link.status = 'active';
        }
        this._emit('links-restored');
    }

    // Public control methods
    setTrafficRate(rate) {
        this._setTrafficRate(rate);
    }

    failLink(linkId) {
        const link = this.graph.getLink(linkId);
        if (link) {
            link.status = 'failed';
            this._emit('link-failed', link);
        }
    }

    restoreLink(linkId) {
        const link = this.graph.getLink(linkId);
        if (link) {
            link.status = 'active';
            this._emit('link-restored', link);
        }
    }

    updateLinkProperty(linkId, property, value) {
        const link = this.graph.getLink(linkId);
        if (link && property in link) {
            link[property] = value;
            this._emit('link-updated', link);
        }
    }

    getState() {
        return {
            simulationState: this.state,
            tickCount: this.tickCount,
            time: this.tickCount * this.tickRate,
            graph: this.graph.getState(),
            adaptiveProtocol: this.adaptiveProtocol.getState(),
            staticProtocol: this.staticProtocol.getState(),
            trafficSources: this.trafficSources,
            activePackets: Array.from(this.activePackets.values()),
            metrics: this.metricsHistory,
            activeScenario: this.activeScenario,
        };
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

export default SimulationEngine;
