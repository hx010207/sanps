/**
 * SNAPS - Network Graph Manager
 * 
 * Manages the network topology including nodes, links, and their properties.
 * Provides methods for graph manipulation, path finding, and state management.
 * 
 * @module core/network/NetworkGraph
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * Node types in the network topology
 */
export const NodeType = {
    HOST: 'host',           // End user devices
    ROUTER: 'router',       // Network routers
    GATEWAY: 'gateway',     // Gateway/edge routers
    SERVER: 'server',       // Server nodes
};

/**
 * Link status enumeration
 */
export const LinkStatus = {
    ACTIVE: 'active',
    CONGESTED: 'congested',
    FAILED: 'failed',
    DEGRADED: 'degraded',
};

/**
 * Creates a new network node
 * 
 * @param {Object} config - Node configuration
 * @returns {Object} - New node object
 */
export function createNode(config = {}) {
    return {
        id: config.id || uuidv4(),
        type: config.type || NodeType.ROUTER,
        label: config.label || `Node-${Math.floor(Math.random() * 1000)}`,
        x: config.x || Math.random() * 600 + 100,
        y: config.y || Math.random() * 400 + 100,

        // Node state
        isActive: config.isActive !== undefined ? config.isActive : true,
        processingDelay: config.processingDelay || 1, // ms
        queueCapacity: config.queueCapacity || 100,   // packets
        currentQueue: 0,

        // Statistics
        packetsReceived: 0,
        packetsForwarded: 0,
        packetsDropped: 0,
    };
}

/**
 * Creates a new network link between two nodes
 * 
 * @param {Object} config - Link configuration
 * @returns {Object} - New link object
 */
export function createLink(config = {}) {
    return {
        id: config.id || uuidv4(),
        source: config.source,
        target: config.target,

        // Link properties (base values)
        bandwidth: config.bandwidth || 100,        // Mbps
        latency: config.latency || 10,             // ms (base latency)
        packetLoss: config.packetLoss || 0,        // percentage (0-100)

        // Current state (affected by traffic)
        currentLatency: config.latency || 10,
        currentPacketLoss: config.packetLoss || 0,
        utilization: 0,                            // percentage (0-100)
        status: config.status || LinkStatus.ACTIVE,

        // Traffic tracking
        packetsInFlight: 0,
        totalPacketsSent: 0,
        totalPacketsDropped: 0,

        // For bidirectional links
        bidirectional: config.bidirectional !== undefined ? config.bidirectional : true,
    };
}

/**
 * NetworkGraph class - Core network topology manager
 * 
 * Handles all operations related to the network graph structure,
 * including node/link management, pathfinding, and state updates.
 */
export class NetworkGraph {
    constructor() {
        this.nodes = new Map();
        this.links = new Map();
        this.adjacencyList = new Map();

        // Event listeners
        this.listeners = new Map();
    }

    /**
     * Initializes the graph with a default topology
     * 
     * @param {string} preset - Preset topology name
     */
    initializePreset(preset = 'mesh') {
        this.clear();

        switch (preset) {
            case 'mesh':
                this._createMeshTopology();
                break;
            case 'star':
                this._createStarTopology();
                break;
            case 'ring':
                this._createRingTopology();
                break;
            case 'tree':
                this._createTreeTopology();
                break;
            case 'complex':
                this._createComplexTopology();
                break;
            default:
                this._createMeshTopology();
        }

        this._rebuildAdjacencyList();
        this._emit('topology-changed', this.getState());
    }

