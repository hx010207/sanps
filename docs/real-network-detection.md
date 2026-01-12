# SNAPS Real Network Detection - Technical Specification

## Overview

The SNAPS Real Network Detection module provides **actual device network measurements** without hardcoded or fake values. It uses multiple browser APIs to detect real network conditions.

## Detection Methods

### 1. Network Information API

The primary source for connection type and estimated metrics:

```javascript
// API Access
const connection = navigator.connection || 
                  navigator.mozConnection || 
                  navigator.webkitConnection;

// Available Properties:
connection.type          // 'wifi', 'cellular', 'ethernet', 'none'
connection.effectiveType // 'slow-2g', '2g', '3g', '4g'
connection.downlink      // Estimated downlink speed (Mbps)
connection.rtt           // Estimated round-trip time (ms)
connection.saveData      // Data saver mode enabled
```

**Browser Support:**
- ✅ Chrome, Edge, Opera (full support)
- ⚠️ Firefox (partial)
- ❌ Safari (not supported)

### 2. Performance API (Resource Timing)

We analyze actual network requests to derive metrics:

```javascript
// Get resource timings
const entries = performance.getEntriesByType('resource');

// For each resource loaded:
entry.startTime        // Request start
entry.responseStart    // First byte received  
entry.responseEnd      // Request complete
entry.transferSize     // Bytes transferred
entry.duration         // Total time

// RTT Estimation:
const rtt = entry.responseStart - entry.startTime;

// Throughput Calculation:
const duration = entry.responseEnd - entry.responseStart;
const throughput = (entry.transferSize * 8 / 1e6) / (duration / 1000);
```

### 3. Active Latency Probing

We perform lightweight HEAD requests to measure actual RTT:

```javascript
async function probeLatency() {
  const start = performance.now();
  await fetch(url, { 
    method: 'HEAD',
    mode: 'no-cors',
    cache: 'no-store'
  });
  const end = performance.now();
  return end - start;
}
```

### 4. Online/Offline Detection

```javascript
navigator.onLine;  // Boolean: current online status

window.addEventListener('online', () => { /* ... */ });
window.addEventListener('offline', () => { /* ... */ });
```

## Calculated Metrics

### Jitter Calculation

```
Algorithm: Calculate Jitter (RTT Variance)
═══════════════════════════════════════════

INPUT: rtt_history[] (last N RTT measurements)

PROCESS:
  mean = sum(rtt_history) / length(rtt_history)
  variance = sum((rtt - mean)² for rtt in rtt_history) / length
  jitter = sqrt(variance)

OUTPUT: jitter value in milliseconds
```

### Stability Score

Composite score from 0-100 representing network reliability:

```
Algorithm: Calculate Stability Score
═══════════════════════════════════════════

BASE_SCORE = 100

Deductions:
  - High RTT (>500ms):     -30 points
  - High RTT (200-500ms):  -15 points
  - High RTT (100-200ms):  -5 points
  
  - High Jitter (>100ms):  -25 points
  - High Jitter (50-100):  -15 points
  - High Jitter (20-50):   -5 points
  
  - Packet Loss:           -(loss% × 2) points
  
  - slow-2g connection:    -30 points
  - 2g connection:         -20 points
  - 3g connection:         -10 points
  
  - Offline:               = 0 (override)

OUTPUT: clamped(0, score, 100)
```

### Signal Strength Classification

```
excellent:  stabilityScore >= 80 AND rtt < 100ms
good:       stabilityScore >= 60 AND rtt < 200ms
fair:       stabilityScore >= 40 AND rtt < 400ms
poor:       stabilityScore >= 20
critical:   otherwise
none:       offline
```

## Polling Strategy

Adaptive polling adjusts frequency based on stability:

| Stability Score | Polling Interval |
|-----------------|------------------|
| < 50 (unstable) | 500ms |
| 50-80 (moderate) | 1000ms |
| > 80 (stable) | 2000ms |

## Data Structures

### NetworkCondition Object

```typescript
interface NetworkCondition {
  timestamp: number;          // Detection timestamp
  connectionType: string;     // 'wifi' | 'cellular' | 'ethernet' | 'none'
  effectiveType: string;      // 'slow-2g' | '2g' | '3g' | '4g'
  downlink: number;           // Mbps
  uplink: number;             // Mbps (estimated)
  rtt: number;                // Milliseconds
  jitter: number;             // Milliseconds
  packetLoss: number;         // Percentage (0-100)
  isOnline: boolean;
  saveData: boolean;
  stabilityScore: number;     // 0-100
  signalStrength: string;     // 'excellent' | 'good' | 'fair' | 'poor' | 'critical' | 'none'
}
```

## Event System

```javascript
detector.on('detected', (condition) => { /* ... */ });
detector.on('online', (condition) => { /* ... */ });
detector.on('offline', (condition) => { /* ... */ });
detector.on('connection-changed', (condition) => { /* ... */ });
```

## Fallback Strategy

When APIs are unavailable:

1. **No Network Information API**: Rely on Performance API + active probing
2. **No Performance API**: Use fetch-based probing only
3. **All methods fail**: Report "unknown" with limited metrics

## Privacy & Security

- **No external beacons**: All probing uses same-origin or favicon requests
- **No user data collection**: Only network metrics are measured
- **No persistent storage**: History is kept in memory only
- **Respects Data Saver**: Checks `connection.saveData` flag

## Usage Example

```javascript
import { RealNetworkDetector } from './core/network/RealNetworkDetector';

const detector = new RealNetworkDetector();

// Initialize and start monitoring
await detector.initialize();

// Subscribe to updates
detector.on('detected', (condition) => {
  console.log('RTT:', condition.rtt, 'ms');
  console.log('Downlink:', condition.downlink, 'Mbps');
  console.log('Stability:', condition.stabilityScore, '%');
});

// Get current condition anytime
const current = detector.getCondition();

// Cleanup
detector.destroy();
```

## Testing on Different Networks

To test SNAPS on different network types:

1. **WiFi**: Connect to home/office WiFi
2. **Mobile Hotspot**: Share mobile data
3. **College LAN**: Connect via Ethernet
4. **Throttled**: Use Chrome DevTools Network throttling

The system will automatically detect and display the actual conditions.
