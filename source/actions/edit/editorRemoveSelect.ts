import { codeBox, diagramBox, outputBox } from '../../app/dom.ts';
import { getPhonePath, getState } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { parseEdges } from '../../model/diagramSource.ts';
import { getChosenPathIds } from '../../model/pathExport.ts';
import { findBlockToSelectAfterRemoval } from '../../model/removalSelection.ts';
import { parseEditorGraph } from '../../model/editorGraphParse.ts';
import { DECISION_TO_BLOCK_REFUSAL, listDecisionToBlockArrows } from '../../model/editorGraphParseChecks.ts';
import { renderInspectorNotice } from '../../views/inspector/nodeInspectorNotice.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { isNodeDrawn } from '../navigation/filteredRouteViewState.ts';
import { applyEditorSource, selectEditorNode } from './editorActions.ts';

// A removal that points a decision at a block is not applied; the notice says why.
export function blockRemovalThatBreaksRule(newSource: string): boolean {
    const isRuleBroken = listDecisionToBlockArrows(parseEditorGraph(newSource).graph).length > 0;
    if (!isRuleBroken)
        return false;
    renderInspectorNotice(DECISION_TO_BLOCK_REFUSAL);
    return true;
}

// Applies a removal, then selects and centres a neighbour block on the redrawn diagram.
export async function applyRemovalAndSelectNeighbor(newSource: string, anchorId: string, keptChildId?: string) {
    const state = getState();
    const phonePath = getPhonePath();
    const graphBefore = getEditorGraph();
    // The redraw empties a phone path that holds a removed block, so read the path first.
    const phoneWalkIds = getChosenPathIds(parseEdges(codeBox.value), graphBefore, phonePath, state.phoneStartNodeId);
    await applyEditorSource(newSource);
    const nextId = findBlockToSelectAfterRemoval({ graphBefore, graphAfter: getEditorGraph(), anchorId, phoneWalkIds, isDrawn: isNodeDrawn, keptChildId });
    selectEditorNode(nextId);
    if (nextId)
        moveNodeToViewportCenter(outputBox, diagramBox, nextId);
}