    /**
     * Creates a mesh network topology - good for demonstrating routing
     */
    _createMeshTopology() {
        // Create nodes in a structured layout
        const positions = [
            { x: 150, y: 100, type: NodeType.HOST, label: 'Host-A' },
            { x: 350, y: 80, type: NodeType.ROUTER, label: 'Router-1' },
            { x: 550, y: 100, type: NodeType.ROUTER, label: 'Router-2' },
            { x: 750, y: 100, type: NodeType.SERVER, label: 'Server-1' },
            { x: 150, y: 300, type: NodeType.ROUTER, label: 'Router-3' },
            { x: 350, y: 320, type: NodeType.GATEWAY, label: 'Gateway' },
            { x: 550, y: 300, type: NodeType.ROUTER, label: 'Router-4' },
            { x: 750, y: 300, type: NodeType.SERVER, label: 'Server-2' },
            { x: 150, y: 500, type: NodeType.HOST, label: 'Host-B' },
            { x: 550, y: 500, type: NodeType.HOST, label: 'Host-C' },
        ];

        const nodeIds = [];
        positions.forEach((pos, i) => {
            const node = createNode({ ...pos, id: `node-${i}` });
            this.addNode(node);
            nodeIds.push(node.id);
        });

        // Create links with varying properties
        const linkConfigs = [
            { source: 0, target: 1, bandwidth: 100, latency: 5 },
            { source: 1, target: 2, bandwidth: 150, latency: 8 },
            { source: 2, target: 3, bandwidth: 200, latency: 3 },
            { source: 0, target: 4, bandwidth: 80, latency: 12 },
            { source: 1, target: 5, bandwidth: 120, latency: 6 },
            { source: 2, target: 6, bandwidth: 120, latency: 6 },
            { source: 3, target: 7, bandwidth: 300, latency: 2 },
            { source: 4, target: 5, bandwidth: 100, latency: 7 },
            { source: 5, target: 6, bandwidth: 150, latency: 5 },
            { source: 6, target: 7, bandwidth: 200, latency: 4 },
            { source: 4, target: 8, bandwidth: 80, latency: 10 },
            { source: 5, target: 9, bandwidth: 100, latency: 8 },
            { source: 6, target: 9, bandwidth: 100, latency: 8 },
            { source: 1, target: 4, bandwidth: 90, latency: 15 },
            { source: 2, target: 5, bandwidth: 110, latency: 10 },
        ];

        linkConfigs.forEach((config) => {
            const link = createLink({
                source: nodeIds[config.source],
                target: nodeIds[config.target],
                bandwidth: config.bandwidth,
                latency: config.latency,
                packetLoss: Math.random() * 2, // 0-2% base packet loss
            });
            this.addLink(link);
        });
    }

    /**
     * Creates a star topology
     */
    _createStarTopology() {
        const center = createNode({
            x: 450, y: 300,
            type: NodeType.GATEWAY,
            label: 'Central-Hub',
            id: 'hub'
        });
        this.addNode(center);

        const numSpokes = 8;
        const radius = 250;

        for (let i = 0; i < numSpokes; i++) {
            const angle = (2 * Math.PI * i) / numSpokes;
            const node = createNode({
                x: 450 + radius * Math.cos(angle),
                y: 300 + radius * Math.sin(angle),
                type: i % 2 === 0 ? NodeType.HOST : NodeType.SERVER,
                label: `Node-${i + 1}`,
                id: `spoke-${i}`
            });
            this.addNode(node);

            const link = createLink({
                source: center.id,
                target: node.id,
                bandwidth: 100 + Math.random() * 100,
                latency: 5 + Math.random() * 10,
            });
            this.addLink(link);
        }
    }

    /**
     * Creates a ring topology
     */
    _createRingTopology() {
        const numNodes = 8;
        const radius = 220;
        const nodeIds = [];

        for (let i = 0; i < numNodes; i++) {
            const angle = (2 * Math.PI * i) / numNodes - Math.PI / 2;
            const node = createNode({
                x: 450 + radius * Math.cos(angle),
                y: 300 + radius * Math.sin(angle),
                type: NodeType.ROUTER,
                label: `Router-${i + 1}`,
                id: `ring-${i}`
            });
            this.addNode(node);
            nodeIds.push(node.id);
        }

        // Create ring links
        for (let i = 0; i < numNodes; i++) {
            const link = createLink({
                source: nodeIds[i],
                target: nodeIds[(i + 1) % numNodes],
                bandwidth: 100,
                latency: 8,
            });
            this.addLink(link);
        }

        // Add cross links for redundancy
        this.addLink(createLink({
            source: nodeIds[0],
            target: nodeIds[4],
            bandwidth: 150,
            latency: 12,
        }));
        this.addLink(createLink({
            source: nodeIds[2],
            target: nodeIds[6],
            bandwidth: 150,
            latency: 12,
        }));
    }

