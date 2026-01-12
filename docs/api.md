# SNAPS API Reference

## Overview

This document provides a complete API reference for the SNAPS simulation engine and its components.

---

## SimulationEngine

The main orchestrator for the network simulation.

### Constructor

```javascript
const engine = new SimulationEngine();
```

### Methods

#### `initialize(topology: string): void`

Initializes the simulation with a specified network topology.

**Parameters:**
- `topology`: One of `'mesh'`, `'star'`, `'ring'`, `'tree'`, `'complex'`

**Example:**
```javascript
engine.initialize('mesh');
```

---

#### `start(): void`

Starts the simulation loop.

```javascript
engine.start();
```

---

#### `pause(): void`

Pauses the simulation.

```javascript
engine.pause();
```

---

#### `reset(): void`

Resets the simulation to initial state.

```javascript
engine.reset();
```

---

#### `setTrafficRate(rate: number): void`

Sets the packet generation rate.

**Parameters:**
- `rate`: Packets per second (1-100)

```javascript
engine.setTrafficRate(50);
```

---

#### `failLink(linkId: string): void`

Simulates a link failure.

```javascript
engine.failLink('link-123');
```

---

#### `restoreLink(linkId: string): void`

Restores a failed link.

```javascript
engine.restoreLink('link-123');
```

---

#### `updateLinkProperty(linkId: string, property: string, value: any): void`

Updates a link's property.

**Properties:**
- `bandwidth`: Mbps (10-500)
- `latency`: ms (1-100)
- `packetLoss`: % (0-50)

```javascript
engine.updateLinkProperty('link-123', 'bandwidth', 200);
```

---

#### `runScenario(scenarioName: string): void`

Runs a predefined test scenario.

**Scenarios:**
- `'congestion-storm'`: Rapid traffic increase
- `'network-partition'`: Random link failures
- `'peak-traffic'`: Traffic surge pattern

```javascript
engine.runScenario('congestion-storm');
```

---

#### `getState(): SimulationState`

Returns the current simulation state.

**Returns:**
```typescript
interface SimulationState {
  simulationState: 'idle' | 'running' | 'paused';
  tickCount: number;
  time: number;
  graph: GraphState;
  adaptiveProtocol: ProtocolState;
  staticProtocol: StaticProtocolState;
  trafficSources: TrafficSource[];
  activePackets: Packet[];
  metrics: MetricsHistory;
  activeScenario: string | null;
}
```

---

#### `on(event: string, callback: Function): () => void`

Subscribes to simulation events. Returns unsubscribe function.

**Events:**

| Event | Payload | Description |
|-------|---------|-------------|
| `'tick'` | `SimulationState` | Every simulation tick |
| `'initialized'` | `{topology, state}` | Simulation initialized |
| `'started'` | `SimulationState` | Simulation started |
| `'paused'` | `SimulationState` | Simulation paused |
| `'reset'` | `SimulationState` | Simulation reset |
| `'packet-created'` | `Packet` | New packet generated |
| `'packet-delivered'` | `{packet, rtt}` | Packet delivered |
| `'packet-dropped'` | `Packet` | Packet dropped (link fail) |
| `'packet-lost'` | `Packet` | Packet lost (random loss) |
| `'rerouted'` | `{newPath, weights}` | Path recalculated |
| `'link-failed'` | `Link` | Link failure |
| `'link-restored'` | `Link` | Link restored |
| `'scenario-started'` | `string` | Scenario begins |
| `'scenario-completed'` | `string` | Scenario ends |

**Example:**
```javascript
const unsubscribe = engine.on('tick', (state) => {
  console.log('Time:', state.time);
});

// Later: unsubscribe();
```

---

## NetworkGraph

Manages the network topology.

### Methods

#### `initializePreset(preset: string): void`

Creates a preset topology.

```javascript
graph.initializePreset('mesh');
```

---

#### `addNode(node: Node): void`

Adds a node to the graph.

---

#### `removeNode(nodeId: string): void`

Removes a node and its connected links.

---

#### `addLink(link: Link): void`

Adds a link between two nodes.

---

#### `removeLink(linkId: string): void`

Removes a link.

---

#### `getNode(nodeId: string): Node | undefined`

Gets a node by ID.

---

#### `getLink(linkId: string): Link | undefined`

Gets a link by ID.

---

#### `getLinkBetween(sourceId: string, targetId: string): Link | undefined`

Gets a link between two nodes.

---

#### `getNeighbors(nodeId: string): Array<{nodeId, linkId}>`

Gets adjacent nodes.

---

#### `getState(): GraphState`

Returns current graph state.

**Returns:**
```typescript
interface GraphState {
  nodes: Node[];
  links: Link[];
}
```

---

## AdaptiveProtocol

The self-adjusting protocol implementation.

### Methods

#### `updateRTT(measuredRtt: number): void`

