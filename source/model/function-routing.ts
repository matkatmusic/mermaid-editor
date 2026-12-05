import type { EditorNode } from './editor-types.ts';
// import { listSubgraphIds } from './editor-parse.ts';
// import { ID_PATTERN, listSubgraphIds } from './editor-parse.ts';
import { ID_PATTERN, listSubgraphIds } from './editor-subgraph-line.ts';
import { replaceBlockTextsWithUnderscores } from './editor-edge-line.ts';

// const LEADING_ID_RE = new RegExp(`^${ID_PATTERN}`);

type Edge = [string, string];

interface RoutingGraph {
    header: string;
    nodes: Map<string, EditorNode>;
    edges: Edge[];
}

// const SIGNATURE = /^[A-Za-z_$][A-Za-z0-9_$]*\(.*\)/;

export function isFunctionLabel(label: string): boolean {
    const signaturePattern = /^[A-Za-z_$][A-Za-z0-9_$]*\(.*\)/;
    return signaturePattern.test(label.trim());
}

function isFunctionNode(node: EditorNode): boolean {
    return node.id.startsWith('B_') && isFunctionLabel(node.label);
}

function getLeadingId(segment: string): string {
    // const match = segment.trim().match(/^([A-Za-z0-9_]+)/);
    // return match ? match[1] : segment.trim();
    const leadingIdPattern = new RegExp(`^${ID_PATTERN}`);
    const match = segment.trim().match(leadingIdPattern);
    return match ? match[0] : segment.trim();
}

function isBracketedText(text: string): boolean {
    const isBrace = text.startsWith('{') && text.endsWith('}');
    const isRect = text.startsWith('[') && text.endsWith(']');
    return isBrace || isRect;
}

function parseDeclaration(line: string, lineIndex: number): EditorNode | null {
    const match = line.match(/^([A-Za-z0-9_]+)([\s\S]*)$/);
    if (!match)
        return null;
    const id = match[1];
    const rest = match[2].trim();
    const isBracketed = isBracketedText(rest);
    if (!isBracketed)
        return null;
    const label = rest.slice(1, -1).replace(/^"(.*)"$/, '$1');
    const kind = id.startsWith('Q_CHOICE') ? 'choice' : id.startsWith('Q_') ? 'question' : 'block';
    const isHexagon = rest.startsWith('{{') && rest.endsWith('}}');
    // return { id, kind, label, note: '', lineIndex };
    return { id, kind, label, note: '', lineIndex, isHexagon };
}

function isMetaLine(line: string): boolean {
    const isClassDef = line.startsWith('classDef');
    const isClass = line.startsWith('class ');
    const isComment = line.startsWith('%%');
    return isClassDef || isClass || isComment;
}

function addEdgesToList(edges: Edge[], maskedLine: string, subgraphIds: Set<string>): void {
    // for (let i = 0; i + 1 < segments.length; i++)
    //   edges.push([leadingId(segments[i]), leadingId(segments[i + 1])]);
    const segments = maskedLine.split('-->');
    for (let i = 0; i + 1 < segments.length; i++) {
        const from = getLeadingId(segments[i]);
        const to = getLeadingId(segments[i + 1]);
        const isFromSubgraph = subgraphIds.has(from);
        const isToSubgraph = subgraphIds.has(to);
        if (isFromSubgraph)
            continue;
        if (isToSubgraph)
            continue;
        edges.push([from, to]);
    }
}

function addDeclarationToNodes(nodes: Map<string, EditorNode>, line: string, lineIndex: number): void {
    const declaration = parseDeclaration(line, lineIndex);
    if (!declaration)
        return;
    const isAlreadyDeclared = nodes.has(declaration.id);
    if (isAlreadyDeclared)
        return;
    nodes.set(declaration.id, declaration);
}

function addLineToGraph(graph: RoutingGraph, line: string, lineIndex: number, subgraphIds: Set<string>): void {
    if (!line)
        return;
    const isMeta = isMetaLine(line);
    if (isMeta)
        return;
    // if (line.includes('-->')) {
    //   const segments = line.split('-->');
    const maskedLine = replaceBlockTextsWithUnderscores(line);
    const isEdgeLine = maskedLine.includes('-->');
    if (isEdgeLine) {
        addEdgesToList(graph.edges, maskedLine, subgraphIds);
        return;
    }
    addDeclarationToNodes(graph.nodes, line, lineIndex);
}

export function parseRoutingGraph(source: string): RoutingGraph {
    const graph: RoutingGraph = { header: 'flowchart TD', nodes: new Map<string, EditorNode>(), edges: [] };
    const lines = source.split('\n');
    const subgraphIds = listSubgraphIds(lines);
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        const line = lines[lineIndex].trim();
        const isHeaderLine = line.startsWith('flowchart');
        if (isHeaderLine) {
            graph.header = line;
            continue;
        }
        addLineToGraph(graph, line, lineIndex, subgraphIds);
    }
    return graph;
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
