import { selectEditorNode } from './editorActions.ts';
import { applyAddedNodeSource } from './editorAddedNodeSource.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { setInspectorTextFocus } from '../../views/inspector/nodeInspectorFocus.ts';
import { buildChoiceId, getNextEditorId } from '../../model/sourceEditIds.ts';
import { buildSourceWithLinesReplaced } from '../../model/sourceEditLinesReplaced.ts';

export async function addStandaloneStaticBlock() {
    const graph = getEditorGraph();
    const staticId = getNextEditorId('B_NEW', graph);
    const newLines = [`  ${staticId}["New static block"]`];
    await applyAddedNodeSource(buildSourceWithLinesReplaced(graph, new Set(), newLines));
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
    await applyAddedNodeSource(buildSourceWithLinesReplaced(graph, new Set(), newLines));
    selectEditorNode(decisionId);
    setInspectorTextFocus();
}

// The menu table in viewport-menu.ts runs these two functions.
