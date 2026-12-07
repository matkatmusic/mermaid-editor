// import { codeBox } from '../../app/dom.ts';
import { codeBox, outputBox } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { buildSourceWithMetadata } from '../../model/editorMetadata.ts';
import { saveDiagram } from './diagramSave.ts';
import { renderSourceLines } from '../../views/editor-drawer/sourceLines.ts';

export async function saveEditorViewState() {
    const state = getState();
    const hasSaveTarget = !!state.currentName || !!state.openedFileHandle || !!state.loadedPath;
    if (!hasSaveTarget)
        return;
    // const sourceWithMetadata = buildSourceWithMetadata(codeBox.value);
    // const sourceWithMetadata = buildSourceWithMetadata(codeBox.value, { lastSelectedNodeId: state.selectedEditorNodeId, outputScrollLeft: outputBox.scrollLeft, outputScrollTop: outputBox.scrollTop, mainZoomPercent: state.mainZoomPercent });
    const sourceWithMetadata = buildSourceWithMetadata(codeBox.value, { lastSelectedNodeId: state.selectedEditorNodeId, outputScrollLeft: outputBox.scrollLeft, outputScrollTop: outputBox.scrollTop, mainZoomPercent: state.mainZoomPercent, phoneViewShown: state.phoneViewShown, drawerFontSizePx: state.drawerFontSizePx, inspectorFontSizePx: state.inspectorFontSizePx });
    if (sourceWithMetadata === codeBox.value)
        return;
    const { scrollTop, selectionStart, selectionEnd } = codeBox;
    codeBox.value = sourceWithMetadata;
    codeBox.scrollTop = scrollTop;
    codeBox.setSelectionRange(selectionStart, selectionEnd);
    renderSourceLines();
    await saveDiagram();
}
