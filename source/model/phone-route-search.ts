import type { Edge } from './editor-types.ts';
import type { EditorGraph } from './editor-types.ts';
import { getChoicesOf, findParentNodeId } from './graph-slice.ts';
import { findRoots } from './path-walk.ts';

// Every block, decision and choice id on the shortest route from a start node to nodeId.
export function findRouteIdsToNode(nodeId: string, edges: Edge[], graph: EditorGraph): string[] {
    const isChoice = graph.nodes.get(nodeId)?.kind === 'choice';
    const targetId = isChoice ? findParentNodeId(nodeId, edges) : nodeId;
    for (const root of findRoots(edges)) {
        const walk = findWalkFromRoot(root, targetId, edges, graph);
        if (walk) {
            if (isChoice)
                return [...walk.routeIds, nodeId];
            return walk.routeIds;
        }
    }
    throw new Error(`No route leads from a start block to ${nodeId}`);
}

// function findAnswersFromRoot(root: string, questionId: string, edges: Edge[], graph: EditorGraph): string[] | undefined {
export function findAnswersFromRoot(root: string, questionId: string, edges: Edge[], graph: EditorGraph): string[] | undefined {
    return findWalkFromRoot(root, questionId, edges, graph)?.answers;
}

interface WalkStep { nodeId: string; answers: string[]; routeIds: string[] }

function pushChoiceSteps(queue: WalkStep[], step: WalkStep, edges: Edge[], graph: EditorGraph): void {
    for (const choiceId of getChoicesOf(step.nodeId, edges)) {
        const isChoiceAQuestion = graph.nodes.get(choiceId)?.kind === 'question';
        const nextNodeId = isChoiceAQuestion ? choiceId : getChoicesOf(choiceId, edges)[0];
        const nextRouteIds = isChoiceAQuestion ? [...step.routeIds, step.nodeId] : [...step.routeIds, step.nodeId, choiceId];
        if (nextNodeId === undefined)
            continue;
        queue.push({ nodeId: nextNodeId, answers: [...step.answers, choiceId], routeIds: nextRouteIds });
    }
}

function findWalkFromRoot(root: string, questionId: string, edges: Edge[], graph: EditorGraph): { answers: string[]; routeIds: string[] } | undefined {
    // const queue: { nodeId: string | undefined; answers: string[] }[] = [{ nodeId: root, answers: [] }];
    const queue: WalkStep[] = [{ nodeId: root, answers: [], routeIds: [] }];
    const visited = new Set<string>();
    for (let i = 0; i < queue.length; i++) {
        const { nodeId, answers, routeIds } = queue[i];
        if (nodeId === questionId)
            return { answers, routeIds: [...routeIds, nodeId] };
        const isVisited = visited.has(nodeId);
        if (isVisited)
            continue;
        visited.add(nodeId);
        pushNextSteps(queue, { nodeId, answers, routeIds }, edges, graph);
    }
    return undefined;
}

function pushNextSteps(queue: WalkStep[], step: WalkStep, edges: Edge[], graph: EditorGraph): void {
    const isQuestion = graph.nodes.get(step.nodeId)?.kind === 'question';
    if (isQuestion)
        return pushChoiceSteps(queue, step, edges, graph);
    const nexts = getChoicesOf(step.nodeId, edges);
    const isSingleChain = nexts.length === 1;
    if (isSingleChain)
        queue.push({ nodeId: nexts[0], answers: step.answers, routeIds: [...step.routeIds, step.nodeId] });
}