    /**
     * Creates a tree topology
     */
    _createTreeTopology() {
        // Root
        const root = createNode({
            x: 450, y: 80,
            type: NodeType.GATEWAY,
            label: 'Root',
            id: 'root'
        });
        this.addNode(root);

        // Level 1
        const level1 = [];
        for (let i = 0; i < 3; i++) {
            const node = createNode({
                x: 200 + i * 250, y: 200,
                type: NodeType.ROUTER,
                label: `L1-${i + 1}`,
                id: `l1-${i}`
            });
            this.addNode(node);
            level1.push(node.id);
            this.addLink(createLink({
                source: root.id,
                target: node.id,
                bandwidth: 200,
                latency: 5,
            }));
        }

        // Level 2
        level1.forEach((parentId, pi) => {
            for (let i = 0; i < 2; i++) {
                const node = createNode({
                    x: 120 + pi * 250 + i * 120, y: 350,
                    type: NodeType.ROUTER,
                    label: `L2-${pi * 2 + i + 1}`,
                    id: `l2-${pi}-${i}`
                });
                this.addNode(node);
                this.addLink(createLink({
                    source: parentId,
                    target: node.id,
                    bandwidth: 100,
                    latency: 8,
                }));

                // Level 3 (leaves)
                const leaf = createNode({
                    x: 120 + pi * 250 + i * 120, y: 480,
                    type: i % 2 === 0 ? NodeType.HOST : NodeType.SERVER,
                    label: `Leaf-${pi * 2 + i + 1}`,
                    id: `leaf-${pi}-${i}`
                });
                this.addNode(leaf);
                this.addLink(createLink({
                    source: node.id,
                    target: leaf.id,
                    bandwidth: 50,
                    latency: 3,
                }));
            }
        });
    }

    /**
     * Creates a complex enterprise-like topology
     */
    _createComplexTopology() {
        // Core routers (high bandwidth backbone)
        const corePositions = [
            { x: 350, y: 200 },
            { x: 550, y: 200 },
            { x: 450, y: 350 },
        ];

        const coreIds = [];
        corePositions.forEach((pos, i) => {
            const node = createNode({
                ...pos,
                type: NodeType.GATEWAY,
                label: `Core-${i + 1}`,
                id: `core-${i}`
            });
            this.addNode(node);
            coreIds.push(node.id);
        });

        // Connect core routers (full mesh)
        for (let i = 0; i < coreIds.length; i++) {
            for (let j = i + 1; j < coreIds.length; j++) {
                this.addLink(createLink({
                    source: coreIds[i],
                    target: coreIds[j],
                    bandwidth: 1000,
                    latency: 2,
                }));
            }
        }

        // Distribution layer
        const distPositions = [
            { x: 150, y: 150 },
            { x: 750, y: 150 },
            { x: 150, y: 400 },
            { x: 750, y: 400 },
        ];

        const distIds = [];
        distPositions.forEach((pos, i) => {
            const node = createNode({
                ...pos,
                type: NodeType.ROUTER,
                label: `Dist-${i + 1}`,
                id: `dist-${i}`
            });
            this.addNode(node);
            distIds.push(node.id);
        });

        // Connect distribution to core
        this.addLink(createLink({ source: distIds[0], target: coreIds[0], bandwidth: 500, latency: 4 }));
        this.addLink(createLink({ source: distIds[1], target: coreIds[1], bandwidth: 500, latency: 4 }));
        this.addLink(createLink({ source: distIds[2], target: coreIds[2], bandwidth: 500, latency: 4 }));
        this.addLink(createLink({ source: distIds[3], target: coreIds[2], bandwidth: 500, latency: 4 }));
        this.addLink(createLink({ source: distIds[0], target: coreIds[2], bandwidth: 300, latency: 6 }));
        this.addLink(createLink({ source: distIds[1], target: coreIds[2], bandwidth: 300, latency: 6 }));

        // Access layer (hosts and servers)
        const accessConfigs = [
            { parent: distIds[0], x: 80, y: 80, type: NodeType.HOST, label: 'Client-1' },
            { parent: distIds[0], x: 80, y: 220, type: NodeType.HOST, label: 'Client-2' },
            { parent: distIds[1], x: 820, y: 80, type: NodeType.SERVER, label: 'Web-Server' },
            { parent: distIds[1], x: 820, y: 220, type: NodeType.SERVER, label: 'DB-Server' },
            { parent: distIds[2], x: 80, y: 340, type: NodeType.HOST, label: 'Client-3' },
            { parent: distIds[2], x: 80, y: 470, type: NodeType.HOST, label: 'Client-4' },
            { parent: distIds[3], x: 820, y: 340, type: NodeType.SERVER, label: 'API-Server' },
            { parent: distIds[3], x: 820, y: 470, type: NodeType.SERVER, label: 'Cache-Server' },
        ];

        accessConfigs.forEach((config, i) => {
            const node = createNode({
                x: config.x,
                y: config.y,
                type: config.type,
                label: config.label,
                id: `access-${i}`
            });
            this.addNode(node);
            this.addLink(createLink({
                source: config.parent,
                target: node.id,
                bandwidth: 100,
                latency: 3,
            }));
        });
    }

