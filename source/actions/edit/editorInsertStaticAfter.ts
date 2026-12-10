import type { EditorGraph } from '../../model/editorTypes.ts';
import { buildStaticAddedAfterSource, buildStaticInsertedAfterSource } from '../../model/sourceEditInsertAfter.ts';
import { getNextEditorId } from '../../model/sourceEditIds.ts';
import { selectEditorNode } from './editorActions.ts';
import { applyAddedNodeSource } from './editorAddedNodeSource.ts';
import { getState } from '../../app/state.ts';
import { setInspectorTextFocus } from '../../views/inspector/nodeInspectorFocus.ts';
import { diagramBox, outputBox } from '../../app/dom.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';

export async function createStaticAfter(sourceId: string, graph: EditorGraph) {
    const staticId = getNextEditorId('B_NEW', graph);
    await applyAddedNodeSource(buildStaticAddedAfterSource(graph, sourceId));
    const state = getState();
    state.focusDestinationAfterTextId = staticId;
    selectEditorNode(staticId);
    setInspectorTextFocus();
}

export async function insertStaticAfterNode(sourceId: string, graph: EditorGraph) {
    const staticId = getNextEditorId('B_NEW', graph);
    await applyAddedNodeSource(buildStaticInsertedAfterSource(graph, sourceId));
    const state = getState();
    state.focusDestinationAfterTextId = staticId;
    selectEditorNode(staticId);
    moveNodeToViewportCenter(outputBox, diagramBox, staticId);
    setInspectorTextFocus();
}
