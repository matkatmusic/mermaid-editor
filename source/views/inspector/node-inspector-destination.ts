import type { EditorGraph, EditorNode } from '../../model/editor-types.ts';
import { destinationRow, destinationSelect, nodeInspectorDismissBtn } from '../../app/dom.ts';
import { NEW_DECISION_DESTINATION, NEW_STATIC_DESTINATION, state } from '../../app/state.ts';
import { findOutgoingDestination } from '../../model/source-edit-ids.ts';
// import { decodeLabelLineBreaks, decodeLabelQuotes, getOneLineLabel } from '../../model/editor-parse.ts';
import { getOneLineLabel } from '../../model/editor-label-text.ts';
import { isViewLimitingEdits } from '../../model/filtered-route-view-model.ts';

function addCandidateDestinationOptions(node: EditorNode, graph: EditorGraph, destination: string | null | undefined) {
    const candidates = Array.from(graph.nodes.values());
    for (let i = 0; i < candidates.length; i++) {
        const candidate = candidates[i];
        const isSelf = candidate.id === node.id;
        const isHiddenChoice = candidate.kind === 'choice' && candidate.id !== destination;
        if (isSelf)
            continue;
        if (isHiddenChoice)
            continue;
        destinationSelect.add(new Option(`${getOneLineLabel(candidate.label)} (${candidate.id})`, candidate.id));
    }
}

function addMissingDestinationOption(graph: EditorGraph, destination: string | null | undefined) {
    if (destination) {
        const isDestinationInGraph = graph.nodes.has(destination);
        if (!isDestinationInGraph)
            destinationSelect.add(new Option(destination, destination));
    }
}

function fillDestinationSelect(node: EditorNode, graph: EditorGraph) {
    destinationSelect.add(new Option('Terminal', ''));
    destinationSelect.add(new Option('New static block', NEW_STATIC_DESTINATION));
    destinationSelect.add(new Option('New Decision block', NEW_DECISION_DESTINATION));
    const destination = findOutgoingDestination(node.id, graph);
    addCandidateDestinationOptions(node, graph, destination);
    addMissingDestinationOption(graph, destination);
    destinationSelect.value = destination ?? '';
    nodeInspectorDismissBtn.textContent = destination ? 'Cancel' : 'Close';
}

export function renderNodeDestination(node: EditorNode, graph: EditorGraph) {
    const hasDestination = node.kind !== 'question';
    destinationRow.hidden = !hasDestination;
    // A filtered route view does not allow a new destination.
    // if (state.pathView)
    const isLimitingEdits = isViewLimitingEdits(state.filteredRouteView);
    if (isLimitingEdits)
        destinationRow.hidden = true;
    destinationSelect.replaceChildren();
    nodeInspectorDismissBtn.textContent = 'Cancel';
    if (hasDestination)
        fillDestinationSelect(node, graph);
}
