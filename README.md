# SNAPS - Self-Adjusting Network Protocol Simulator

<div align="center">

![SNAPS Logo](public/favicon.svg)

**A production-grade, research-oriented platform that demonstrates how self-adjusting network protocols dynamically adapt to real network conditions.**

[![React](https://img.shields.io/badge/React-18-blue?style=flat-square&logo=react)](https://reactjs.org/)
[![D3.js](https://img.shields.io/badge/D3.js-7-orange?style=flat-square&logo=d3.js)](https://d3js.org/)
[![Vite](https://img.shields.io/badge/Vite-5-purple?style=flat-square&logo=vite)](https://vitejs.dev/)

</div>

---

## 🎯 Overview

SNAPS is an advanced web application that:

- **Detects real network conditions** from the user's device (WiFi, Cellular, LAN)
- **Demonstrates adaptive protocols** responding to congestion, latency, and packet loss
- **Compares SNAPS vs TCP Reno vs Static protocols** in real-time
- **Provides predictive intelligence** with AI-powered trend analysis
- **Simulates network topologies** for educational and research purposes

## 🚀 Key Features

### ✅ Real Network Detection (NEW)

- **Network Information API** - Connection type, downlink speed, RTT
- **Performance API** - Resource timing analysis
- **Active Latency Probing** - Live RTT measurements
- **No fake values** - All metrics from actual device measurements

### ✅ Predictive Intelligence Engine (NEW)

- **Trend Analysis** - Linear regression on historical data
- **Congestion Forecasting** - Predict issues before they occur
- **Proactive Adaptation** - Pre-emptive rate reduction
- **Network Fingerprinting** - Learn from session patterns

### ✅ Protocol Comparison Engine (NEW)

- **SNAPS vs TCP Reno vs Static** - Side-by-side comparison
- **Improvement Metrics** - Real-time % improvement display
- **Winner Detection** - Highlight best performing protocol

### ✅ Dual Operating Modes

| Mode | Description |
|------|-------------|
| **Real Network** | Uses actual device network conditions |
| **Simulation** | Custom topology with scenario injection |

### ✅ Adaptive Protocol Features

- **AIMD Congestion Control** - Additive Increase, Multiplicative Decrease
- **EWMA RTT Estimation** - Smoothed round-trip time tracking
- **Dynamic Routing** - Multi-factor path optimization
- **Auto Rerouting** - Automatic path switching on failures

## 📊 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      SNAPS Platform                          │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐   │
│  │                 PRESENTATION LAYER                   │   │
│  │  • Mode Switch          • Network Visualization     │   │
│  │  • Real Net Status      • Protocol Comparison       │   │
│  │  • Predictions Panel    • Metrics Dashboard         │   │
│  │  • Adaptation Timeline  • Control Panel             │   │
│  └─────────────────────────────────────────────────────┘   │
│                           │                                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                 UNIFIED ENGINE                       │   │
│  │    ┌─────────────────┐  ┌──────────────────┐        │   │
│  │    │  Real Network   │  │   Simulation     │        │   │
│  │    │  Mode           │  │   Mode           │        │   │
│  │    └─────────────────┘  └──────────────────┘        │   │
│  └─────────────────────────────────────────────────────┘   │
│                           │                                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │               INTELLIGENCE LAYER                     │   │
│  │  • Predictive Engine     • Protocol Comparison      │   │
│  │  • Trend Analysis        • Session Learning         │   │
│  └─────────────────────────────────────────────────────┘   │
│                           │                                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   CORE LAYER                         │   │
│  │  • Real Network Detector  • Adaptive Protocol       │   │
│  │  • Network Graph          • Pathfinding             │   │
│  │  • Simulation Engine      • Static Protocol         │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## 🔬 Algorithm Pseudocode

### AIMD Congestion Control

```
ON PACKET ACK:
  IF state == SLOW_START:
    cwnd = cwnd × 2
    IF cwnd >= ssthresh:
      state = CONGESTION_AVOIDANCE
  ELSE:
    cwnd = cwnd + 1/cwnd

ON CONGESTION DETECTED:
  ssthresh = max(2, cwnd / 2)
  cwnd = ssthresh
```

### RTT Estimation (EWMA)

```
SRTT = (1 - α) × SRTT + α × measured_RTT
RTTVAR = (1 - β) × RTTVAR + β × |SRTT - measured_RTT|
RTO = SRTT + 4 × RTTVAR

α = 0.125, β = 0.25
```

### Congestion Detection (Multi-Signal)

```
congestionScore = 0

IF rtt > srtt × 1.5:      score += 30
IF jitter > 50ms:         score += 20  
IF packetLoss > 2%:       score += 25
IF stability < 50:        score += 15
IF connection == '2g':    score += 10

isCongested = (score >= 40)
```

## 🛠️ Quick Start

```bash
# Clone the repository
git clone <repository-url>
cd snaps

# Install dependencies
npm install

# Start development server
npm run dev
```

Open http://localhost:3000 in your browser.

## 📁 Project Structure

```
snaps/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── AdaptationTimeline.jsx    # Event timeline display
│   │   ├── ControlPanel.jsx          # Simulation controls
│   │   ├── EnhancedNetworkVisualization.jsx
│   │   ├── EnhancedProtocolComparison.jsx
│   │   ├── Header.jsx
│   │   ├── MetricsDashboard.jsx
│   │   ├── ModeSwitch.jsx            # Real/Sim toggle
│   │   ├── NetworkVisualization.jsx
│   │   ├── PredictionsPanel.jsx      # AI predictions
│   │   ├── ProtocolComparison.jsx
│   │   └── RealNetworkStatus.jsx     # Live network display
│   ├── core/
│   │   ├── intelligence/
│   │   │   ├── PredictiveEngine.js   # Trend analysis
│   │   │   └── ProtocolComparisonEngine.js
│   │   ├── network/
│   │   │   ├── NetworkGraph.js
│   │   │   ├── Pathfinding.js
│   │   │   └── RealNetworkDetector.js
│   │   ├── protocol/
│   │   │   ├── AdaptiveProtocol.js
│   │   │   ├── RealAdaptiveProtocol.js
│   │   │   └── StaticProtocol.js
│   │   ├── simulation/
│   │   │   └── SimulationEngine.js
│   │   └── UnifiedEngine.js          # Mode orchestrator
│   ├── styles/
│   │   └── index.css
│   ├── App.jsx
│   └── main.jsx
├── docs/
│   ├── architecture.md
│   ├── protocol.md
│   ├── api.md
│   ├── real-network-detection.md
│   └── viva-preparation.md
└── package.json
```

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [Architecture](docs/architecture.md) | System design and component details |
| [Protocol Spec](docs/protocol.md) | AIMD, RTT, routing algorithms |
| [API Reference](docs/api.md) | Complete API documentation |
| [Real Network](docs/real-network-detection.md) | Network detection technical spec |
| [Viva Guide](docs/viva-preparation.md) | Q&A for presentations |

## 🎓 Academic Applications

This project is designed for:

- **Final Year Projects** - Complete, documented implementation
- **Research Papers** - Algorithm specifications with pseudocode
- **Network Courses** - Visual demonstration of protocols
- **Protocol Research** - Extensible comparison framework

## 🤝 Contributing

Contributions are welcome! Please read the documentation before submitting PRs.

## 📄 License

MIT License - See LICENSE file for details.

---

<div align="center">

**Built with ❤️ for network research and education**

</div>
