import type { EditorEdge, EditorGraph, EditorNode, EditorNodeKind } from './editor-types.ts';
// import { getDeclarationRequirement, parseEditorEdgeLine, parseEditorToken, validateDeclaration } from './editor-parse.ts';
// import { getDeclarationRequirement, listSubgraphIds, parseEditorEdgeLine, parseEditorToken, validateDeclaration } from './editor-parse.ts';
// import { getDeclarationRequirement, ID_PATTERN, listSubgraphIds, parseEditorEdgeLine, parseEditorToken, validateDeclaration } from './editor-parse.ts';
import { listSubgraphIds, parseSubgraphLine } from './editor-subgraph-line.ts';
import { parseEditorEdgeLine } from './editor-edge-line.ts';
import { parseEditorToken, validateDeclaration } from './editor-declaration-rules.ts';
import { buildDuplicateIdProblem, parseEdgeEnd, storeDeclaration } from './editor-graph-parse-declarations.ts';
import type { DeclarationLine } from './editor-graph-parse-declarations.ts';
import { validateBlocksLeadToOneNode, validateReferencesAreDeclared, collectPropsById } from './editor-graph-parse-checks.ts';
import { findClassDefLineProblem } from './class-name-rules.ts';
import { findTwoColorNameProblems } from './class-mark-conversion.ts';
import type { NodeProps } from './node-props.ts';

interface ParseState {
    declLines: Map<string, DeclarationLine>;
    edges: EditorEdge[];
    references: Map<string, number>;
    multiLineIds: Set<string>;
    problems: string[];
    subgraphIds: Set<string>;
    subgraphLineIndexes: Map<string, number>;
}

type ParsedEdge = NonNullable<ReturnType<typeof parseEditorEdgeLine>>[number];

function addSubgraphLineToState(state: ParseState, line: string, lineIndex: number): void {
    const subgraphLine = parseSubgraphLine(line);
    if (!subgraphLine)
        return;
    const firstLineIndex = state.subgraphLineIndexes.get(subgraphLine.id);
    if (firstLineIndex === undefined)
        state.subgraphLineIndexes.set(subgraphLine.id, lineIndex);
    else
        state.problems.push(buildDuplicateIdProblem(subgraphLine.id, lineIndex, firstLineIndex));
}

function addEdgeEndToState(state: ParseState, token: ReturnType<typeof parseEdgeEnd>, lineIndex: number): void {
    state.references.set(token.id, lineIndex);
    if (!token.shape)
        return;
    state.problems.push(`Line ${lineIndex + 1}: id "${token.id}" is declared inline on an edge; node declarations must be on their own standalone lines.`);
    validateDeclaration(token.id, token.shape, lineIndex + 1, state.problems);
}

function addEdgeToState(state: ParseState, edge: ParsedEdge, lineIndex: number): void {
    // const from = parseEditorToken(edge.fromToken);
    // const to = parseEditorToken(edge.toToken);
    const from = parseEdgeEnd(edge.fromToken, state.subgraphIds);
    const to = parseEdgeEnd(edge.toToken, state.subgraphIds);
    for (const token of [from, to])
        addEdgeEndToState(state, token, lineIndex);
    state.edges.push({ from: from.id, to: to.id, label: edge.label, lineIndex });
}

