# SNAPS - Viva/Presentation Preparation Guide

## Project Summary

**SNAPS (Self-Adjusting Network Protocol Simulator)** is a production-grade web platform that demonstrates how adaptive network protocols dynamically respond to real network conditions.

### Key Differentiators

1. **Real Network Detection** - Uses actual device network, not simulations
2. **Dual Operating Mode** - Real network + simulation mode
3. **Visual Adaptation** - See the protocol adapt in real-time
4. **Academic Ready** - Algorithms, pseudocode, architecture documented

---

## Viva Questions & Answers

### Q1: What is SNAPS and why did you build it?

**Answer:**
SNAPS is a Self-Adjusting Network Protocol Simulator that demonstrates how modern protocols adapt to changing network conditions. 

**Why I built it:**
- Traditional protocols like TCP use fixed parameters that don't adapt well to dynamic conditions
- Students and researchers need visual tools to understand protocol behavior
- Real-world networks (WiFi, mobile, LAN) have varying conditions that require adaptive responses

**Key Innovation:**
Unlike most simulators that use hardcoded values, SNAPS detects the **real network** of the device accessing it and shows how the protocol would adapt.

---

### Q2: How does the real network detection work?

**Answer:**
We use three layers of detection:

1. **Network Information API** (native browser API)
   ```javascript
   navigator.connection.effectiveType  // '4g', '3g', '2g'
   navigator.connection.downlink       // Mbps
   navigator.connection.rtt            // Round-trip time
   ```

2. **Performance API** (Resource Timing)
   - Analyzes actual HTTP request timings
   - Calculates throughput from transfer size / duration
   - Measures TTFB (Time to First Byte) for RTT estimation

3. **Active Probing**
   - Lightweight HEAD requests to measure actual latency
   - Fetch-based RTT measurement every polling cycle

**No fake values** - All metrics come from actual browser measurements.

---

### Q3: Explain the adaptive protocol algorithm.

**Answer:**
The SNAPS adaptive protocol uses a **multi-signal decision engine**:

```
MONITOR → ANALYZE → DECIDE → EXECUTE
```

**Key Components:**

1. **AIMD Congestion Control**
   - Additive Increase: Rate += 10% when stable
   - Multiplicative Decrease: Rate *= 0.5 on congestion

2. **RTT Tracking (EWMA)**
   ```
   SRTT = (1 - α) × SRTT + α × measured_RTT
   RTTVAR = (1 - β) × RTTVAR + β × |SRTT - measured_RTT|
   ```

3. **Congestion Detection** (multi-factor):
   - RTT spike > 1.5× SRTT
   - Jitter > 50ms
   - Packet loss > 2%
   - Stability score < 50

4. **Automatic Timeout Adjustment**
   ```
   RTO = SRTT + 4 × RTTVAR
   ```

---

### Q4: What's the difference between SNAPS and static protocols?

**Answer:**

| Aspect | SNAPS | Static Protocol |
|--------|-------|-----------------|
| Send Rate | Dynamic (10-1000/s) | Fixed (100/s) |
| Timeout | Adaptive (100-30000ms) | Fixed (2000ms) |
| Congestion Response | Reduce rate by 50% | No response |
| Path Selection | Multi-factor optimized | Single path |
| Recovery | Gradual increase | No recovery |
| Failure Handling | Automatic reroute | Path broken |

**Result:** SNAPS achieves better throughput and lower loss in variable conditions.

---

### Q5: Explain the architecture of SNAPS.

**Answer:**

