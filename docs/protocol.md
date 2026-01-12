# SNAPS Protocol Specification

## 1. Introduction

The SNAPS (Self-Adjusting Network Protocol Simulator) protocol is an adaptive network protocol that dynamically responds to changing network conditions. This document provides a comprehensive specification of the protocol's behavior, algorithms, and decision mechanisms.

## 2. Protocol Overview

### 2.1 Design Goals
- **Adaptability**: Automatically adjust to congestion, loss, and latency changes
- **Efficiency**: Maximize throughput while minimizing packet loss
- **Resilience**: Recover quickly from link failures and network partitions
- **Fairness**: Coexist with other flows without causing starvation

### 2.2 Key Features
- AIMD (Additive Increase Multiplicative Decrease) congestion control
- EWMA (Exponentially Weighted Moving Average) RTT estimation
- Dynamic multi-factor path selection
- Automatic rerouting on adverse conditions

## 3. Congestion Control Algorithm

### 3.1 Protocol States

```
┌────────────────┐     cwnd >= ssthresh      ┌─────────────────────┐
│                │─────────────────────────▶│                      │
│   SLOW_START   │                           │ CONGESTION_AVOIDANCE│
│                │◀─────────────────────────│                      │
└────────────────┘      3 duplicate ACKs     └─────────────────────┘
        │                                              │
        │                                              │
        │ 3 duplicate ACKs                             │ 3 duplicate ACKs
        │                                              │
        ▼                                              ▼
┌────────────────────────────────────────────────────────────────────┐
│                        FAST_RECOVERY                                │
└────────────────────────────────────────────────────────────────────┘
        │
        │ New ACK received
        ▼
┌─────────────────────┐
│ CONGESTION_AVOIDANCE│
└─────────────────────┘
```

### 3.2 AIMD Algorithm

```
Algorithm: SNAPS AIMD Congestion Control
═══════════════════════════════════════════════════════════════

INPUT:
  - cwnd: Current congestion window size
  - ssthresh: Slow start threshold
  - packet_event: Type of event (ACK, LOSS, DUPLICATE_ACK)

PROCESS:

1. ON PACKET ACK:
   │
   ├─► IF state == SLOW_START:
   │     cwnd = min(cwnd * 2, MAX_CWND)
   │     IF cwnd >= ssthresh:
   │       state = CONGESTION_AVOIDANCE
   │
   ├─► IF state == CONGESTION_AVOIDANCE:
   │     cwnd = cwnd + (1 / cwnd)  // Additive Increase
   │
   └─► IF state == FAST_RECOVERY:
         cwnd = ssthresh
         state = CONGESTION_AVOIDANCE

2. ON PACKET LOSS:
   │
   └─► ssthresh = max(MIN_CWND * 2, floor(cwnd / 2))
       cwnd = ssthresh  // Multiplicative Decrease
       state = CONGESTION_AVOIDANCE

3. ON DUPLICATE ACK:
   │
   ├─► duplicate_count++
   │
   └─► IF duplicate_count == 3:
         ssthresh = max(MIN_CWND * 2, floor(cwnd / 2))
         cwnd = ssthresh + 3
         state = FAST_RECOVERY

OUTPUT:
  - Updated cwnd, ssthresh, state
```

### 3.3 Parameters

| Parameter | Default | Description |
|-----------|---------|-------------|
| `initialCwnd` | 4 | Initial congestion window size |
| `ssthresh` | 64 | Initial slow start threshold |
| `minCwnd` | 1 | Minimum window size |
| `maxCwnd` | 256 | Maximum window size |

## 4. RTT Estimation

### 4.1 EWMA Algorithm

The protocol uses Exponentially Weighted Moving Average for RTT estimation:

```
Algorithm: RTT Estimation (EWMA)
═══════════════════════════════════════════════════════════════

INPUT:
  - measured_rtt: Latest RTT measurement
  - srtt: Smoothed RTT estimate
  - rttvar: RTT variance estimate

PARAMETERS:
  - α (alpha) = 0.125  // Smoothing factor for SRTT
  - β (beta) = 0.25    // Smoothing factor for variance

PROCESS:

IF first_measurement:
  srtt = measured_rtt
  rttvar = measured_rtt / 2
ELSE:
  // Update variance (Jacobson/Karels algorithm)
  rttvar = (1 - β) × rttvar + β × |srtt - measured_rtt|
  
  // Update smoothed RTT
  srtt = (1 - α) × srtt + α × measured_rtt

// Calculate Retransmission Timeout
rto = srtt + 4 × rttvar
rto = clamp(rto, 200ms, 60000ms)

OUTPUT:
  - Updated srtt, rttvar, rto
```

### 4.2 RTT Usage

RTT measurements are used for:
- Timeout calculation
- Congestion detection (RTT spike detection)
- Path quality assessment
- Rerouting decisions

