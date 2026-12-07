import type { EditorEdge, EditorGraph, EditorNode } from './editor-types.ts';

function compareLineIndex(a: EditorNode, b: EditorNode) {
    return a.lineIndex - b.lineIndex;
}

export function listDecisionNodes(graph: EditorGraph) {
    // editorGraph only exposes validated, standalone declarations. A question is therefore exactly a standalone brace-shaped decision for navigation.
    const decisions: EditorNode[] = [];
    for (const node of graph.nodes.values()) {
        const isQuestion = node.kind === 'question';
        if (isQuestion)
            decisions.push(node);
    }
    decisions.sort(compareLineIndex);
    return decisions;
}

function getEdgeNeighborId(edge: EditorEdge, nodeId: string, step: 1 | -1) {
    if (step === 1)
        return edge.from === nodeId ? edge.to : null;
    return edge.to === nodeId ? edge.from : null;
}

function listUnvisitedNeighborIds(nodeId: string, step: 1 | -1, graph: EditorGraph, visited: Set<string>) {
    const neighborIds: string[] = [];
    for (const edge of graph.edges) {
        const neighbor = getEdgeNeighborId(edge, nodeId, step);
        const isMissing = !neighbor;
        const isVisited = visited.has(neighbor as string);
        const shouldSkip = isMissing || isVisited;
        if (shouldSkip)
            continue;
        visited.add(neighbor!);
        neighborIds.push(neighbor!);
    }
    return neighborIds;
}

function findQuestionAmongIds(ids: string[], graph: EditorGraph) {
    for (const id of ids) {
        const node = graph.nodes.get(id);
        const isQuestion = node?.kind === 'question';
        if (isQuestion)
            return node;
    }
}

export function findNearestDecision(id: string, step: 1 | -1, graph: EditorGraph) {
    const visited = new Set([id]);
    let frontier = [id];
    while (frontier.length) {
        const nextFrontier: string[] = [];
        for (const nodeId of frontier) {
            const neighborIds = listUnvisitedNeighborIds(nodeId, step, graph, visited);
            const question = findQuestionAmongIds(neighborIds, graph);
            if (question)
                return question;
            nextFrontier.push(...neighborIds);
        }
        frontier = nextFrontier;
    }
}

function isFedByDecisionNode(nodeId: string, graph: EditorGraph) {
    for (const edge of graph.edges) {
        const targetsNode = edge.to === nodeId;
        const isFromDecision = graph.nodes.get(edge.from)?.kind === 'question';
        const isFeeder = targetsNode && isFromDecision;
        if (isFeeder)
            return true;
    }
    return false;
}

function isAnswerNodeFedByDecision(nodeId: string, graph: EditorGraph) {
    const node = graph.nodes.get(nodeId);
    const isChoice = node?.kind === 'choice';
    const isQuestion = node?.kind === 'question';
    const isAnswerKind = isChoice || isQuestion;
    const isFedByDecision = isFedByDecisionNode(nodeId, graph);
    return isAnswerKind && isFedByDecision;
}

function listUnvisitedFeederIds(nodeId: string, graph: EditorGraph, visited: Set<string>) {
    const feederIds: string[] = [];
    for (const edge of graph.edges) {
        const isOtherNode = edge.to !== nodeId;
        const isVisited = visited.has(edge.from);
        const shouldSkip = isOtherNode || isVisited;
        if (shouldSkip)
            continue;
        visited.add(edge.from);
        feederIds.push(edge.from);
    }
    return feederIds;
}

export function findNearestFeedingChoice(id: string, graph: EditorGraph) {
    const visited = new Set([id]);
    let frontier = [id];
    while (frontier.length) {
        const nextFrontier: string[] = [];
        for (const nodeId of frontier) {
            const isChoiceFedByDecision = isAnswerNodeFedByDecision(nodeId, graph);
            if (isChoiceFedByDecision)
                return nodeId;
            nextFrontier.push(...listUnvisitedFeederIds(nodeId, graph, visited));
        }
        frontier = nextFrontier;
    }
    return null;
}
