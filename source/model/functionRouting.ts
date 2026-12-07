import type { EditorNode } from './editor-types.ts';
import { parseRoutingGraph } from './function-routing-parse.ts';
import type { Edge, RoutingGraph } from './function-routing-parse.ts';

// const SIGNATURE = /^[A-Za-z_$][A-Za-z0-9_$]*\(.*\)/;

export function isFunctionLabel(label: string): boolean {
    const signaturePattern = /^[A-Za-z_$][A-Za-z0-9_$]*\(.*\)/;
    return signaturePattern.test(label.trim());
}

function isFunctionNode(node: EditorNode): boolean {
    return node.id.startsWith('B_') && isFunctionLabel(node.label);
}

function scanCalleeCandidate(to: string, functionIds: Set<string>, found: string[], visited: Set<string>, stack: string[]): void {
    const isFunction = functionIds.has(to);
    if (isFunction) {
        const isAlreadyFound = found.includes(to);
        if (!isAlreadyFound)
            found.push(to);
        return;
    }
    const isVisited = visited.has(to);
    if (isVisited)
        return;
    visited.add(to);
    stack.push(to);
}

function findCalleeIds(callerId: string, functionIds: Set<string>, edges: Edge[]): string[] {
    const found: string[] = [];
    const visited = new Set<string>();
    const stack = [callerId];
    while (stack.length) {
        const node = stack.pop()!;
        for (const [from, to] of edges) {
            const isOutgoingEdge = from === node;
            if (isOutgoingEdge)
                scanCalleeCandidate(to, functionIds, found, visited, stack);
        }
    }
    return found;
}

function compareByLineIndex(a: EditorNode, b: EditorNode): number {
    return a.lineIndex - b.lineIndex;
}

function listFunctionNodes(nodes: Map<string, EditorNode>): EditorNode[] {
    const functionNodes: EditorNode[] = [];
    for (const node of nodes.values()) {
        const isFunction = isFunctionNode(node);
        if (isFunction)
            functionNodes.push(node);
    }
    functionNodes.sort(compareByLineIndex);
    return functionNodes;
}

function listCalleeNodes(callerId: string, functionIds: Set<string>, graph: RoutingGraph): EditorNode[] {
    const calleeIds = findCalleeIds(callerId, functionIds, graph.edges);
    const callees: EditorNode[] = [];
    for (const id of calleeIds)
        callees.push(graph.nodes.get(id)!);
    callees.sort(compareByLineIndex);
    return callees;
}

function pushCallEdgeLines(lines: string[], caller: EditorNode, functionIds: Set<string>, graph: RoutingGraph): void {
    const callees = listCalleeNodes(caller.id, functionIds, graph);
    for (const callee of callees)
        lines.push(`  ${caller.id} --> ${callee.id}`);
}

export function filterToFunctions(source: string): string {
    const graph = parseRoutingGraph(source);
    const functionNodes = listFunctionNodes(graph.nodes);
    const functionIds = new Set<string>();
    for (const node of functionNodes)
        functionIds.add(node.id);
    const lines: string[] = [graph.header];
    for (const node of functionNodes)
        lines.push(`  ${node.id}["${node.label}"]`);
    for (const caller of functionNodes)
        pushCallEdgeLines(lines, caller, functionIds, graph);
    return lines.join('\n');
}
