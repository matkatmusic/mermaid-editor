import type { EditorGraph } from '../../model/editorTypes.ts';
import { buildStaticAddedAfterSource, buildStaticInsertedAfterSource } from '../../model/sourceEditInsertAfter.ts';
import { getNextEditorId } from '../../model/sourceEditIds.ts';
import { applyEditorSource, selectEditorNode } from './editorActions.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { setInspectorTextFocus } from '../../views/inspector/nodeInspectorFocus.ts';
import { diagramBox, outputBox } from '../../app/dom.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';

// export async function createStaticAfter(sourceId: string, graph: EditorGraph) {
//   const staticId = getNextEditorId('B_NEW', graph);
//   const source = `${replaceOutgoing(sourceId, staticId, graph)}\n  ${staticId}["New static block"]`;
//   await applyEditorSource(source);
//   state.focusDestinationAfterTextId = staticId;
//   selectEditorNode(staticId);
//   setInspectorTextFocus();
// }
export async function createStaticAfter(sourceId: string, graph: EditorGraph) {
    const staticId = getNextEditorId('B_NEW', graph);
    await applyEditorSource(buildStaticAddedAfterSource(graph, sourceId));
    const state = getState();
    state.focusDestinationAfterTextId = staticId;
    selectEditorNode(staticId);
    setInspectorTextFocus();
}

// export async function insertStaticAfterNode(sourceId: string, graph: EditorGraph) {
//   const staticId = getNextEditorId('B_NEW', graph);
//   const oldDestination = findOutgoingDestination(sourceId, graph);
//   const newLines = [`  ${staticId}["New static block"]`];
//   if (oldDestination)
//     newLines.push(`  ${staticId} --> ${oldDestination}`);
//   const source = `${replaceOutgoing(sourceId, staticId, graph)}\n${newLines.join('\n')}`;
//   await applyEditorSource(source);
//   state.focusDestinationAfterTextId = staticId;
//   selectEditorNode(staticId);
//   moveNodeToViewportCenter(outputBox, diagramBox, staticId);
//   setInspectorTextFocus();
// }
export async function insertStaticAfterNode(sourceId: string, graph: EditorGraph) {
    const staticId = getNextEditorId('B_NEW', graph);
    await applyEditorSource(buildStaticInsertedAfterSource(graph, sourceId));
    const state = getState();
    state.focusDestinationAfterTextId = staticId;
    selectEditorNode(staticId);
    moveNodeToViewportCenter(outputBox, diagramBox, staticId);
    setInspectorTextFocus();
}
