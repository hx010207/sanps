# SNAPS System Architecture

## Overview

SNAPS (Self-Adjusting Network Protocol Simulator) is a research-grade platform designed to demonstrate and analyze adaptive network protocols in real-time.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           SNAPS Architecture                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                        Presentation Layer                            │    │
│  │  ┌───────────────┐  ┌─────────────────┐  ┌────────────────────┐    │    │
│  │  │  Control      │  │  Network        │  │  Metrics           │    │    │
│  │  │  Panel        │  │  Visualization  │  │  Dashboard         │    │    │
│  │  │  (React)      │  │  (D3.js)        │  │  (Recharts)        │    │    │
│  │  └───────────────┘  └─────────────────┘  └────────────────────┘    │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
│                           State Updates (React Hooks)                        │
│                                    │                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                        Application Layer                             │    │
│  │  ┌────────────────────────────────────────────────────────────────┐ │    │
│  │  │                    Simulation Engine                            │ │    │
│  │  │  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐    │ │    │
│  │  │  │   Traffic    │  │   Packet     │  │   Metrics         │    │ │    │
│  │  │  │   Generator  │  │   Processor  │  │   Recorder        │    │ │    │
│  │  │  └──────────────┘  └──────────────┘  └───────────────────┘    │ │    │
│  │  │                                                                 │ │    │
│  │  │  ┌──────────────┐  ┌──────────────┐  ┌───────────────────┐    │ │    │
│  │  │  │   Scenario   │  │   Event      │  │   State           │    │ │    │
│  │  │  │   Manager    │  │   System     │  │   Synchronizer    │    │ │    │
│  │  │  └──────────────┘  └──────────────┘  └───────────────────┘    │ │    │
│  │  └────────────────────────────────────────────────────────────────┘ │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                          Core Layer                                   │    │
│  │  ┌──────────────────────────────┐  ┌──────────────────────────────┐ │    │
│  │  │      Protocol Engine          │  │      Network Engine          │ │    │
│  │  │  ┌────────────────────────┐  │  │  ┌────────────────────────┐  │ │    │
│  │  │  │   Adaptive Protocol    │  │  │  │   Network Graph        │  │ │    │
│  │  │  │   - AIMD Control       │  │  │  │   - Node Management    │  │ │    │
│  │  │  │   - RTT Estimation     │  │  │  │   - Link Management    │  │ │    │
│  │  │  │   - Dynamic Routing    │  │  │  │   - Topology Presets   │  │ │    │
│  │  │  │   - Weight Adjustment  │  │  │  │   - State Updates      │  │ │    │
│  │  │  └────────────────────────┘  │  │  └────────────────────────┘  │ │    │
│  │  │  ┌────────────────────────┐  │  │  ┌────────────────────────┐  │ │    │
│  │  │  │   Static Protocol      │  │  │  │   Pathfinding          │  │ │    │
│  │  │  │   - Fixed Window       │  │  │  │   - Dijkstra           │  │ │    │
│  │  │  │   - No Adaptation      │  │  │  │   - Cost Functions     │  │ │    │
│  │  │  │   - Single Path        │  │  │  │   - BFS Reachability   │  │ │    │
│  │  │  └────────────────────────┘  │  │  └────────────────────────┘  │ │    │
│  │  └──────────────────────────────┘  └──────────────────────────────┘ │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Component Details

### 1. Presentation Layer

#### Control Panel (`ControlPanel.jsx`)
- Simulation controls (Start/Pause/Reset)
- Topology selection
- Traffic rate adjustment
- Scenario triggers
- Link property editing

#### Network Visualization (`NetworkVisualization.jsx`)
- D3.js force-directed graph
- Interactive node/link selection
- Real-time packet animation
- Path highlighting (adaptive vs static)
- Drag-and-drop node positioning

#### Metrics Dashboard (`MetricsDashboard.jsx`)
- Real-time throughput charts
- Latency comparison graphs
- CWND evolution display
- Network health indicators

### 2. Application Layer

#### Simulation Engine (`SimulationEngine.js`)
Core orchestrator responsible for:
- Tick-based simulation loop (50ms intervals)
- Traffic generation based on configured sources
- Packet lifecycle management
- Metric recording and history
- Scenario execution

### 3. Core Layer

#### Adaptive Protocol (`AdaptiveProtocol.js`)
Implementation of the SNAPS self-adjusting protocol:
- AIMD congestion control
- EWMA RTT estimation
- Dynamic path calculation
- Automatic rerouting on congestion

#### Static Protocol (`StaticProtocol.js`)
Baseline comparison protocol:
- Fixed window size
- Single path calculation
- No adaptation behavior

#### Network Graph (`NetworkGraph.js`)
Network topology management:
- Node/link CRUD operations
- Preset topologies
- Adjacency list maintenance
- Traffic state updates

#### Pathfinding (`Pathfinding.js`)
Route calculation algorithms:
- Dijkstra's shortest path
- Composite cost function
- BFS reachability

## Data Flow

```
User Interaction
      │
      ▼
┌─────────────┐
│ Control     │
│ Panel       │
└─────────────┘
      │
      ▼
┌─────────────┐      ┌─────────────┐
│ Simulation  │─────▶│ Protocol    │
│ Engine      │      │ Engine      │
└─────────────┘      └─────────────┘
      │                     │
      ▼                     ▼
┌─────────────┐      ┌─────────────┐
│ Network     │◀────▶│ Pathfinding │
│ Graph       │      │             │
└─────────────┘      └─────────────┘
      │
      ▼
┌─────────────┐
│ React State │
│ Update      │
└─────────────┘
      │
      ▼
┌─────────────┐
│ Visualize   │
│ & Display   │
└─────────────┘
```

## Event System

The system uses a publisher-subscriber pattern for component communication:

```javascript
// Subscribe to events
engine.on('tick', (state) => updateUI(state));
engine.on('rerouted', (data) => highlightNewPath(data));
engine.on('packet-delivered', (packet) => updateStats(packet));

// Events emitted:
- 'tick'              - Every simulation tick
- 'packet-created'    - New packet generated
- 'packet-delivered'  - Packet reached destination
- 'packet-lost'       - Packet lost in transit
- 'rerouted'          - Adaptive protocol changed route
- 'link-failed'       - Link failure event
- 'scenario-started'  - Scenario begins
- 'scenario-completed'- Scenario ends
```

## Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| UI Framework | React 18 | Component-based UI |
| Visualization | D3.js 7 | Network graph rendering |
| Charts | Recharts | Time-series visualization |
| Build Tool | Vite | Fast development & bundling |
| Styling | CSS Variables | Theming & design system |
| Icons | Lucide React | Consistent iconography |
