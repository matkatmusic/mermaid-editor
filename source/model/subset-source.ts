import { buildClassStyleIndex } from './class-style-index.ts';
import { getDeclarationSuffix } from './editor-parse.ts';
import { parsePropsLine } from './node-props.ts';
// import { buildPathEdges } from './path-view-model.ts';
import { buildPathDiagram, buildPathEdges, findRouteDigits, listRouteAndDownstreamEdges, listViewDigits, walkDigitPath } from './filtered-route-view-model.ts';
import type { PathDiagram, FilteredRouteView } from './filtered-route-view-model.ts';
// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';
import type { EditorGraph } from './editor-types.ts';

// Copies each used classDef line verbatim, then one class line per class for the declared nodes.
export function buildClassLines(source: string, declaredIds: Set<string>): string[] {
    const classIndex = buildClassStyleIndex(source);
    const idsByClass = new Map<string, string[]>();
    for (const id of declaredIds) {
        const className = classIndex.assignments.get(id);
        if (!className)
            continue;
        const classIds = idsByClass.get(className) ?? [];
        classIds.push(id);
        idsByClass.set(className, classIds);
    }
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

export function buildSubsetSource(graph: EditorGraph, nodeIds: string[], edges: Edge[]): string {
    const directionLine = graph.lines.find((line) => /^\s*(flowchart|graph)\b/.test(line))!;
    const lines = [directionLine.trim()];
    for (const id of nodeIds) {
        for (const line of graph.lines) {
            if (parsePropsLine(line)?.blockId === id)
                lines.push(line);
        }
        lines.push(`  ${id}${getDeclarationSuffix(graph.nodes.get(id)!)}`);
    }
    for (const [from, to] of edges) {
        const edge = graph.edges.find((candidate) => `${candidate.from} ${candidate.to}` === `${from} ${to}`)!;
        lines.push(edge.label ? `  ${from} -- "${edge.label}" --> ${to}` : `  ${from} --> ${to}`);
    }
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
    const path = walkDigitPath(diagram, listViewDigits(view, diagram));
    return {
        source: buildPathSource(graph, path.pathIds),
        pathIds: path.pathIds,
        shownNodeIds: [...new Set(path.pathIds)],
        protectedIds: path.pathIds,
        diagram,
        digits: path.digits,
    };
}

// The clicked route from a start block, then every block after the latest clicked block.
export function buildDownstreamSource(wholeSource: string, graph: EditorGraph, routeIds: string[]): DownstreamSource {
    if (!routeIds.length)
        return { source: wholeSource, pathIds: null, shownNodeIds: [...graph.nodes.keys()], protectedIds: [], hasNoPathNumber: false };
    const edges: Edge[] = graph.edges.map((edge) => [edge.from, edge.to]);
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
