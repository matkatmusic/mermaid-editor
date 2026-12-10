import { backDownstreamViewBtn, copyDownstreamCommandBtn, copyPathCommandBtn, downstreamViewControls, functionsOnlyToggle, nextViewPathBtn, filteredRouteViewControls, filteredRouteViewSelect, previousViewPathBtn, viewPathLabel } from '../../app/dom.ts';
import { getState } from '../../app/state.ts';
import { findNeighbourDigits } from '../../model/pathNeighbourDigits.ts';
import { formatPathNumber } from '../../model/pathDiagram.ts';
import type { PathDiagram } from '../../model/pathDiagram.ts';

export function renderFilteredRouteViewControls() {
    const state = getState();
    const view = state.filteredRouteView;
    const isOnePath = view?.kind === 'onePath';
    const isDownstream = view?.kind === 'downstream';
    filteredRouteViewControls.hidden = !isOnePath;
    downstreamViewControls.hidden = !isDownstream;
    filteredRouteViewSelect.value = view?.kind ?? 'all';
    filteredRouteViewSelect.disabled = state.functionsOnly;
    backDownstreamViewBtn.disabled = !view?.clickHistory.length;
    functionsOnlyToggle.disabled = !!view;
    // A copy button needs a file for the command, and the downstream one needs a clicked route.
    const hasFile = !!state.loadedPath;
    copyPathCommandBtn.disabled = !hasFile;
    copyDownstreamCommandBtn.disabled = !hasFile || !view?.clickedIds.length;
}

export function renderPathNumber(diagram: PathDiagram, digits: number[]) {
    viewPathLabel.textContent = `Path ${formatPathNumber(digits)}`;
    previousViewPathBtn.disabled = !findNeighbourDigits(diagram, digits, -1);
    nextViewPathBtn.disabled = !findNeighbourDigits(diagram, digits, 1);
}
