import type { EditorGraph } from '../../model/editorTypes.ts';
import { buildChoiceAddedSource } from '../../model/sourceEditInsertAfter.ts';
import { buildChoiceId } from '../../model/sourceEditIds.ts';
import { applyEditorSource, selectEditorNode, setEditorActionPromise } from './editorActions.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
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
    const state = getState();
    if (!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const questionId = state.selectedEditorNodeId;
    setEditorActionPromise(appendChoiceToDecision(questionId, graph));
}