    /**
     * Adds a node to the graph
     * 
     * @param {Object} node - Node object
     */
    addNode(node) {
        this.nodes.set(node.id, node);
        this.adjacencyList.set(node.id, []);
        this._emit('node-added', node);
    }

    /**
     * Removes a node and all connected links
     * 
     * @param {string} nodeId - Node ID to remove
     */
    removeNode(nodeId) {
        // Remove all links connected to this node
        const linksToRemove = [];
        this.links.forEach((link, linkId) => {
            if (link.source === nodeId || link.target === nodeId) {
                linksToRemove.push(linkId);
            }
        });
        linksToRemove.forEach(id => this.removeLink(id));

        // Remove node
        const node = this.nodes.get(nodeId);
        this.nodes.delete(nodeId);
        this.adjacencyList.delete(nodeId);

        this._emit('node-removed', node);
    }

    /**
     * Adds a link to the graph
     * 
     * @param {Object} link - Link object
     */
    addLink(link) {
        this.links.set(link.id, link);

        // Update adjacency list
        if (this.adjacencyList.has(link.source)) {
            this.adjacencyList.get(link.source).push({
                nodeId: link.target,
                linkId: link.id,
            });
        }
        if (link.bidirectional && this.adjacencyList.has(link.target)) {
            this.adjacencyList.get(link.target).push({
                nodeId: link.source,
                linkId: link.id,
            });
        }

        this._emit('link-added', link);
    }

    /**
     * Removes a link from the graph
     * 
     * @param {string} linkId - Link ID to remove
     */
    removeLink(linkId) {
        const link = this.links.get(linkId);
        if (!link) return;

        // Remove from adjacency list
        if (this.adjacencyList.has(link.source)) {
            const adj = this.adjacencyList.get(link.source);
            const idx = adj.findIndex(a => a.linkId === linkId);
            if (idx !== -1) adj.splice(idx, 1);
        }
        if (link.bidirectional && this.adjacencyList.has(link.target)) {
            const adj = this.adjacencyList.get(link.target);
            const idx = adj.findIndex(a => a.linkId === linkId);
            if (idx !== -1) adj.splice(idx, 1);
        }

        this.links.delete(linkId);
        this._emit('link-removed', link);
    }

    /**
     * Updates a link's properties
     * 
     * @param {string} linkId - Link ID
     * @param {Object} updates - Properties to update
     */
    updateLink(linkId, updates) {
        const link = this.links.get(linkId);
        if (!link) return;

        Object.assign(link, updates);
        this._emit('link-updated', link);
    }

