import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as d3 from 'd3';
import { Maximize2, ZoomIn, ZoomOut, RefreshCw } from 'lucide-react';

/**
 * EnhancedNetworkVisualization - Professional D3.js network topology
 * Fixes: viewport clipping, packet animations, link status colors
 */
function EnhancedNetworkVisualization({
    graph,
    packets,
    adaptivePath,
    staticPath,
    selectedLink,
    selectedNode,
    onLinkSelect,
    onNodeSelect,
}) {
    const containerRef = useRef(null);
    const svgRef = useRef(null);
    const [dimensions, setDimensions] = useState({ width: 800, height: 500 });
    const [transform, setTransform] = useState(d3.zoomIdentity);

    // Node type colors
    const nodeColors = useMemo(() => ({
        host: '#22c55e',
        router: '#3b82f6',
        gateway: '#f59e0b',
        server: '#a855f7',
    }), []);

    // Link status colors
    const linkStatusColors = useMemo(() => ({
        active: '#4ade80',
        congested: '#eab308',
        failed: '#ef4444',
        degraded: '#f97316',
    }), []);

    // Update dimensions on resize
    useEffect(() => {
        if (!containerRef.current) return;

        const resizeObserver = new ResizeObserver(entries => {
            const { width, height } = entries[0].contentRect;
            setDimensions({
                width: Math.max(600, width - 20),
                height: Math.max(400, height - 20)
            });
        });

        resizeObserver.observe(containerRef.current);
        return () => resizeObserver.disconnect();
    }, []);

    // Main D3 rendering
    useEffect(() => {
        if (!svgRef.current || !graph?.nodes?.length) return;

        const svg = d3.select(svgRef.current);
        const { width, height } = dimensions;

        // Clear previous content
        svg.selectAll('*').remove();

        // Create defs for gradients and markers
        const defs = svg.append('defs');

        // Packet gradient
        const packetGradient = defs.append('radialGradient')
            .attr('id', 'packet-gradient');
        packetGradient.append('stop')
            .attr('offset', '0%')
            .attr('stop-color', '#00d4ff');
        packetGradient.append('stop')
            .attr('offset', '100%')
            .attr('stop-color', '#a855f7');

        // Glow filter
        const glow = defs.append('filter')
            .attr('id', 'glow')
            .attr('x', '-50%')
            .attr('y', '-50%')
            .attr('width', '200%')
            .attr('height', '200%');
        glow.append('feGaussianBlur')
            .attr('stdDeviation', 3)
            .attr('result', 'coloredBlur');
        const glowMerge = glow.append('feMerge');
        glowMerge.append('feMergeNode').attr('in', 'coloredBlur');
        glowMerge.append('feMergeNode').attr('in', 'SourceGraphic');

        // Create zoom container
        const zoomContainer = svg.append('g').attr('class', 'zoom-container');

        // Apply zoom transform
        zoomContainer.attr('transform', transform.toString());

        // Create simulation with proper force layout
        const simulation = d3.forceSimulation(graph.nodes)
            .force('link', d3.forceLink(graph.links)
                .id(d => d.id)
                .distance(100)
                .strength(0.5))
            .force('charge', d3.forceManyBody().strength(-300))
            .force('center', d3.forceCenter(width / 2, height / 2))
            .force('collision', d3.forceCollide().radius(50))
            .force('x', d3.forceX(width / 2).strength(0.05))
            .force('y', d3.forceY(height / 2).strength(0.05));

        // Draw links
        const linksGroup = zoomContainer.append('g').attr('class', 'links');

        const linkElements = linksGroup.selectAll('line')
            .data(graph.links)
            .enter()
            .append('line')
            .attr('class', d => `link link-${d.status || 'active'}`)
            .attr('stroke', d => linkStatusColors[d.status] || linkStatusColors.active)
            .attr('stroke-width', d => 2 + (d.utilization || 0) / 25)
            .attr('stroke-opacity', d => d.status === 'failed' ? 0.3 : 0.8)
            .attr('stroke-dasharray', d => d.status === 'failed' ? '5,5' : 'none')
            .style('cursor', 'pointer')
            .on('click', (event, d) => {
                event.stopPropagation();
                onLinkSelect?.(d.id);
            });

        // Draw path highlights
        const pathsGroup = zoomContainer.append('g').attr('class', 'paths');

        // Adaptive path highlight
        if (adaptivePath?.length > 1) {
            for (let i = 0; i < adaptivePath.length - 1; i++) {
                const sourceNode = graph.nodes.find(n => n.id === adaptivePath[i]);
                const targetNode = graph.nodes.find(n => n.id === adaptivePath[i + 1]);
                if (sourceNode && targetNode) {
                    pathsGroup.append('line')
                        .attr('class', 'path-highlight adaptive')
                        .attr('x1', sourceNode.x)
                        .attr('y1', sourceNode.y)
                        .attr('x2', targetNode.x)
                        .attr('y2', targetNode.y)
                        .attr('stroke', '#00d4ff')
                        .attr('stroke-width', 4)
                        .attr('stroke-opacity', 0.6)
                        .attr('stroke-linecap', 'round')
                        .attr('filter', 'url(#glow)');
                }
            }
        }

        // Static path highlight
        if (staticPath?.length > 1) {
            for (let i = 0; i < staticPath.length - 1; i++) {
                const sourceNode = graph.nodes.find(n => n.id === staticPath[i]);
                const targetNode = graph.nodes.find(n => n.id === staticPath[i + 1]);
                if (sourceNode && targetNode) {
                    pathsGroup.append('line')
                        .attr('class', 'path-highlight static')
                        .attr('x1', sourceNode.x)
                        .attr('y1', sourceNode.y)
                        .attr('x2', targetNode.x)
                        .attr('y2', targetNode.y)
                        .attr('stroke', '#a855f7')
                        .attr('stroke-width', 3)
                        .attr('stroke-opacity', 0.4)
                        .attr('stroke-linecap', 'round')
                        .attr('stroke-dasharray', '10,5');
                }
            }
        }

        // Draw nodes
        const nodesGroup = zoomContainer.append('g').attr('class', 'nodes');

        const nodeElements = nodesGroup.selectAll('g')
            .data(graph.nodes)
            .enter()
            .append('g')
            .attr('class', 'node')
            .attr('transform', d => `translate(${d.x || 0}, ${d.y || 0})`)
            .style('cursor', 'pointer')
            .call(d3.drag()
                .on('start', dragStarted)
                .on('drag', dragged)
                .on('end', dragEnded))
            .on('click', (event, d) => {
                event.stopPropagation();
                onNodeSelect?.(d.id);
            });

        // Node outer ring
        nodeElements.append('circle')
            .attr('r', 24)
            .attr('fill', 'none')
            .attr('stroke', d => nodeColors[d.type] || nodeColors.router)
            .attr('stroke-width', 2)
            .attr('stroke-opacity', 0.5);

        // Node inner circle
        nodeElements.append('circle')
            .attr('r', 18)
            .attr('fill', d => `${nodeColors[d.type]}20` || `${nodeColors.router}20`)
            .attr('stroke', d => nodeColors[d.type] || nodeColors.router)
            .attr('stroke-width', 2);

        // Node center dot
        nodeElements.append('circle')
            .attr('r', 6)
            .attr('fill', d => nodeColors[d.type] || nodeColors.router);

        // Node labels
        nodeElements.append('text')
            .attr('y', 40)
            .attr('text-anchor', 'middle')
            .attr('fill', 'var(--text-secondary)')
            .attr('font-size', '10px')
            .attr('font-weight', '500')
            .text(d => d.label || d.id);

        // Packets layer
        const packetsGroup = zoomContainer.append('g').attr('class', 'packets');

        // Animation function for packets
        function updatePackets() {
            const packetCircles = packetsGroup.selectAll('circle')
                .data(packets?.filter(p => p.status === 'in-flight') || [], d => d.id);

            packetCircles.exit().remove();

            packetCircles.enter()
                .append('circle')
                .attr('r', 6)
                .attr('fill', d => d.protocol === 'adaptive' ? '#00d4ff' : '#a855f7')
                .attr('filter', 'url(#glow)')
                .merge(packetCircles)
                .attr('cx', d => {
                    if (!d.path || d.path.length < 2) return 0;
                    const currentNode = graph.nodes.find(n => n.id === d.path[d.currentHop]);
                    const nextNode = graph.nodes.find(n => n.id === d.path[d.currentHop + 1]);
                    if (!currentNode || !nextNode) return currentNode?.x || 0;
                    return currentNode.x + (nextNode.x - currentNode.x) * (d.progress || 0);
                })
                .attr('cy', d => {
                    if (!d.path || d.path.length < 2) return 0;
                    const currentNode = graph.nodes.find(n => n.id === d.path[d.currentHop]);
                    const nextNode = graph.nodes.find(n => n.id === d.path[d.currentHop + 1]);
                    if (!currentNode || !nextNode) return currentNode?.y || 0;
                    return currentNode.y + (nextNode.y - currentNode.y) * (d.progress || 0);
                });
        }

        // Simulation tick
        simulation.on('tick', () => {
            // Keep nodes within bounds with padding
            const padding = 60;
            graph.nodes.forEach(d => {
                d.x = Math.max(padding, Math.min(width - padding, d.x));
                d.y = Math.max(padding, Math.min(height - padding, d.y));
            });

            linkElements
                .attr('x1', d => d.source.x)
                .attr('y1', d => d.source.y)
                .attr('x2', d => d.target.x)
                .attr('y2', d => d.target.y);

            nodeElements
                .attr('transform', d => `translate(${d.x}, ${d.y})`);

            updatePackets();
        });

        // Drag functions
        function dragStarted(event, d) {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
        }

        function dragged(event, d) {
            d.fx = event.x;
            d.fy = event.y;
        }

        function dragEnded(event, d) {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
        }

        // Zoom behavior
        const zoom = d3.zoom()
            .scaleExtent([0.3, 3])
            .on('zoom', (event) => {
                setTransform(event.transform);
                zoomContainer.attr('transform', event.transform);
            });

        svg.call(zoom);

        // Click on background to deselect
        svg.on('click', () => {
            onLinkSelect?.(null);
            onNodeSelect?.(null);
        });

        return () => {
            simulation.stop();
        };
    }, [graph, packets, adaptivePath, staticPath, dimensions, nodeColors, linkStatusColors, onLinkSelect, onNodeSelect]);

    const handleZoomIn = () => {
        const svg = d3.select(svgRef.current);
        svg.transition().call(
            d3.zoom().scaleExtent([0.3, 3]).on('zoom', () => { }).scaleBy, 1.3
        );
    };

    const handleZoomOut = () => {
        const svg = d3.select(svgRef.current);
        svg.transition().call(
            d3.zoom().scaleExtent([0.3, 3]).on('zoom', () => { }).scaleBy, 0.7
        );
    };

    const handleReset = () => {
        const svg = d3.select(svgRef.current);
        svg.transition().call(
            d3.zoom().scaleExtent([0.3, 3]).on('zoom', () => { }).transform, d3.zoomIdentity
        );
    };

    return (
        <div className="card network-viz-card">
            <div className="card-header">
                <span className="card-title">Network Topology</span>
                <div className="viz-controls">
                    <div className="path-legend">
                        <span className="legend-item">
                            <span className="legend-line adaptive"></span>
                            SNAPS Path
                        </span>
                        <span className="legend-item">
                            <span className="legend-line static"></span>
                            Static Path
                        </span>
                    </div>
                </div>
            </div>

            <div className="network-container" ref={containerRef}>
                <svg
                    ref={svgRef}
                    width={dimensions.width}
                    height={dimensions.height}
                    className="network-svg"
                />

                {/* Zoom controls */}
                <div className="zoom-controls">
                    <button onClick={handleZoomIn} title="Zoom In">
                        <ZoomIn size={16} />
                    </button>
                    <button onClick={handleZoomOut} title="Zoom Out">
                        <ZoomOut size={16} />
                    </button>
                    <button onClick={handleReset} title="Reset View">
                        <RefreshCw size={16} />
                    </button>
                </div>

                {/* Node type legend */}
                <div className="node-legend">
                    <div className="legend-title">Node Types</div>
                    <div className="legend-items">
                        <div className="legend-item">
                            <span className="legend-dot" style={{ background: nodeColors.host }}></span>
                            Host
                        </div>
                        <div className="legend-item">
                            <span className="legend-dot" style={{ background: nodeColors.router }}></span>
                            Router
                        </div>
                        <div className="legend-item">
                            <span className="legend-dot" style={{ background: nodeColors.gateway }}></span>
                            Gateway
                        </div>
                        <div className="legend-item">
                            <span className="legend-dot" style={{ background: nodeColors.server }}></span>
                            Server
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
        .network-viz-card {
          height: 100%;
          display: flex;
          flex-direction: column;
        }

        .viz-controls {
          display: flex;
          gap: var(--spacing-md);
        }

        .path-legend {
          display: flex;
          gap: var(--spacing-md);
        }

        .path-legend .legend-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-xs);
          font-size: 0.75rem;
          color: var(--text-muted);
        }

        .legend-line {
          width: 20px;
          height: 3px;
          border-radius: 2px;
        }

        .legend-line.adaptive {
          background: #00d4ff;
          box-shadow: 0 0 6px rgba(0, 212, 255, 0.5);
        }

        .legend-line.static {
          background: repeating-linear-gradient(
            90deg,
            #a855f7 0px,
            #a855f7 4px,
            transparent 4px,
            transparent 8px
          );
        }

        .network-container {
          flex: 1;
          position: relative;
          background: var(--bg-secondary);
          border-radius: var(--radius-md);
          overflow: hidden;
          min-height: 450px;
        }

        .network-svg {
          display: block;
        }

        .zoom-controls {
          position: absolute;
          bottom: var(--spacing-md);
          right: var(--spacing-md);
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .zoom-controls button {
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.2s;
        }

        .zoom-controls button:hover {
          background: var(--bg-secondary);
          border-color: var(--color-primary);
          color: var(--color-primary);
        }

        .node-legend {
          position: absolute;
          top: var(--spacing-md);
          right: var(--spacing-md);
          background: rgba(17, 24, 39, 0.9);
          border: 1px solid var(--border-primary);
          border-radius: var(--radius-md);
          padding: var(--spacing-sm);
        }

        .legend-title {
          font-size: 0.625rem;
          font-weight: 600;
          text-transform: uppercase;
          color: var(--text-muted);
          margin-bottom: var(--spacing-xs);
        }

        .legend-items {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .node-legend .legend-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-xs);
          font-size: 0.625rem;
          color: var(--text-secondary);
        }

        .legend-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
        }
      `}</style>
        </div>
    );
}

export default EnhancedNetworkVisualization;
