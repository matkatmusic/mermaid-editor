import { codeBox } from '../../app/dom.ts';
import { filterToFunctions } from '../../model/functionRouting.ts';
import { renderPathNumber, renderFilteredRouteViewControls } from '../../views/header-bar/filteredRouteViewControls.ts';
import { isViewLimitingEdits } from '../../model/filteredRouteViewModel.ts';
import type { FilteredRouteView } from '../../model/filteredRouteViewModel.ts';
import type { PathDiagram } from '../../model/pathDiagram.ts';
import { getState } from '../../app/state.ts';
import { buildOnePathSource } from '../../model/subsetSource.ts';
import type { EditorGraph } from '../../model/editorTypes.ts';
import { closeViewWithRemovedBlock, setPhonePathFromRouteView } from './filteredRouteViewState.ts';
import { buildDownstreamViewSource } from './filteredRouteViewDownstreamSource.ts';



// Digits are stored by decision id, so an edit keeps the digit of each decision that stays.
export function storeViewDigits(view: FilteredRouteView, diagram: PathDiagram, digits: number[]) {
    view.startDigit = digits[0];
    for (const [index, id] of diagram.decisionIds.entries())
        view.decisionDigits[id] = digits[index + 1];
}


// The diagram text of a one-path view. It also stores the path data on the view.


function buildOnePathViewSource(view: FilteredRouteView, graph: EditorGraph): string {
    const onePath = buildOnePathSource(view, graph);
    storeViewDigits(view, onePath.diagram, onePath.digits);
    view.pathIds = onePath.pathIds;
    view.shownNodeIds = onePath.shownNodeIds;
    view.protectedIds = onePath.protectedIds;
    renderPathNumber(onePath.diagram, onePath.digits);
    return onePath.source;
}

function buildUnfilteredViewSource(isFunctionsOnly: boolean): string {
    if (isFunctionsOnly)
        return filterToFunctions(codeBox.value);
    return codeBox.value;
}

// The diagram text the main view draws: the whole file, or the blocks and arrows of the view.
export function buildMainViewSource(graph: EditorGraph): string {
    closeViewWithRemovedBlock(graph);
    renderFilteredRouteViewControls();
    const state = getState();
    const view = state.filteredRouteView;
    if (!view)
        return buildUnfilteredViewSource(state.functionsOnly);
    const source = view.kind === 'downstream' ? buildDownstreamViewSource(view, graph) : buildOnePathViewSource(view, graph);
    const isLimitingEdits = isViewLimitingEdits(view);
    if (isLimitingEdits)
        setPhonePathFromRouteView(view, graph);
    return source;
}
