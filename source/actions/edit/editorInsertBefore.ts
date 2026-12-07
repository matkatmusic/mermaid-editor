import { getState } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { buildDecisionInsertedBeforeSource, buildDecisionWithTwoChoicesInsertedBeforeSource, buildLeadingStaticAddedSource, buildStaticInsertedBeforeSource } from '../../model/sourceEditInsertBefore.ts';
import { getNextEditorId } from '../../model/sourceEditIds.ts';
import { applyEditorSource, selectEditorNode, setEditorActionPromise } from './editorActions.ts';
import { diagramBox, outputBox } from '../../app/dom.ts';
import { moveNodeToViewportCenter } from '../../views/main-diagram/zoom.ts';

export function insertStaticBefore() {
    const state = getState();
    if(!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    setEditorActionPromise(applyEditorSource(buildStaticInsertedBeforeSource(graph, state.selectedEditorNodeId)));
}

export function insertDecisionBefore() {
    const state = getState();
    if(!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const decisionId = getNextEditorId('Q_NEW', graph);
    const appliedSource = applyEditorSource(buildDecisionInsertedBeforeSource(graph, state.selectedEditorNodeId));
    function moveDecisionToViewportCenter() {
        moveNodeToViewportCenter(outputBox, diagramBox, decisionId);
    }
    setEditorActionPromise(appliedSource.then(moveDecisionToViewportCenter));
}

export function addLeadingStaticBlock() {
    const state = getState();
    if(!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const staticId = getNextEditorId('B_NEW', graph);
    const appliedSource = applyEditorSource(buildLeadingStaticAddedSource(graph, state.selectedEditorNodeId));
    function selectStaticAndMoveToViewportCenter() {
        selectEditorNode(staticId);
        moveNodeToViewportCenter(outputBox, diagramBox, staticId);
    }
    setEditorActionPromise(appliedSource.then(selectStaticAndMoveToViewportCenter));
}

export function insertDecisionWithTwoChoicesBefore() {
    const state = getState();
    if(!state.selectedEditorNodeId)
        return;
    const graph = getEditorGraph();
    const decisionId = getNextEditorId('Q_NEW', graph);
    const appliedSource = applyEditorSource(buildDecisionWithTwoChoicesInsertedBeforeSource(graph, state.selectedEditorNodeId));
    function moveDecisionToViewportCenter() {
        moveNodeToViewportCenter(outputBox, diagramBox, decisionId);
    }
    setEditorActionPromise(appliedSource.then(moveDecisionToViewportCenter));
}
