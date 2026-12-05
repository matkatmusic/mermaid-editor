import type { EditorGraph } from '../../model/editor-types.ts';
import { buildChoiceAddedSource } from '../../model/source-edit-insert-after.ts';
import { buildChoiceId } from '../../model/source-edit-ids.ts';
import { applyEditorSource, selectEditorNode, setEditorActionPromise } from './editor-actions.ts';
import { state } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { diagramBox, outputBox } from '../../app/dom.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';

// async function appendChoiceToDecision(questionId: string, graph: EditorGraph) {
//   const removedLineIndexes = new Set<number>();
//   let suffix = 'NEW';
//   let n = 1;
//   while (graph.nodes.has(buildChoiceId(questionId, suffix)))
//     suffix = 'NEW' + (++n);
//   const cid = buildChoiceId(questionId, suffix);
//   const newLines = [`  ${cid}["New choice"]`, `  ${questionId} --> ${cid}`];
//   await applyEditorSource(buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines));
//   selectEditorNode(cid);
//   moveNodeToViewportCenter(outputBox, diagramBox, cid);
// }
async function appendChoiceToDecision(questionId: string, graph: EditorGraph) {
    let suffix = 'NEW';
    let n = 1;
    while (graph.nodes.has(buildChoiceId(questionId, suffix)))
        suffix = 'NEW' + (++n);
    const cid = buildChoiceId(questionId, suffix);
    await applyEditorSource(buildChoiceAddedSource(graph, questionId));
    selectEditorNode(cid);
    moveNodeToViewportCenter(outputBox, diagramBox, cid);
}

export function addChoiceOnDecision() {
    if (!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const questionId = state.selectedEditorNodeId;
    setEditorActionPromise(appendChoiceToDecision(questionId, graph));
}
