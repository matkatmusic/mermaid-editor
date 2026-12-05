import { buildClassStyleIndex } from './class-style-index.ts';
import type { ClassStyleIndex } from './class-style-index.ts';
import { getDeclarationSuffix } from './editor-parse.ts';
import { parsePropsLine } from './node-props.ts';
// import { buildPathEdges } from './path-view-model.ts';
import { buildPathDiagram, computeDigitPath } from './path-diagram.ts';
import { findRouteDigits, listViewDigits } from './path-printed-route.ts';
import { buildPathEdges, listRouteAndDownstreamEdges } from './route-edges.ts';
import type { PathDiagram } from './path-diagram.ts';
import type { FilteredRouteView } from './filtered-route-view-model.ts';
// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';
import type { EditorGraph } from './editor-types.ts';

// Copies each used classDef line verbatim, then one class line per class for the declared nodes.
function collectDeclaredIdsByClass(classIndex: ClassStyleIndex, declaredIds: Set<string>): Map<string, string[]> {
    const idsByClass = new Map<string, string[]>();
    for (const id of declaredIds) {
        const className = classIndex.assignments.get(id);
        if (!className)
            continue;
        const classIds = idsByClass.get(className) ?? [];
        classIds.push(id);
        idsByClass.set(className, classIds);
    }
    return idsByClass;
}

export function buildClassLines(source: string, declaredIds: Set<string>): string[] {
    const classIndex = buildClassStyleIndex(source);
    const idsByClass = collectDeclaredIdsByClass(classIndex, declaredIds);
    const sourceLines = source.split('\n');
    const lines: string[] = [];
    for (const [className, classIds] of idsByClass) {
        const classDef = classIndex.defsByName.get(className);
        if (classDef)
            lines.push(`  ${sourceLines[classDef.lineIndex].trim()}`);
        lines.push(`  class ${classIds.join(',')} ${className}`);
    }
    return lines;
}

function findDirectionLine(graph: EditorGraph): string {
    for (const line of graph.lines) {
        const isDirectionLine = /^\s*(flowchart|graph)\b/.test(line);
        if (isDirectionLine)
            return line;
    }
    throw new Error('The graph has no flowchart or graph line.');
}

function listNodeLines(graph: EditorGraph, id: string): string[] {
    const lines: string[] = [];
    for (const line of graph.lines) {
        const propsLine = parsePropsLine(line);
        const isPropsLineOfNode = propsLine?.blockId === id;
        if (isPropsLineOfNode)
            lines.push(line);
    }
    lines.push(`  ${id}${getDeclarationSuffix(graph.nodes.get(id)!)}`);
    return lines;
}

function formatEdgeLine(graph: EditorGraph, from: string, to: string): string {
    for (const candidate of graph.edges) {
        const isShownEdge = `${candidate.from} ${candidate.to}` === `${from} ${to}`;
        if (isShownEdge)
            return candidate.label ? `  ${from} -- "${candidate.label}" --> ${to}` : `  ${from} --> ${to}`;
    }
    throw new Error(`The graph has no edge ${from} --> ${to}.`);
}

export function buildSubsetSource(graph: EditorGraph, nodeIds: string[], edges: Edge[]): string {
    const lines = [findDirectionLine(graph).trim()];
    for (const id of nodeIds)
        lines.push(...listNodeLines(graph, id));
    for (const [from, to] of edges)
        lines.push(formatEdgeLine(graph, from, to));
    lines.push(...buildClassLines(graph.lines.join('\n'), new Set(nodeIds)));
    return lines.join('\n') + '\n';
}

// The diagram of one path, for the view on screen and for the exported path files.
export function buildPathSource(graph: EditorGraph, pathIds: string[]): string {
    return buildSubsetSource(graph, [...new Set(pathIds)], buildPathEdges(pathIds));
}

export interface FilteredRouteViewSource {
    source: string;
    pathIds: string[] | null;
    shownNodeIds: string[];
    protectedIds: string[];
}

export interface OnePathSource extends FilteredRouteViewSource {
    diagram: PathDiagram;
    digits: number[];
}

export interface DownstreamSource extends FilteredRouteViewSource {
    hasNoPathNumber: boolean;
}

export function buildOnePathSource(view: FilteredRouteView, graph: EditorGraph): OnePathSource {
    const diagram = buildPathDiagram(graph);
    const path = computeDigitPath(diagram, listViewDigits(view, diagram));
    return {
        source: buildPathSource(graph, path.pathIds),
        pathIds: path.pathIds,
        shownNodeIds: [...new Set(path.pathIds)],
        protectedIds: path.pathIds,
        diagram,
        digits: path.digits,
    };
}

function listGraphEdges(graph: EditorGraph): Edge[] {
    const edges: Edge[] = [];
    for (const edge of graph.edges)
        edges.push([edge.from, edge.to]);
    return edges;
}

// The clicked route from a start block, then every block after the latest clicked block.
export function buildDownstreamSource(wholeSource: string, graph: EditorGraph, routeIds: string[]): DownstreamSource {
    if (!routeIds.length)
        return { source: wholeSource, pathIds: null, shownNodeIds: [...graph.nodes.keys()], protectedIds: [], hasNoPathNumber: false };
    const edges = listGraphEdges(graph);
    // The same arrows as print-path.ts prints with --includeAfter.
    const shownEdges = listRouteAndDownstreamEdges(routeIds, edges);
    const shownNodeIds = [...new Set([...routeIds, ...shownEdges.flat()])];
    return {
        source: buildSubsetSource(graph, shownNodeIds, shownEdges),
        pathIds: null,
        shownNodeIds,
        protectedIds: routeIds,
        // The copy command needs a path number, and some routes have none.
        hasNoPathNumber: findRouteDigits(buildPathDiagram(graph), routeIds) === null,
    };
}