    /**
     * Updates link state based on traffic (called by simulation)
     * 
     * @param {string} linkId - Link ID
     * @param {Object} trafficState - Current traffic state
     */
    updateLinkTrafficState(linkId, trafficState) {
        const link = this.links.get(linkId);
        if (!link) return;

        // Calculate current latency based on utilization
        // Using M/M/1 queue model approximation
        const utilization = trafficState.utilization || 0;
        link.utilization = Math.min(100, utilization);

        // Latency increases exponentially as utilization approaches 100%
        if (utilization < 90) {
            link.currentLatency = link.latency * (1 + utilization / 100);
        } else {
            link.currentLatency = link.latency * (1 + Math.pow(utilization / 100, 3) * 5);
        }

        // Packet loss increases with congestion
        const congestionLoss = utilization > 80
            ? (utilization - 80) * 0.5
            : 0;
        link.currentPacketLoss = Math.min(100, link.packetLoss + congestionLoss);

        // Update status
        if (trafficState.failed) {
            link.status = LinkStatus.FAILED;
        } else if (link.utilization > 85) {
            link.status = LinkStatus.CONGESTED;
        } else if (link.utilization > 60) {
            link.status = LinkStatus.DEGRADED;
        } else {
            link.status = LinkStatus.ACTIVE;
        }

        link.packetsInFlight = trafficState.packetsInFlight || 0;
    }

    /**
     * Gets a node by ID
     * 
     * @param {string} nodeId - Node ID
     * @returns {Object|undefined} - Node object or undefined
     */
    getNode(nodeId) {
        return this.nodes.get(nodeId);
    }

    /**
     * Gets a link by ID
     * 
     * @param {string} linkId - Link ID
     * @returns {Object|undefined} - Link object or undefined
     */
    getLink(linkId) {
        return this.links.get(linkId);
    }

    /**
     * Gets a link between two nodes
     * 
     * @param {string} sourceId - Source node ID
     * @param {string} targetId - Target node ID
     * @returns {Object|undefined} - Link object or undefined
     */
    getLinkBetween(sourceId, targetId) {
        for (const [, link] of this.links) {
            if ((link.source === sourceId && link.target === targetId) ||
                (link.bidirectional && link.source === targetId && link.target === sourceId)) {
                return link;
            }
        }
        return undefined;
    }

    /**
     * Gets all neighbors of a node
     * 
     * @param {string} nodeId - Node ID
     * @returns {Array} - Array of neighbor info { nodeId, linkId }
     */
    getNeighbors(nodeId) {
        return this.adjacencyList.get(nodeId) || [];
    }

    /**
     * Rebuilds the adjacency list from scratch
     */
    _rebuildAdjacencyList() {
        this.adjacencyList.clear();

        for (const [nodeId] of this.nodes) {
            this.adjacencyList.set(nodeId, []);
        }

        for (const [, link] of this.links) {
            if (this.adjacencyList.has(link.source)) {
                this.adjacencyList.get(link.source).push({
                    nodeId: link.target,
                    linkId: link.id,
                });
            }
            if (link.bidirectional && this.adjacencyList.has(link.target)) {
                this.adjacencyList.get(link.target).push({
                    nodeId: link.source,
                    linkId: link.id,
                });
            }
        }
    }

    /**
     * Clears the entire graph
     */
    clear() {
        this.nodes.clear();
        this.links.clear();
        this.adjacencyList.clear();
        this._emit('topology-cleared');
    }

    /**
     * Gets the current graph state
     * 
     * @returns {Object} - Current state
     */
    getState() {
        return {
            nodes: Array.from(this.nodes.values()),
            links: Array.from(this.links.values()),
        };
    }

    /**
     * Subscribes to graph events
     * 
     * @param {string} event - Event name
     * @param {Function} callback - Callback function
     * @returns {Function} - Unsubscribe function
     */
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);

        return () => {
            const callbacks = this.listeners.get(event);
            const idx = callbacks.indexOf(callback);
            if (idx !== -1) callbacks.splice(idx, 1);
        };
    }

    /**
     * Emits an event to all listeners
     * 
     * @param {string} event - Event name
     * @param {*} data - Event data
     */
    _emit(event, data) {
        const callbacks = this.listeners.get(event) || [];
        callbacks.forEach(cb => cb(data));
    }
}

export default NetworkGraph;
