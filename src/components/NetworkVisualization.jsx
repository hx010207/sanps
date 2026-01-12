import React, { useRef, useEffect, useCallback } from 'react';
import * as d3 from 'd3';

const NODE_COLORS = {
    host: '#22c55e',
    router: '#3b82f6',
    gateway: '#f59e0b',
    server: '#a855f7',
};

const LINK_COLORS = {
    active: '#4ade80',
    congested: '#f59e0b',
    failed: '#ef4444',
    degraded: '#eab308',
};

function NetworkVisualization({
    graph,
    packets,
    adaptivePath,
    staticPath,
    selectedLink,
    selectedNode,
    onLinkSelect,
    onNodeSelect,
}) {
    const svgRef = useRef(null);
    const containerRef = useRef(null);
    const simulationRef = useRef(null);

    // Initialize D3 force simulation
    useEffect(() => {
        if (!svgRef.current || !containerRef.current) return;

        const container = containerRef.current;
        const width = container.clientWidth;
        const height = container.clientHeight;

        const svg = d3.select(svgRef.current)
            .attr('width', width)
            .attr('height', height);

        // Clear previous content
        svg.selectAll('*').remove();

        // Create defs for gradients and markers
        const defs = svg.append('defs');

        // Glow filter
        const filter = defs.append('filter')
            .attr('id', 'glow')
            .attr('x', '-50%')
            .attr('y', '-50%')
            .attr('width', '200%')
            .attr('height', '200%');

        filter.append('feGaussianBlur')
            .attr('stdDeviation', '3')
            .attr('result', 'coloredBlur');

        const feMerge = filter.append('feMerge');
        feMerge.append('feMergeNode').attr('in', 'coloredBlur');
        feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

        // Arrow markers
        defs.append('marker')
            .attr('id', 'arrow')
            .attr('viewBox', '0 -5 10 10')
            .attr('refX', 25)
            .attr('refY', 0)
            .attr('markerWidth', 6)
            .attr('markerHeight', 6)
            .attr('orient', 'auto')
            .append('path')
            .attr('d', 'M0,-5L10,0L0,5')
            .attr('fill', '#4ade80');

        // Container groups
        svg.append('g').attr('class', 'links-layer');
        svg.append('g').attr('class', 'packets-layer');
        svg.append('g').attr('class', 'nodes-layer');
        svg.append('g').attr('class', 'labels-layer');

        // Legend
        const legend = svg.append('g')
            .attr('class', 'legend')
            .attr('transform', `translate(${width - 130}, 20)`);

        const legendData = [
            { label: 'Host', color: NODE_COLORS.host },
            { label: 'Router', color: NODE_COLORS.router },
            { label: 'Gateway', color: NODE_COLORS.gateway },
            { label: 'Server', color: NODE_COLORS.server },
        ];

        legendData.forEach((item, i) => {
            const g = legend.append('g')
                .attr('transform', `translate(0, ${i * 22})`);

            g.append('circle')
                .attr('r', 6)
                .attr('fill', item.color);

            g.append('text')
                .attr('x', 14)
                .attr('y', 4)
                .attr('fill', '#9ca3af')
                .attr('font-size', '11px')
                .text(item.label);
        });

    }, []);

    // Update visualization when graph changes
    useEffect(() => {
        if (!svgRef.current || !graph) return;

        const svg = d3.select(svgRef.current);
        const width = svgRef.current.clientWidth;
        const height = svgRef.current.clientHeight;

        const nodes = graph.nodes.map(n => ({ ...n }));
        const links = graph.links.map(l => ({
            ...l,
            source: nodes.find(n => n.id === l.source) || l.source,
            target: nodes.find(n => n.id === l.target) || l.target,
        }));

        // Update links
        const linksLayer = svg.select('.links-layer');
        const linkElements = linksLayer.selectAll('.link')
            .data(links, d => d.id);

        linkElements.exit().remove();

        const linkEnter = linkElements.enter()
            .append('g')
            .attr('class', 'link');

        linkEnter.append('line')
            .attr('class', 'link-line')
            .attr('stroke-width', 2)
            .attr('stroke-linecap', 'round');

        linkEnter.append('line')
            .attr('class', 'link-bg')
            .attr('stroke-width', 12)
            .attr('stroke', 'transparent')
            .attr('cursor', 'pointer')
            .on('click', (event, d) => {
                event.stopPropagation();
                onLinkSelect(d.id);
            });

        const allLinks = linksLayer.selectAll('.link');

        allLinks.each(function (d) {
            const g = d3.select(this);
            const isSelected = d.id === selectedLink;
            const isOnAdaptivePath = isLinkOnPath(d, adaptivePath, graph);
            const isOnStaticPath = isLinkOnPath(d, staticPath, graph);

            let color = LINK_COLORS[d.status] || LINK_COLORS.active;
            let width = 2 + (d.utilization / 25);

            if (isOnAdaptivePath) {
                color = '#00d4ff';
                width = 4;
            } else if (isOnStaticPath) {
                color = '#a855f7';
                width = 3;
            }

            g.select('.link-line')
                .attr('x1', d.source.x)
                .attr('y1', d.source.y)
                .attr('x2', d.target.x)
                .attr('y2', d.target.y)
                .attr('stroke', color)
                .attr('stroke-width', width)
                .attr('stroke-dasharray', d.status === 'failed' ? '5,5' : 'none')
                .attr('opacity', d.status === 'failed' ? 0.4 : 0.8)
                .attr('filter', isSelected ? 'url(#glow)' : 'none');

            g.select('.link-bg')
                .attr('x1', d.source.x)
                .attr('y1', d.source.y)
                .attr('x2', d.target.x)
                .attr('y2', d.target.y);
        });

        // Update nodes
        const nodesLayer = svg.select('.nodes-layer');
        const nodeElements = nodesLayer.selectAll('.node')
            .data(nodes, d => d.id);

        nodeElements.exit().remove();

        const nodeEnter = nodeElements.enter()
            .append('g')
            .attr('class', 'node')
            .attr('cursor', 'pointer')
            .on('click', (event, d) => {
                event.stopPropagation();
                onNodeSelect(d.id);
            })
            .call(d3.drag()
                .on('drag', (event, d) => {
                    d.x = event.x;
                    d.y = event.y;
                    updatePositions();
                })
            );

        nodeEnter.append('circle')
            .attr('class', 'node-bg')
            .attr('r', 24)
            .attr('fill', d => NODE_COLORS[d.type])
            .attr('opacity', 0.15);

        nodeEnter.append('circle')
            .attr('class', 'node-circle')
            .attr('r', 16)
            .attr('stroke-width', 2);

        nodeEnter.append('circle')
            .attr('class', 'node-inner')
            .attr('r', 6);

        const allNodes = nodesLayer.selectAll('.node');

        allNodes.each(function (d) {
            const g = d3.select(this);
            const isSelected = d.id === selectedNode;
            const isOnPath = adaptivePath.includes(d.id) || staticPath.includes(d.id);

            g.attr('transform', `translate(${d.x}, ${d.y})`);

            g.select('.node-bg')
                .attr('fill', NODE_COLORS[d.type])
                .attr('opacity', isOnPath ? 0.3 : 0.15);

            g.select('.node-circle')
                .attr('fill', 'rgba(17, 24, 39, 0.9)')
                .attr('stroke', NODE_COLORS[d.type])
                .attr('filter', isSelected ? 'url(#glow)' : 'none');

            g.select('.node-inner')
                .attr('fill', d.isActive ? NODE_COLORS[d.type] : '#6b7280')
                .attr('opacity', d.isActive ? 1 : 0.5);
        });

        // Update labels
        const labelsLayer = svg.select('.labels-layer');
        const labelElements = labelsLayer.selectAll('.node-label')
            .data(nodes, d => d.id);

        labelElements.exit().remove();

        labelElements.enter()
            .append('text')
            .attr('class', 'node-label')
            .attr('text-anchor', 'middle')
            .attr('font-size', '10px')
            .attr('font-weight', '500')
            .attr('fill', '#9ca3af')
            .attr('pointer-events', 'none');

        labelsLayer.selectAll('.node-label')
            .data(nodes, d => d.id)
            .attr('x', d => d.x)
            .attr('y', d => d.y + 32)
            .text(d => d.label);

        function updatePositions() {
            allLinks.each(function (d) {
                const g = d3.select(this);
                g.select('.link-line')
                    .attr('x1', d.source.x)
                    .attr('y1', d.source.y)
                    .attr('x2', d.target.x)
                    .attr('y2', d.target.y);
                g.select('.link-bg')
                    .attr('x1', d.source.x)
                    .attr('y1', d.source.y)
                    .attr('x2', d.target.x)
                    .attr('y2', d.target.y);
            });

            allNodes.attr('transform', d => `translate(${d.x}, ${d.y})`);

            labelsLayer.selectAll('.node-label')
                .attr('x', d => d.x)
                .attr('y', d => d.y + 32);
        }

    }, [graph, selectedLink, selectedNode, adaptivePath, staticPath, onLinkSelect, onNodeSelect]);

    // Render packets
    useEffect(() => {
        if (!svgRef.current || !graph || !packets) return;

        const svg = d3.select(svgRef.current);
        const packetsLayer = svg.select('.packets-layer');

        const packetsData = packets.filter(p => p.status === 'in-flight').map(p => {
            if (p.currentHop >= p.path.length - 1) return null;

            const sourceNode = graph.nodes.find(n => n.id === p.path[p.currentHop]);
            const targetNode = graph.nodes.find(n => n.id === p.path[p.currentHop + 1]);

            if (!sourceNode || !targetNode) return null;

            const x = sourceNode.x + (targetNode.x - sourceNode.x) * p.progress;
            const y = sourceNode.y + (targetNode.y - sourceNode.y) * p.progress;

            return { ...p, x, y };
        }).filter(Boolean);

        const packetElements = packetsLayer.selectAll('.packet')
            .data(packetsData, d => d.id);

        packetElements.exit().remove();

        packetElements.enter()
            .append('circle')
            .attr('class', 'packet')
            .attr('r', 4)
            .merge(packetElements)
            .attr('cx', d => d.x)
            .attr('cy', d => d.y)
            .attr('fill', d => d.protocol === 'adaptive' ? '#00d4ff' : '#a855f7')
            .attr('filter', 'url(#glow)');

    }, [packets, graph]);

    return (
        <div className="card network-card">
            <div className="card-header">
                <span className="card-title">Network Topology</span>
                <div className="path-legend">
                    <span className="legend-item adaptive">
                        <span className="legend-dot"></span>
                        SNAPS Path
                    </span>
                    <span className="legend-item static">
                        <span className="legend-dot"></span>
                        Static Path
                    </span>
                </div>
            </div>

            <div className="network-canvas-container" ref={containerRef}>
                <svg ref={svgRef} className="network-canvas"></svg>
            </div>

            <style>{`
        .network-card {
          flex: 1;
        }

        .path-legend {
          display: flex;
          gap: var(--spacing-md);
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: var(--spacing-xs);
          font-size: 0.75rem;
          color: var(--text-secondary);
        }

        .legend-dot {
          width: 12px;
          height: 3px;
          border-radius: 2px;
        }

        .legend-item.adaptive .legend-dot {
          background: var(--color-primary);
        }

        .legend-item.static .legend-dot {
          background: var(--color-accent);
        }
      `}</style>
        </div>
    );
}

function isLinkOnPath(link, path, graph) {
    if (!path || path.length < 2) return false;

    for (let i = 0; i < path.length - 1; i++) {
        const source = path[i];
        const target = path[i + 1];

        if ((link.source.id === source && link.target.id === target) ||
            (link.source.id === target && link.target.id === source) ||
            (link.source === source && link.target === target) ||
            (link.source === target && link.target === source)) {
            return true;
        }
    }
    return false;
}

export default NetworkVisualization;
