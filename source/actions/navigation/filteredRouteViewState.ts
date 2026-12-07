import { codeBox } from '../../app/dom.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { renderInspectorNotice } from '../../views/inspector/nodeInspectorNotice.ts';
import { findViewEditRefusal, isViewRoutePresent,isViewLimitingEdits } from '../../model/filteredRouteViewModel.ts';
import type { FilteredRouteView, ViewEdit } from '../../model/filteredRouteViewModel.ts';
// import { phonePath, state } from '../../app/state.ts';
import { getPhonePath, getState } from '../../app/state.ts';
import type { EditorGraph } from '../../model/editorTypes.ts';

// An edit or an undo that takes a clicked block away turns the view off.
export function closeViewWithRemovedBlock(graph: EditorGraph) {
    const state = getState();
    const view = state.filteredRouteView;
    if (!view)
        return;
    for (const id of view.clickedIds) {
        const isClickedBlockPresent = graph.nodes.has(id);
        if (!isClickedBlockPresent) {
            state.filteredRouteView = null;
            codeBox.readOnly = false;
            return;
        }
    }
}

// // The clicked route from a start block, then every block after the latest clicked block.
// function buildDownstreamSource(view: PathView, graph: EditorGraph): string {
//     view.pathIds = null;
//     if (!view.clickedIds.length) {
//         view.shownNodeIds = [...graph.nodes.keys()];
//         view.protectedIds = [];
//         return codeBox.value;
//     }
//     const edges: Edge[] = graph.edges.map((edge) => [edge.from, edge.to]);
//     const routeIds = findRouteIdsToNode(view.clickedIds[0], edges, graph);
//     for (let i = 1; i < view.clickedIds.length; i++)
//         routeIds.push(...findShortestRouteIds(view.clickedIds[i - 1], view.clickedIds[i], edges).slice(1));
//     // const latestId = view.clickedIds[view.clickedIds.length - 1];
//     // // A map by arrow keeps each arrow once.
//     // const shownEdgesByKey = new Map<string, Edge>();
//     // for (const edge of [...buildPathEdges(routeIds), ...collectDownstreamEdges(latestId, edges)])
//     //     shownEdgesByKey.set(edge.join(' '), edge);
//     // const shownEdges = [...shownEdgesByKey.values()];
//     // The same arrows as print-path.ts prints with --includeAfter.
//     const shownEdges = listRouteAndDownstreamEdges(routeIds, edges);
//     view.shownNodeIds = [...new Set([...routeIds, ...shownEdges.flat()])];
//     view.protectedIds = routeIds;
//     // The copy command needs a path number, and some routes have none.
//     if (findRouteDigits(buildPathDiagram(graph), routeIds) === null)
//         copyDownstreamCommandBtn.disabled = true;
//     return buildSubsetSource(graph, view.shownNodeIds, shownEdges);
// }

// An edit or an undo that leaves the view no route to draw turns the view off.
export function closeViewWithoutRoute() {
    const state = getState();
    const filteredRouteView = state.filteredRouteView;
    const isLimitingEdits = isViewLimitingEdits(filteredRouteView);
    if (!isLimitingEdits)
        return;
    const editorGraph = getEditorGraph();
    const hasRoute = isViewRoutePresent(filteredRouteView, editorGraph);
    if (hasRoute)
        return;
    state.filteredRouteView = null;
    codeBox.readOnly = false;
}

// False only for a block that the view on screen leaves out.
export function isNodeDrawn(id: string) {
    const state = getState();
    if (!state.filteredRouteView)
        return true;
    return state.filteredRouteView.shownNodeIds.includes(id);
}

// The phone walks the drawn route: one answer for each decision on it.
export function setPhonePathFromRouteView(view: FilteredRouteView, graph: EditorGraph) {
    const state = getState();
    const phonePath = getPhonePath();
    phonePath.length = 0;
    for (let i = 0; i + 1 < view.protectedIds.length; i++) {
        const isQuestion = graph.nodes.get(view.protectedIds[i])!.kind === 'question';
        if (isQuestion)
            phonePath.push(view.protectedIds[i + 1]);
    }
    state.phoneStartNodeId = view.protectedIds[0];
}

// True when the view on screen refuses the edit; the pop-up says why.
export function blockEditInFilteredRouteView(edit: ViewEdit, nodeId: string | null) {
    // if (!state.pathView)
    //     return false;
    const state = getState();
    const isLimitingEdits = isViewLimitingEdits(state.filteredRouteView);
    if (!isLimitingEdits)
        return false;
    const refusal = findViewEditRefusal(state.filteredRouteView, getEditorGraph(), edit, nodeId);
    if (!refusal)
        return false;
    renderInspectorNotice(refusal);
    return true;
}