Updates RTT estimation with new measurement.

---

#### `onPacketAcked(): void`

Handles successful packet acknowledgment.

---

#### `onPacketLost(): void`

Handles packet loss event.

---

#### `onDuplicateAck(): void`

Handles duplicate ACK (fast retransmit).

---

#### `canSendPacket(): boolean`

Checks if sending is allowed by congestion window.

---

#### `onPacketSent(): void`

Records packet transmission.

---

#### `calculateOptimalPath(graph, sourceId, targetId): PathResult`

Calculates best path using current cost weights.

---

#### `shouldReroute(graph): boolean`

Determines if rerouting is needed.

---

#### `adjustWeightsBasedOnConditions(graph): void`

Adjusts cost function weights based on network state.

---

#### `getState(): ProtocolState`

Returns current protocol state.

**Returns:**
```typescript
interface ProtocolState {
  cwnd: number;
  ssthresh: number;
  state: 'slow_start' | 'congestion_avoidance' | 'fast_recovery';
  srtt: number;
  rto: number;
  packetsInFlight: number;
  packetsSent: number;
  packetsAcked: number;
  packetsLost: number;
  throughput: number;
  deliveryRatio: number;
  currentPath: string[];
  costWeights: CostWeights;
}
```

---

#### `reset(): void`

Resets protocol to initial state.

---

## Data Types

### Node

```typescript
interface Node {
  id: string;
  type: 'host' | 'router' | 'gateway' | 'server';
  label: string;
  x: number;
  y: number;
  isActive: boolean;
  processingDelay: number;
  queueCapacity: number;
  currentQueue: number;
  packetsReceived: number;
  packetsForwarded: number;
  packetsDropped: number;
}
```

### Link

```typescript
interface Link {
  id: string;
  source: string;
  target: string;
  bandwidth: number;       // Mbps
  latency: number;         // ms (base)
  packetLoss: number;      // % (base)
  currentLatency: number;  // ms (actual)
  currentPacketLoss: number; // % (actual)
  utilization: number;     // %
  status: 'active' | 'congested' | 'failed' | 'degraded';
  packetsInFlight: number;
  totalPacketsSent: number;
  totalPacketsDropped: number;
  bidirectional: boolean;
}
```

### Packet

```typescript
interface Packet {
  id: string;
  protocol: 'adaptive' | 'static';
  source: string;
  destination: string;
  path: string[];
  currentHop: number;
  createdAt: number;
  progress: number;        // 0-1 within current hop
  status: 'in-flight' | 'delivered' | 'dropped' | 'lost';
}
```

### CostWeights

```typescript
interface CostWeights {
  latency: number;      // 0-1
  bandwidth: number;    // 0-1
  loss: number;         // 0-1
  utilization: number;  // 0-1
}
```

---

## Utility Functions

### createNode(config?: NodeConfig): Node

Creates a new node with optional configuration.

```javascript
import { createNode, NodeType } from './core/network/NetworkGraph';

const node = createNode({
  type: NodeType.ROUTER,
  label: 'Router-1',
  x: 100,
  y: 100,
});
```

---

### createLink(config: LinkConfig): Link

Creates a new link.

```javascript
import { createLink } from './core/network/NetworkGraph';

const link = createLink({
  source: 'node-1',
  target: 'node-2',
  bandwidth: 100,
  latency: 10,
});
```

---

### dijkstra(graph, sourceId, targetId, costFn?): PathResult

Finds shortest path using Dijkstra's algorithm.

```javascript
import { dijkstra } from './core/network/Pathfinding';

const result = dijkstra(graph, 'node-1', 'node-5');
// { path: ['node-1', 'node-3', 'node-5'], cost: 15, found: true }
```

---

### createCompositeCostFunction(weights): Function

Creates a cost function with custom weights.

```javascript
import { createCompositeCostFunction } from './core/network/Pathfinding';

const costFn = createCompositeCostFunction({
  latency: 0.5,
  bandwidth: 0.3,
  loss: 0.15,
  utilization: 0.05,
});
```

---

## Constants

### NodeType

```javascript
const NodeType = {
  HOST: 'host',
  ROUTER: 'router',
  GATEWAY: 'gateway',
  SERVER: 'server',
};
```

### LinkStatus

```javascript
const LinkStatus = {
  ACTIVE: 'active',
  CONGESTED: 'congested',
  FAILED: 'failed',
  DEGRADED: 'degraded',
};
```

### ProtocolState

```javascript
const ProtocolState = {
  SLOW_START: 'slow_start',
  CONGESTION_AVOIDANCE: 'congestion_avoidance',
  FAST_RECOVERY: 'fast_recovery',
};
```

### SimulationState

```javascript
const SimulationState = {
  IDLE: 'idle',
  RUNNING: 'running',
  PAUSED: 'paused',
};
```
