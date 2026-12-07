import { codeBox, copyDownstreamCommandBtn } from '../../app/dom.ts';
import type { Edge } from '../../model/editor-types.ts';
import { findShortestRouteIds } from '../../model/routeEdges.ts';
import type { FilteredRouteView } from '../../model/filtered-route-view-model.ts';
import { findRouteIdsToNode } from '../../model/phoneRouteSearch.ts';
import { buildDownstreamSource } from '../../model/subsetSource.ts';
import type { EditorGraph } from '../../model/editor-types.ts';

function listGraphEdges(graph: EditorGraph): Edge[] {
    const edges: Edge[] = [];
    for (const edge of graph.edges)
        edges.push([edge.from, edge.to]);
    return edges;
}

function listClickedRouteIds(view: FilteredRouteView, graph: EditorGraph): string[] {
    if (!view.clickedIds.length)
        return [];
    const edges = listGraphEdges(graph);
    const routeIds = findRouteIdsToNode(view.clickedIds[0], edges, graph);
    for (let i = 1; i < view.clickedIds.length; i++)
        routeIds.push(...findShortestRouteIds(view.clickedIds[i - 1], view.clickedIds[i], edges).slice(1));
    return routeIds;
}

export function buildDownstreamViewSource(view: FilteredRouteView, graph: EditorGraph): string {
    const routeIds = listClickedRouteIds(view, graph);
    const downstream = buildDownstreamSource(codeBox.value, graph, routeIds);
    view.pathIds = downstream.pathIds;
    view.shownNodeIds = downstream.shownNodeIds;
    view.protectedIds = downstream.protectedIds;
    if (downstream.hasNoPathNumber)
        copyDownstreamCommandBtn.disabled = true;
    return downstream.source;
}