## 5. Dynamic Routing

### 5.1 Path Cost Function

The protocol uses a composite cost function for path selection:

```
Algorithm: Composite Path Cost Function
═══════════════════════════════════════════════════════════════

INPUT:
  - link: Network link with properties
  - weights: {latency, bandwidth, loss, utilization}

PROCESS:

cost = Σ (weight_i × normalized_metric_i)

WHERE:
  latency_cost     = link.currentLatency / 100
  bandwidth_cost   = 1 / (link.bandwidth / 100)
  loss_cost        = link.currentPacketLoss / 10
  utilization_cost = link.utilization / 100

TOTAL COST:
  cost = (w_latency × latency_cost +
          w_bandwidth × bandwidth_cost +
          w_loss × loss_cost +
          w_utilization × utilization_cost) × 100

OUTPUT:
  - Scalar cost value for link
```

### 5.2 Weight Adjustment

Weights adapt based on network conditions:

```
Algorithm: Dynamic Weight Adjustment
═══════════════════════════════════════════════════════════════

INPUT:
  - network_state: Current network conditions
  - base_weights: Default weight configuration

PROCESS:

avg_utilization = average(all_link_utilizations)
avg_loss = average(all_link_loss_rates)

IF avg_utilization > 70%:
  // High congestion - prioritize less utilized paths
  weights = {
    utilization: 0.30,
    latency: 0.30,
    bandwidth: 0.25,
    loss: 0.15
  }
  
ELSE IF avg_loss > 5%:
  // High loss - prioritize reliable paths
  weights = {
    loss: 0.40,
    latency: 0.30,
    bandwidth: 0.20,
    utilization: 0.10
  }
  
ELSE:
  // Normal conditions - balanced weights
  weights = {
    latency: 0.40,
    bandwidth: 0.30,
    loss: 0.20,
    utilization: 0.10
  }

OUTPUT:
  - Adjusted weight configuration
```

### 5.3 Rerouting Decision

```
Algorithm: Rerouting Decision
═══════════════════════════════════════════════════════════════

INPUT:
  - current_path: Active routing path
  - graph: Network topology
  - rtt_history: Recent RTT measurements

PROCESS:

should_reroute = FALSE

// Check for link failures
FOR each link IN current_path:
  IF link.status == FAILED:
    should_reroute = TRUE
    BREAK
  IF link.status == CONGESTED AND link.utilization > 90%:
    should_reroute = TRUE
    BREAK

// Check for RTT degradation
IF rtt_history.length >= 10:
  recent_avg = average(rtt_history.last(10))
  IF recent_avg > srtt × 2:
    should_reroute = TRUE

OUTPUT:
  - Boolean rerouting decision
```

## 6. Packet Processing

### 6.1 Packet Lifecycle

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│  CREATE  │───▶│  ROUTE   │───▶│ TRANSIT  │───▶│ DELIVER  │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
                                      │
                                      ▼
                               ┌──────────────┐
                               │  LOST/DROP   │
                               └──────────────┘
```

### 6.2 Transmission Decision

```
Algorithm: Transmission Decision
═══════════════════════════════════════════════════════════════

INPUT:
  - cwnd: Current congestion window
  - packets_in_flight: Currently unacked packets

PROCESS:

can_send = packets_in_flight < cwnd

IF can_send:
  path = calculate_optimal_path(source, destination)
  IF path.found:
    create_and_send_packet(path)
    packets_in_flight++

OUTPUT:
  - Packet sent or queued
```

## 7. Comparison: SNAPS vs Static Protocol

| Aspect | SNAPS | Static |
|--------|-------|--------|
| Window Size | Dynamic (1-256) | Fixed (16) |
| Path Selection | Multi-factor optimized | Shortest path once |
| Congestion Response | AIMD | None |
| Failure Recovery | Auto-reroute | Path broken |
| RTT Tracking | EWMA estimation | Simple average |
| Timeout | Adaptive RTO | Fixed 2000ms |

## 8. Protocol Performance Metrics

The protocol tracks the following metrics:

| Metric | Formula | Purpose |
|--------|---------|---------|
| Throughput | packets_acked / time | Transmission efficiency |
| Delivery Ratio | packets_acked / packets_sent | Reliability |
| SRTT | EWMA of RTT samples | Latency tracking |
| CWND | Current window size | Congestion state |

## 9. Implementation Notes

### 9.1 Event-Driven Architecture
- All protocol actions are event-driven
- Supports async operation with event callbacks
- Enables real-time UI updates

### 9.2 State Immutability
- Protocol state is queryable at any time
- History maintained for analysis
- Supports replay and debugging

### 9.3 Extensibility
- Modular cost function system
- Pluggable routing algorithms
- Configurable parameters