function addDeclarationToState(state: ParseState, line: string, lineIndex: number): void {
    const decl = parseEditorToken(line);
    if (decl.shape) {
        // storeDeclaration(declLines, decl, lineIndex);
        storeDeclaration(state.declLines, decl, lineIndex, state.problems);
        validateDeclaration(decl.id, decl.shape, lineIndex + 1, state.problems);
        return;
    }
    const opensQuotedLabel = line.match(/^([A-Za-z0-9_]+)(?:\[|\{\{?|\(\[)"/);
    if (!opensQuotedLabel)
        return;
    state.multiLineIds.add(opensQuotedLabel[1]);
    state.problems.push(`Line ${lineIndex + 1}: the definition of "${opensQuotedLabel[1]}" must start and end on one line. Its text has a line break.`);
}

function addLineToState(state: ParseState, line: string, lineIndex: number): void {
    addSubgraphLineToState(state, line, lineIndex);
    const parsedEdges = parseEditorEdgeLine(line);
    if (!parsedEdges) {
        addDeclarationToState(state, line, lineIndex);
        return;
    }
    for (const edge of parsedEdges)
        addEdgeToState(state, edge, lineIndex);
}

function addAllLinesToState(state: ParseState, lines: string[]): void {
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        const line = lines[lineIndex].trim();
        const classDefProblem = findClassDefLineProblem(line);
        if (classDefProblem)
            state.problems.push(`Line ${lineIndex + 1}: ${classDefProblem}`);
        const isSkippable = !line || line.startsWith('flowchart') || line.startsWith('classDef') || line.startsWith('class ') || line.startsWith('%%');
        if (isSkippable)
            continue;
        addLineToState(state, line, lineIndex);
    }
}

function buildNodeKind(id: string): EditorNodeKind {
    const isChoice = id.startsWith('Q_CHOICE');
    if (isChoice)
        return 'choice';
    const isQuestion = id.startsWith('Q_');
    if (isQuestion)
        return 'question';
    return 'block';
}

function buildNodeSize(props: NodeProps | undefined): EditorNode['size'] {
    if (props?.width === undefined)
        return undefined;
    if (props.height === undefined)
        return undefined;
    return { width: props.width, height: props.height };
}

function buildNodes(declLines: Map<string, DeclarationLine>, propsById: Map<string, NodeProps>): Map<string, EditorNode> {
    const nodes = new Map<string, EditorNode>();
    for (const [id, decl] of declLines) {
        const kind = buildNodeKind(id);
        // const noteLines: string[] = [];
        // for (let i = decl.lineIndex - 1; i >= 0 && lines[i].trim().startsWith(NOTE_PREFIX); i--)
        //   noteLines.unshift(lines[i].trim().slice(NOTE_PREFIX.length).trim());
        // const noteLines = noteLinesById.get(id) ?? [];
        const props = propsById.get(id);
        const size = buildNodeSize(props);
        // nodes.set(id, { id, kind, label: decl.label, note: props?.note ?? '', lineIndex: decl.lineIndex, isHexagon: decl.shape === 'hexagon', size });
        nodes.set(id, { id, kind, label: decl.label, note: props?.note ?? '', lineIndex: decl.lineIndex, isHexagon: decl.shape === 'hexagon', size, level: props?.level });
    }
    return nodes;
}

function filterBlockEdges(edges: EditorEdge[], subgraphIds: Set<string>): EditorEdge[] {
    const blockEdges: EditorEdge[] = [];
    for (const edge of edges) {
        const isFromSubgraph = subgraphIds.has(edge.from);
        if (isFromSubgraph)
            continue;
        const isToSubgraph = subgraphIds.has(edge.to);
        if (isToSubgraph)
            continue;
        blockEdges.push(edge);
    }
    return blockEdges;
}

export function parseEditorGraph(source: string): { graph: EditorGraph; problems: string[] } {
    const lines = source.split('\n');
    const subgraphIds = listSubgraphIds(lines);
    const state: ParseState = { declLines: new Map(), edges: [], references: new Map(), multiLineIds: new Set(), problems: [], subgraphIds, subgraphLineIndexes: new Map() };
    addAllLinesToState(state, lines);
    // const subgraphIds = listSubgraphIds(lines);
    validateReferencesAreDeclared(state.references, state.declLines, subgraphIds, state.multiLineIds, state.problems);
    validateBlocksLeadToOneNode(state.edges, subgraphIds, state.problems);
    const propsById = collectPropsById(lines, state.declLines, state.problems);
    state.problems.push(...findTwoColorNameProblems(source));
    const uniqueProblems = [...new Set(state.problems)];
    const nodes = buildNodes(state.declLines, propsById);
    const blockEdges = filterBlockEdges(state.edges, subgraphIds);
    // return { graph: { lines, nodes, edges }, problems: uniqueProblems };
    return { graph: { lines, nodes, edges: blockEdges, allEdges: state.edges }, problems: uniqueProblems };
}
