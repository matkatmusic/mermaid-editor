import { codeBox, copyDownstreamCommandBtn } from '../../app/dom.ts';
import type { Edge } from '../../model/editor-types.ts';
import { filterToFunctions } from '../../model/function-routing.ts';
import { renderPathNumber, renderFilteredRouteViewControls } from '../../views/header-bar/filtered-route-view-controls.ts';
import { isViewLimitingEdits } from '../../model/filtered-route-view-model.ts';
import { findShortestRouteIds } from '../../model/route-edges.ts';
import type { FilteredRouteView } from '../../model/filtered-route-view-model.ts';
import type { PathDiagram } from '../../model/path-diagram.ts';
import { findRouteIdsToNode } from '../../model/phone-route-search.ts';
import { state } from '../../app/state.ts';
import { buildDownstreamSource, buildOnePathSource } from '../../model/subset-source.ts';
import type { EditorGraph } from '../../model/editor-types.ts';
import { closeViewWithRemovedBlock, setPhonePathFromRouteView } from './filtered-route-view-state.ts';

// function renderPathViewControls(hasNextPath: boolean) {
//     const view = state.pathView;
//     pathViewControls.hidden = !view;
//     onePathViewBtn.setAttribute('aria-pressed', String(!!view));
//     onePathViewBtn.disabled = state.functionsOnly;
//     functionsOnlyToggle.disabled = !!view;
//     if (!view)
//         return;
//     viewPathLabel.textContent = `Path ${view.pathNumber}`;
//     previousViewPathBtn.disabled = view.pathNumber === 1;
//     nextViewPathBtn.disabled = !hasNextPath;
// }
//
// // The diagram text the main view draws: the whole file, or the blocks and arrows of the shown path.
// export function buildMainViewSource(graph: EditorGraph): string {
//     const view = state.pathView;
//     if (!view) {
//         renderPathViewControls(false);
//         if (state.functionsOnly)
//             return filterToFunctions(codeBox.value);
//         return codeBox.value;
//     }
//     const edges: Edge[] = graph.edges.map((edge) => [edge.from, edge.to]);
//     const path = findPathByNumber(findRoots(edges), edges, view.pathNumber!);
//     view.pathNumber = path.pathNumber;
//     view.pathIds = path.pathIds;
//     view.shownNodeIds = [...new Set(path.pathIds)];
//     view.protectedIds = path.pathIds;
//     renderPathViewControls(path.hasNextPath);
//     return buildSubsetSource(graph, view.shownNodeIds, buildPathEdges(path.pathIds));
// }

// function buildPathDiagram(graph: EditorGraph): PathDiagram {
//     const edges: Edge[] = graph.edges.map((edge) => [edge.from, edge.to]);
//     const decisionIds = [...graph.nodes.values()].filter((node) => node.kind === 'question').map((node) => node.id);
//     return { startIds: findRoots(edges), edges, decisionIds };
// }

// Digits are stored by decision id, so an edit keeps the digit of each decision that stays.
export function storeViewDigits(view: FilteredRouteView, diagram: PathDiagram, digits: number[]) {
    view.startDigit = digits[0];
    for (const [index, id] of diagram.decisionIds.entries())
        view.decisionDigits[id] = digits[index + 1];
}

// function renderPathViewControls() {
//     const view = state.pathView;
//     pathViewControls.hidden = !view;
//     onePathViewBtn.setAttribute('aria-pressed', String(!!view));
//     onePathViewBtn.disabled = state.functionsOnly;
//     functionsOnlyToggle.disabled = !!view;
// }

// // The diagram text the main view draws: the whole file, or the blocks and arrows of the shown path.
// export function buildMainViewSource(graph: EditorGraph): string {
//     renderPathViewControls();
//     const view = state.pathView;
//     if (!view) {
//         if (state.functionsOnly)
//             return filterToFunctions(codeBox.value);
//         return codeBox.value;
//     }
//     const diagram = buildPathDiagram(graph);
//     const path = walkDigitPath(diagram, listViewDigits(view, diagram));
//     storeViewDigits(view, diagram, path.digits);
//     view.pathIds = path.pathIds;
//     view.shownNodeIds = [...new Set(path.pathIds)];
//     view.protectedIds = path.pathIds;
//     renderPathNumber(diagram, path.digits);
//     return buildPathSource(graph, path.pathIds);
// }

// function buildOnePathSource(view: PathView, graph: EditorGraph): string {
//     const diagram = buildPathDiagram(graph);
//     const path = walkDigitPath(diagram, listViewDigits(view, diagram));
//     storeViewDigits(view, diagram, path.digits);
//     view.pathIds = path.pathIds;
//     view.shownNodeIds = [...new Set(path.pathIds)];
//     view.protectedIds = path.pathIds;
//     renderPathNumber(diagram, path.digits);
//     return buildPathSource(graph, path.pathIds);
// }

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

function buildDownstreamViewSource(view: FilteredRouteView, graph: EditorGraph): string {
    const routeIds = listClickedRouteIds(view, graph);
    const downstream = buildDownstreamSource(codeBox.value, graph, routeIds);
    view.pathIds = downstream.pathIds;
    view.shownNodeIds = downstream.shownNodeIds;
    view.protectedIds = downstream.protectedIds;
    if (downstream.hasNoPathNumber)
        copyDownstreamCommandBtn.disabled = true;
    return downstream.source;
}

function buildOnePathViewSource(view: FilteredRouteView, graph: EditorGraph): string {
    const onePath = buildOnePathSource(view, graph);
    storeViewDigits(view, onePath.diagram, onePath.digits);
    view.pathIds = onePath.pathIds;
    view.shownNodeIds = onePath.shownNodeIds;
    view.protectedIds = onePath.protectedIds;
    renderPathNumber(onePath.diagram, onePath.digits);
    return onePath.source;
}

// The diagram text the main view draws: the whole file, or the blocks and arrows of the view.
export function buildMainViewSource(graph: EditorGraph): string {
    closeViewWithRemovedBlock(graph);
    renderFilteredRouteViewControls();
    const view = state.filteredRouteView;
    if (!view) {
        if (state.functionsOnly)
            return filterToFunctions(codeBox.value);
        return codeBox.value;
    }
    const source = view.kind === 'downstream' ? buildDownstreamViewSource(view, graph) : buildOnePathViewSource(view, graph);
    const isLimitingEdits = isViewLimitingEdits(view);
    if (isLimitingEdits)
        setPhonePathFromRouteView(view, graph);
    return source;
}
