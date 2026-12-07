// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';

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
