import type { EditorEdge, EditorGraph, EditorNode } from './editor-types.ts';
// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';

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

function listNextNodes(edges: Edge[], node: string) {
    const nextNodes: string[] = [];
    for (const [from, to] of edges) {
        if (from === node)
            nextNodes.push(to);
    }
    return nextNodes;
}

function findChosenOption(options: string[], chosenAnswers: Set<string>) {
    for (const option of options) {
        const isChosen = chosenAnswers.has(option);
        if (isChosen)
            return option;
    }
}

function moveTrailForward(node: string, edges: Edge[], chosenAnswers: Set<string>, bright: Set<string>) {
    bright.add(node);
    const nextNodes = listNextNodes(edges, node);
    if (nextNodes.length <= 1)
        return nextNodes[0];
    const chosen = findChosenOption(nextNodes, chosenAnswers);
    if (!chosen)
        for (const option of nextNodes)
            bright.add(option);
    return chosen;
}

// export function findTrail(edges: Edge[]) {
export function findTrail(edges: Edge[], chosenAnswers: Set<string>) {
    const bright = new Set<string>();
    const visited = new Set<string>();
    let node: string | undefined = edges[0][0];
    while (node) {
        const isVisited = visited.has(node);
        if (isVisited)
            break;
        visited.add(node);
        node = moveTrailForward(node, edges, chosenAnswers, bright);
    }
    return bright;
}