```
┌─────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER               │
│  ┌───────────┐  ┌──────────────┐  ┌─────────────┐  │
│  │  Control  │  │   Network    │  │  Metrics    │  │
│  │  Panel    │  │   D3.js Viz  │  │  Dashboard  │  │
│  └───────────┘  └──────────────┘  └─────────────┘  │
├─────────────────────────────────────────────────────┤
│                   UNIFIED ENGINE                     │
│  ┌─────────────────────┐  ┌──────────────────────┐  │
│  │  Real Network Mode  │  │   Simulation Mode    │  │
│  └─────────────────────┘  └──────────────────────┘  │
├─────────────────────────────────────────────────────┤
│                      CORE LAYER                      │
│  ┌──────────────────┐  ┌────────────────────────┐  │
│  │  Real Network    │  │   Adaptive Protocol    │  │
│  │  Detector        │  │   Engine               │  │
│  │  - Network API   │  │   - AIMD Control       │  │
│  │  - Perf API      │  │   - RTT Estimation     │  │
│  │  - Active Probe  │  │   - Decision Engine    │  │
│  └──────────────────┘  └────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

**Tech Stack:**
- Frontend: React 18, D3.js, Recharts
- Build: Vite
- Protocols: Custom AIMD implementation
- APIs: Network Information, Performance, WebRTC

---

### Q6: How do you detect congestion?

**Answer:**
We use a **weighted multi-signal approach**:

```javascript
congestionScore = 0;

if (rtt > srtt × 1.5)      congestionScore += 30;  // RTT spike
if (jitter > 50ms)         congestionScore += 20;  // High variance
if (packetLoss > 2%)       congestionScore += 25;  // Loss detected
if (stabilityScore < 50)   congestionScore += 15;  // Unstable
if (effectiveType == '2g') congestionScore += 10;  // Slow network

isCongested = (congestionScore >= 40);
```

This avoids false positives from single-metric spikes.

---

### Q7: What happens when the network goes offline?

**Answer:**

**Detection:**
```javascript
window.addEventListener('offline', handleOffline);
navigator.onLine  // Boolean check
```

**Protocol Response:**
1. Set state to `OFFLINE`
2. Set send rate to 0
3. Set congestion window to 0
4. Queue any pending operations

**Recovery:**
1. Detect `online` event
2. Set state to `RECOVERING`
3. Start with minimum send rate
4. Gradually increase using additive increase
5. Monitor for stability before returning to `OPTIMAL`

---

### Q8: How does the visualization work?

**Answer:**

**Network Graph (D3.js):**
- Force-directed layout for node positioning
- Links colored by status (green/yellow/red)
- Packet animation along paths
- Interactive drag-and-drop

**Real-time Charts (Recharts):**
- Throughput timeline
- RTT/Latency graph
- Congestion window evolution
- Network stability meter

**Adaptation Timeline:**
- Event-based logging
- Shows WHY each adjustment happened
- Timestamps and parameter changes

---

### Q9: What are the limitations?

**Answer:**

1. **Browser API Support**
   - Network Information API not available in Safari
   - Fallback to Performance API provides limited data

2. **RTT Accuracy**
   - Browser APIs provide estimates, not exact measurements
   - Active probing adds overhead

3. **Packet Loss Estimation**
   - Cannot directly measure packet loss at browser level
   - Inferred from failed requests and timing anomalies

4. **No Direct Protocol Control**
   - Browser uses TCP/QUIC internally
   - We simulate protocol behavior, not replace it

---

### Q10: What are the future improvements?

**Answer:**

1. **WebRTC Data Channels**
   - More accurate RTT measurement
   - Actual packet-level control

2. **Service Worker Integration**
   - Offline simulation
   - Request interception

3. **Machine Learning**
   - Predict congestion before it occurs
   - Learn optimal parameters per network type

4. **Multi-path Support**
   - Simultaneous path testing
   - MPTCP-style aggregation

---

## Demo Script

1. **Start in Real Mode**
   - Show current network detection
   - Explain metrics being displayed

2. **Start Monitoring**
   - Point out adaptation timeline
   - Show SNAPS vs Static comparison

3. **Inject Conditions**
   - Click "High RTT" button
   - Watch protocol reduce rate
   - Explain the adaptation event

4. **Switch to Simulation Mode**
   - Show network topology
   - Run "Congestion Storm" scenario
   - Compare adaptive vs static paths

5. **Explain Key Algorithms**
   - Open documentation
   - Show AIMD pseudocode
   - Explain RTT estimation

---

## Key Takeaways

1. **SNAPS uses REAL network data** - not simulated
2. **Adaptive protocols outperform static** in variable conditions
3. **Visual feedback** helps understand protocol behavior
4. **Production-grade implementation** - not a toy demo
5. **Academic ready** - algorithms documented with pseudocode
