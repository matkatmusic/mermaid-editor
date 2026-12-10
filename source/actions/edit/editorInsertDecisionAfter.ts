import type { EditorGraph } from '../../model/editorTypes.ts';
import { buildDecisionInsertedAfterSource } from '../../model/sourceEditInsertAfter.ts';
import { getNextEditorId } from '../../model/sourceEditIds.ts';
import { selectEditorNode } from './editorActions.ts';
import { applyAddedNodeSource } from './editorAddedNodeSource.ts';
import { getState } from '../../app/state.ts';
import { setInspectorTextFocus } from '../../views/inspector/nodeInspectorFocus.ts';
import { diagramBox, outputBox } from '../../app/dom.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';
import { isViewLimitingEdits } from '../../model/filteredRouteViewModel.ts';

export async function insertDecisionAfterNode(sourceId: string, graph: EditorGraph) {
    const state = getState();
    const decisionId = getNextEditorId('Q_NEW', graph);
    const isViewOn = isViewLimitingEdits(state.filteredRouteView);
    await applyAddedNodeSource(buildDecisionInsertedAfterSource(graph, sourceId, isViewOn));
    selectEditorNode(decisionId);
    moveNodeToViewportCenter(outputBox, diagramBox, decisionId);
    setInspectorTextFocus();
}

export async function createDecisionAfter(sourceId: string, graph: EditorGraph) {
    await insertDecisionAfterNode(sourceId, graph);
}
