import { getState } from '../../app/state.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { buildBlockConvertedToLeadingSource } from '../../model/sourceEditConvertToLeading.ts';
import { appendEditorAction } from './editorActions.ts';
import { applySourceAndKeepSelection } from './editorMultiNodeApply.ts';

export function convertSelectedBlockToLeadingBlock() {
    const state = getState();
    const nodeId = state.selectedEditorNodeId!;
    async function applyConversion() {
        await applySourceAndKeepSelection(buildBlockConvertedToLeadingSource(getEditorGraph(), nodeId), [nodeId]);
    }
    appendEditorAction(applyConversion);
}
