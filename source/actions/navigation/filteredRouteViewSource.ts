import { codeBox } from '../../app/dom.ts';
import { filterToFunctions } from '../../model/functionRouting.ts';
import { renderPathNumber, renderFilteredRouteViewControls } from '../../views/header-bar/filteredRouteViewControls.ts';
import { isViewLimitingEdits } from '../../model/filteredRouteViewModel.ts';
import type { FilteredRouteView } from '../../model/filteredRouteViewModel.ts';
import type { PathDiagram } from '../../model/pathDiagram.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { buildOnePathSource } from '../../model/subsetSource.ts';
import type { EditorGraph } from '../../model/editorTypes.ts';
import { closeViewWithRemovedBlock, setPhonePathFromRouteView } from './filteredRouteViewState.ts';
import { buildDownstreamViewSource } from './filteredRouteViewDownstreamSource.ts';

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
    const state = getState();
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
