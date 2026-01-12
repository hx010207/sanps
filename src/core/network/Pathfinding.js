/**
 * SNAPS - Pathfinding Algorithms
 * @module core/network/Pathfinding
 */

/**
 * Dijkstra's algorithm for finding shortest path
 */
export function dijkstra(graph, sourceId, targetId, costFunction = defaultCostFunction) {
    const distances = new Map();
    const previous = new Map();
    const previousLinks = new Map();
    const unvisited = new Set();

    for (const [nodeId] of graph.nodes) {
        distances.set(nodeId, Infinity);
        unvisited.add(nodeId);
    }
    distances.set(sourceId, 0);

    while (unvisited.size > 0) {
        let current = null;
        let minDist = Infinity;
        for (const nodeId of unvisited) {
            if (distances.get(nodeId) < minDist) {
                minDist = distances.get(nodeId);
                current = nodeId;
            }
        }

        if (current === null || current === targetId) break;
        unvisited.delete(current);

        for (const { nodeId, linkId } of graph.getNeighbors(current)) {
            if (!unvisited.has(nodeId)) continue;
            const link = graph.getLink(linkId);
            if (!link || link.status === 'failed') continue;
            const node = graph.getNode(nodeId);
            if (!node || !node.isActive) continue;

            const newDist = distances.get(current) + costFunction(link);
            if (newDist < distances.get(nodeId)) {
                distances.set(nodeId, newDist);
                previous.set(nodeId, current);
                previousLinks.set(nodeId, linkId);
            }
        }
    }

    const path = [];
    const links = [];
    let current = targetId;
    while (current && previous.has(current)) {
        path.unshift(current);
        links.unshift(previousLinks.get(current));
        current = previous.get(current);
    }
    if (path.length > 0) path.unshift(sourceId);

    return { path, links, cost: distances.get(targetId), found: path.length > 0 };
}

export function bfs(graph, sourceId) {
    const visited = new Set([sourceId]);
    const queue = [sourceId];
    while (queue.length > 0) {
        const current = queue.shift();
        for (const { nodeId, linkId } of graph.getNeighbors(current)) {
            if (visited.has(nodeId)) continue;
            const link = graph.getLink(linkId);
            if (!link || link.status === 'failed') continue;
            visited.add(nodeId);
            queue.push(nodeId);
        }
    }
    return visited;
}

export function defaultCostFunction(link) {
    return link.currentLatency || link.latency;
}

export function createCompositeCostFunction(weights = {}) {
    const w = { latency: 0.4, bandwidth: 0.3, loss: 0.2, utilization: 0.1, ...weights };
    return (link) => {
        return (w.latency * link.currentLatency / 100 +
            w.bandwidth / (link.bandwidth / 100) +
            w.loss * link.currentPacketLoss / 10 +
            w.utilization * link.utilization / 100) * 100;
    };
}

export default { dijkstra, bfs, defaultCostFunction, createCompositeCostFunction };
