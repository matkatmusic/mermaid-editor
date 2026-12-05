// import { applyEditorSource, selectEditorNode } from './editor-actions.ts';
// import { appendEditorAction, applyEditorSource, selectEditorNode } from './editor-actions.ts';
import { applyEditorSource, selectEditorNode } from './editor-actions.ts';
// import { addDecisionBlockMenuBtn, addStaticBlockMenuBtn } from '../../app/dom.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { setInspectorTextFocus } from '../../views/inspector/node-inspector-focus.ts';
import { buildChoiceId, getNextEditorId } from '../../model/source-edit-ids.ts';
import { buildSourceWithLinesReplaced } from '../../model/source-edit-lines-replaced.ts';

export async function addStandaloneStaticBlock() {
    const graph = getEditorGraph();
    const staticId = getNextEditorId('B_NEW', graph);
    const newLines = [`  ${staticId}["New static block"]`];
    await applyEditorSource(buildSourceWithLinesReplaced(graph, new Set(), newLines));
    selectEditorNode(staticId);
    setInspectorTextFocus();
}

export async function addStandaloneDecisionBlock() {
    const graph = getEditorGraph();
    const decisionId = getNextEditorId('Q_NEW', graph);
    const yesId = buildChoiceId(decisionId, 'Y');
    const noId = buildChoiceId(decisionId, 'N');
    const newLines = [
        `  ${decisionId}{{"New Decision"}}`,
        `  ${yesId}["Yes"]`,
        `  ${noId}["No"]`,
        `  ${decisionId} --> ${yesId}`, `  ${decisionId} --> ${noId}`,
    ];
    await applyEditorSource(buildSourceWithLinesReplaced(graph, new Set(), newLines));
    selectEditorNode(decisionId);
    setInspectorTextFocus();
}

// The menu table in viewport-menu.ts runs these two functions.
// function addDecisionBlockFromMenu() {
//   appendEditorAction(addStandaloneDecisionBlock);
// }
//
// function addStaticBlockFromMenu() {
//   appendEditorAction(addStandaloneStaticBlock);
// }
//
// addDecisionBlockMenuBtn.addEventListener('click', addDecisionBlockFromMenu);
// addStaticBlockMenuBtn.addEventListener('click', addStaticBlockFromMenu);
