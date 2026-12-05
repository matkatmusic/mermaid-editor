import { codeBox, diagramBox, outputBox } from '../../app/dom.ts';
import { phonePath, state } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { parseEdges } from '../../model/diagram-source.ts';
import { getChosenPathIds } from '../../model/path-export.ts';
import { findBlockToSelectAfterRemoval } from '../../model/removal-selection.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { isNodeDrawn } from '../navigation/filtered-route-view-state.ts';
import { applyEditorSource, selectEditorNode } from './editor-actions.ts';

// Applies a removal, then selects and centres a neighbour block on the redrawn diagram.
export async function applyRemovalAndSelectNeighbor(newSource: string, anchorId: string, keptChildId?: string) {
    const graphBefore = getEditorGraph();
    // The redraw empties a phone path that holds a removed block, so read the path first.
    const phoneWalkIds = getChosenPathIds(parseEdges(codeBox.value), graphBefore, phonePath, state.phoneStartNodeId);
    await applyEditorSource(newSource);
    const nextId = findBlockToSelectAfterRemoval({ graphBefore, graphAfter: getEditorGraph(), anchorId, phoneWalkIds, isDrawn: isNodeDrawn, keptChildId });
    selectEditorNode(nextId);
    if (nextId)
        moveNodeToViewportCenter(outputBox, diagramBox, nextId);
}
