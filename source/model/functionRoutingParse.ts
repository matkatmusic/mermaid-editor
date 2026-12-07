import type { EditorNode } from './editor-types.ts';
// import { listSubgraphIds } from './editorParse.ts';
// import { ID_PATTERN, listSubgraphIds } from './editorParse.ts';
import { getIdPattern, listSubgraphIds } from './editorSubgraphLine.ts';
import { replaceBlockTextsWithUnderscores } from './editorEdgeLine.ts';

// const LEADING_ID_RE = new RegExp(`^${ID_PATTERN}`);

export type Edge = [string, string];

export interface RoutingGraph {
    header: string;
    nodes: Map<string, EditorNode>;
    edges: Edge[];
}

function getLeadingId(segment: string): string {
    // const match = segment.trim().match(/^([A-Za-z0-9_]+)/);
    // return match ? match[1] : segment.trim();
    const leadingIdPattern = new RegExp(`^${getIdPattern()}`);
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
