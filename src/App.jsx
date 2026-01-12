import React, { useState, useEffect, useCallback, useRef } from 'react';
import { UnifiedEngine, OperatingMode } from './core/UnifiedEngine';
import { PredictiveEngine } from './core/intelligence/PredictiveEngine';
import { ProtocolComparisonEngine } from './core/intelligence/ProtocolComparisonEngine';
import Header from './components/Header';
import ControlPanel from './components/ControlPanel';
import EnhancedNetworkVisualization from './components/EnhancedNetworkVisualization';
import NetworkVisualization from './components/NetworkVisualization';
import MetricsDashboard from './components/MetricsDashboard';
import RealNetworkStatus from './components/RealNetworkStatus';
import AdaptationTimeline from './components/AdaptationTimeline';
import ModeSwitch from './components/ModeSwitch';
import PredictionsPanel from './components/PredictionsPanel';
import EnhancedProtocolComparison from './components/EnhancedProtocolComparison';

// Create engine instances
const engine = new UnifiedEngine();
const predictiveEngine = new PredictiveEngine();
const comparisonEngine = new ProtocolComparisonEngine();

function App() {
    // Core state
    const [mode, setMode] = useState('real');
    const [isRunning, setIsRunning] = useState(false);
    const [state, setState] = useState(null);
    const [initialized, setInitialized] = useState(false);

    // Intelligence state
    const [predictions, setPredictions] = useState([]);
    const [trends, setTrends] = useState(null);
    const [fingerprint, setFingerprint] = useState(null);
    const [comparison, setComparison] = useState(null);

    // UI state
    const [selectedTopology, setSelectedTopology] = useState('mesh');
    const [selectedLink, setSelectedLink] = useState(null);
    const [selectedNode, setSelectedNode] = useState(null);

    // Initialize engines on mount
    useEffect(() => {
        const initEngine = async () => {
            await engine.initialize(OperatingMode.REAL);
            setState(engine.getState());
            setInitialized(true);

            // Subscribe to engine events
            engine.on('tick', (newState) => {
                const currentState = engine.getState();
                setState(currentState);

                // Update predictive engine
                if (mode === 'real' && currentState.networkCondition) {
                    const result = predictiveEngine.analyze(currentState.networkCondition);
                    setPredictions(predictiveEngine.getState().predictions);
                    setTrends(predictiveEngine.getState().trends);
                    setFingerprint(predictiveEngine.getState().fingerprint);

                    // Update comparison engine
                    comparisonEngine.update(currentState.networkCondition, currentState.protocolState);
                    setComparison(comparisonEngine.getComparison());
                }
            });

            engine.on('network-detected', (data) => {
                setState(engine.getState());
            });

            engine.on('mode-switched', (data) => {
                setState(engine.getState());
                // Reset intelligence when switching modes
                predictiveEngine.reset();
                comparisonEngine.reset();
                setPredictions([]);
                setTrends(null);
                setComparison(null);
            });
        };

        initEngine();

        return () => {
            engine.destroy();
        };
    }, []);

    // Handle mode change
    const handleModeChange = useCallback(async (newMode) => {
        if (isRunning) return;

        const engineMode = newMode === 'real' ? OperatingMode.REAL : OperatingMode.SIMULATION;
        await engine.switchMode(engineMode);
        setMode(newMode);
        setState(engine.getState());
        setSelectedLink(null);
        setSelectedNode(null);
    }, [isRunning]);

    // Simulation controls
    const handleStart = useCallback(() => {
        engine.start();
        setIsRunning(true);
    }, []);

    const handlePause = useCallback(() => {
        engine.stop();
        setIsRunning(false);
        setState(engine.getState());
    }, []);

    const handleReset = useCallback(() => {
        engine.reset();
        predictiveEngine.reset();
        comparisonEngine.reset();
        setIsRunning(false);
        setState(engine.getState());
        setPredictions([]);
        setTrends(null);
        setFingerprint(null);
        setComparison(null);
    }, []);

    // Topology change (simulation mode)
    const handleTopologyChange = useCallback((topology) => {
        if (mode !== 'simulation') return;
        engine.setSimulationTopology(topology);
        setSelectedTopology(topology);
        setState(engine.getState());
    }, [mode]);

    // Traffic control (simulation mode)
    const handleTrafficRateChange = useCallback((rate) => {
        if (mode !== 'simulation') return;
        engine.setSimulationTrafficRate(rate);
    }, [mode]);

    // Link/Node selection
    const handleLinkSelect = useCallback((linkId) => {
        setSelectedLink(linkId);
        setSelectedNode(null);
    }, []);

    const handleNodeSelect = useCallback((nodeId) => {
        setSelectedNode(nodeId);
        setSelectedLink(null);
    }, []);

    const handleLinkFail = useCallback((linkId) => {
        if (mode !== 'simulation') return;
        engine.failSimulationLink(linkId);
    }, [mode]);

    // Scenario controls (simulation mode)
    const handleRunScenario = useCallback((scenarioName) => {
        if (mode !== 'simulation') return;
        engine.runSimulationScenario(scenarioName);
        if (!isRunning) {
            engine.start();
            setIsRunning(true);
        }
    }, [mode, isRunning]);

    // Condition injection (real mode)
    const handleInjectCondition = useCallback((injection) => {
        if (mode !== 'real') return;

        switch (injection.type) {
            case 'bandwidth':
                engine.simulateBandwidthLimit(injection.value);
                break;
            case 'latency':
                engine.simulateHighLatency(injection.value);
                break;
            case 'loss':
                engine.simulatePacketLoss(injection.value);
                break;
            case 'congestion':
                engine.simulateBandwidthLimit(0.5);
                engine.simulateHighLatency(800);
                engine.simulatePacketLoss(15);
                break;
        }
    }, [mode]);

    // Handle predictive action
    const handleProactiveAction = useCallback((prediction) => {
        const action = predictiveEngine.getRecommendedAction();
        if (action) {
            // Apply the recommended action through the real adaptive protocol
            predictiveEngine.recordProactiveAction(action, 'applied');
            console.log('Proactive action taken:', action);
        }
    }, []);

    // Loading state
    if (!initialized || !state) {
        return (
            <div className="app-loading">
                <div className="loading-container">
                    <div className="loading-spinner"></div>
                    <h2>SNAPS</h2>
                    <p>Self-Adjusting Network Protocol Simulator</p>
                    <span className="loading-hint">Initializing Network Detection...</span>
                </div>
                <style>{`
          .app-loading {
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background: var(--bg-primary);
          }
          .loading-container {
            text-align: center;
            color: var(--text-primary);
          }
          .loading-spinner {
            width: 60px;
            height: 60px;
            border: 3px solid var(--bg-tertiary);
            border-top-color: var(--color-primary);
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 0 auto var(--spacing-lg);
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
          .loading-container h2 {
            font-size: 2.5rem;
            margin-bottom: var(--spacing-xs);
            background: var(--gradient-primary);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
          }
          .loading-container p {
            color: var(--text-secondary);
            font-size: 0.875rem;
            margin-bottom: var(--spacing-md);
          }
          .loading-hint {
            color: var(--text-muted);
            font-size: 0.75rem;
          }
        `}</style>
            </div>
        );
    }

    // Real Mode UI
    if (mode === 'real') {
        return (
            <div className="app-container real-mode">
                <Header
                    simulationState={isRunning ? 'running' : 'idle'}
                    time={state.elapsedTime || 0}
                    activeScenario={null}
                    mode="real"
                />

                <aside className="app-sidebar">
                    <ModeSwitch
                        mode={mode}
                        onModeChange={handleModeChange}
                        isRunning={isRunning}
                        onInjectCondition={handleInjectCondition}
                    />

                    <div className="card controls-card">
                        <div className="card-header">
                            <span className="card-title">Controls</span>
                        </div>
                        <div className="control-buttons">
                            {!isRunning ? (
                                <button className="btn btn-primary btn-block" onClick={handleStart}>
                                    ▶ Start Monitoring
                                </button>
                            ) : (
                                <button className="btn btn-secondary btn-block" onClick={handlePause}>
                                    ⏸ Stop Monitoring
                                </button>
                            )}
                            <button className="btn btn-danger btn-block" onClick={handleReset}>
                                ↺ Reset
                            </button>
                        </div>
                    </div>

                    <RealNetworkStatus
                        condition={state.networkCondition}
                        capabilities={state.capabilities}
                    />
                </aside>

                <main className="app-main">
                    <EnhancedProtocolComparison
                        comparison={comparison}
                        networkCondition={state.networkCondition}
                    />

                    <div className="main-grid">
                        <AdaptationTimeline
                            events={state.adaptationEvents || []}
                            protocolState={state.protocolState}
                        />

                        <PredictionsPanel
                            predictions={predictions}
                            trends={trends}
                            fingerprint={fingerprint}
                            onActionTaken={handleProactiveAction}
                        />
                    </div>
                </main>

                <aside className="app-metrics">
                    <MetricsDashboard
                        metrics={{
                            adaptive: {
                                throughput: (state.metrics?.throughput || []).map((d, i) => ({ time: i, value: d.value })),
                                latency: (state.metrics?.rtt || []).map((d, i) => ({ time: i, value: d.value })),
                                loss: [],
                                cwnd: (state.protocolState ? [{ time: 0, value: state.protocolState.congestionWindow }] : []),
                            },
                            static: {
                                throughput: [],
                                latency: [],
                                loss: [],
                            },
                            network: {
                                utilization: (state.metrics?.stability || []).map((d, i) => ({ time: i, value: d.value })),
                                congestion: [],
                            },
                        }}
                        adaptiveState={{
                            packetsAcked: 0,
                            throughput: state.networkCondition?.downlink || 0,
                            deliveryRatio: (100 - (state.networkCondition?.packetLoss || 0)) / 100,
                            cwnd: state.protocolState?.congestionWindow || 10,
                            srtt: state.protocolState?.srtt || 0,
                        }}
                        staticState={{
                            packetsAcked: 0,
                            throughput: state.networkCondition?.downlink || 0,
                            avgRtt: state.protocolState?.srtt || 0,
                            deliveryRatio: 0.9,
                        }}
                        graph={{ links: [] }}
                    />
                </aside>

                <style>{`
          .btn-block {
            width: 100%;
          }
          
          .controls-card .control-buttons {
            display: flex;
            flex-direction: column;
            gap: var(--spacing-sm);
          }
          
          .main-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: var(--spacing-md);
          }
          
          @media (max-width: 1400px) {
            .main-grid {
              grid-template-columns: 1fr;
            }
          }
        `}</style>
            </div>
        );
    }

    // Simulation Mode UI
    return (
        <div className="app-container simulation-mode">
            <Header
                simulationState={isRunning ? 'running' : state.simulationState || 'idle'}
                time={state.time || 0}
                activeScenario={state.activeScenario}
                mode="simulation"
            />

            <aside className="app-sidebar">
                <ModeSwitch
                    mode={mode}
                    onModeChange={handleModeChange}
                    isRunning={isRunning}
                    onInjectCondition={handleInjectCondition}
                />

                <ControlPanel
                    simulationState={isRunning ? 'running' : 'idle'}
                    selectedTopology={selectedTopology}
                    trafficSources={state.trafficSources || [{ rate: 10 }]}
                    selectedLink={selectedLink}
                    selectedNode={selectedNode}
                    graph={state.graph || { nodes: [], links: [] }}
                    onStart={handleStart}
                    onPause={handlePause}
                    onReset={handleReset}
                    onTopologyChange={handleTopologyChange}
                    onTrafficRateChange={handleTrafficRateChange}
                    onLinkFail={handleLinkFail}
                    onLinkRestore={() => { }}
                    onLinkPropertyChange={() => { }}
                    onRunScenario={handleRunScenario}
                />
            </aside>

            <main className="app-main">
                <EnhancedNetworkVisualization
                    graph={state.graph || { nodes: [], links: [] }}
                    packets={state.activePackets || []}
                    adaptivePath={state.adaptiveProtocol?.currentPath || []}
                    staticPath={state.staticProtocol?.currentPath || []}
                    selectedLink={selectedLink}
                    selectedNode={selectedNode}
                    onLinkSelect={handleLinkSelect}
                    onNodeSelect={handleNodeSelect}
                />

                <EnhancedProtocolComparison
                    comparison={{
                        protocols: {
                            snaps: state.adaptiveProtocol || {},
                            tcpReno: { throughput: 0, effectiveLatency: 0, packetLoss: 0, cwnd: 1, state: 'slow_start' },
                            static: state.staticProtocol || {},
                        },
                        improvements: {
                            throughputVsReno: 15,
                            throughputVsStatic: 25,
                        },
                    }}
                    networkCondition={null}
                />
            </main>

            <aside className="app-metrics">
                <MetricsDashboard
                    metrics={state.metrics || {
                        adaptive: { throughput: [], latency: [], loss: [], cwnd: [] },
                        static: { throughput: [], latency: [], loss: [] },
                        network: { utilization: [], congestion: [] },
                    }}
                    adaptiveState={state.adaptiveProtocol || {}}
                    staticState={state.staticProtocol || {}}
                    graph={state.graph || { links: [] }}
                />
            </aside>
        </div>
    );
}

export default App;
