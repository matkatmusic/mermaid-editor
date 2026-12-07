// import { phonePath, state } from '../../app/state.ts';
import { getPhonePath, getState } from '../../app/state.ts';
import type { FilteredRouteView } from '../../model/filteredRouteViewModel.ts';

function getRenamedId(renames: Map<string, string>, id: string): string {
    return renames.get(id) ?? id;
}

function getRenamedNullableId(renames: Map<string, string>, id: string | null): string | null {
    if (id === null)
        return null;
    return getRenamedId(renames, id);
}

function getRenamedIds(renames: Map<string, string>, ids: string[]): string[] {
    const renamedIds: string[] = [];
    for (const id of ids)
        renamedIds.push(getRenamedId(renames, id));
    return renamedIds;
}

function getRenamedDecisionDigits(renames: Map<string, string>, decisionDigits: Record<string, number>): Record<string, number> {
    const renamedDecisionDigits: Record<string, number> = {};
    for (const [id, digit] of Object.entries(decisionDigits))
        renamedDecisionDigits[getRenamedId(renames, id)] = digit;
    return renamedDecisionDigits;
}

function renameFilteredRouteViewIds(renames: Map<string, string>, view: FilteredRouteView) {
    view.clickedIds = getRenamedIds(renames, view.clickedIds);
    const renamedClickHistory: string[][] = [];
    for (const ids of view.clickHistory)
        renamedClickHistory.push(getRenamedIds(renames, ids));
    view.clickHistory = renamedClickHistory;
    view.decisionDigits = getRenamedDecisionDigits(renames, view.decisionDigits);
}

export function renameStateIds(renames: Map<string, string>) {
    const state = getState();
    const phonePath = getPhonePath();
    for (let i = 0; i < phonePath.length; i++)
        phonePath[i] = getRenamedId(renames, phonePath[i]);
    state.selectedEditorNodeId = getRenamedNullableId(renames, state.selectedEditorNodeId);
    state.phoneStartNodeId = getRenamedNullableId(renames, state.phoneStartNodeId);
    state.phoneClickedNodeId = getRenamedNullableId(renames, state.phoneClickedNodeId);
    state.phoneFocusNodeId = getRenamedNullableId(renames, state.phoneFocusNodeId);
    state.phonePreviewChoiceId = getRenamedNullableId(renames, state.phonePreviewChoiceId);
    state.currentDecisionId = getRenamedNullableId(renames, state.currentDecisionId);
    state.selectedSubgraphId = getRenamedNullableId(renames, state.selectedSubgraphId);
    const view = state.filteredRouteView;
    if (view)
        renameFilteredRouteViewIds(renames, view);
}
