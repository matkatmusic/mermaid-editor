import type { EditorGraph } from '../../model/editor-types.ts';
import { buildStaticAddedAfterSource, buildStaticInsertedAfterSource } from '../../model/source-edit-insert-after.ts';
import { getNextEditorId } from '../../model/source-edit-ids.ts';
import { applyEditorSource, selectEditorNode } from './editor-actions.ts';
import { state } from '../../app/state.ts';
import { setInspectorTextFocus } from '../../views/inspector/node-inspector-focus.ts';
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
    state.focusDestinationAfterTextId = staticId;
    selectEditorNode(staticId);
    moveNodeToViewportCenter(outputBox, diagramBox, staticId);
    setInspectorTextFocus();
}
