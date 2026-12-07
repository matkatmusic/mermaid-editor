import { codeBox, nodeActions, phoneDiagramBox, selectedNodeBox } from '../../app/dom.ts';
import { renderEditorSelection } from '../../views/main-diagram/renderHelpers.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { buildEditorSourceWithMetadata, getMermaidLibrary, writeEditorSourceAndRender } from './editorSourceWrite.ts';
import { saveDiagram } from '../file/diagramSave.ts';
// import { buildSourceWithHexagonDecisions } from './editor-parse.ts';
import { renderNodeInspector } from '../../views/inspector/nodeInspector.ts';
import { renderSourceLines } from '../../views/editor-drawer/sourceLines.ts';
import { refreshSearchMatches } from '../navigation/nodeSearch.ts';
import { saveTypingBurstToEditorHistory } from './editorHistory.ts';
import { buildSourceWithEmptyTextsNamed } from '../../model/labelCode.ts';

// declare global {
//     interface Window {
//         editorActionPromise: Promise<void>;
//     }
// }
type EditorActionWindow = Window & { editorActionPromise: Promise<void> };

export async function applyEditorSource(source: string, options?: { recordHistory?: boolean }) {
    // Text typed just before this edit is its own undo step.
    await saveTypingBurstToEditorHistory();
    const state = getState();
    if (state.isCollectingEdits) {
        codeBox.value = source;
        return;
    }
    // await mermaid.parse(source);
    const sourceWithMetadata = buildEditorSourceWithMetadata(source);
    await getMermaidLibrary().parse(buildSourceWithEmptyTextsNamed(sourceWithMetadata));
    await writeEditorSourceAndRender(sourceWithMetadata, options);
    await saveAndReselectEditorNode();
}

async function saveAndReselectEditorNode() {
    const state = getState();
    const hasSaveTarget = !!state.currentName || !!state.openedFileHandle || !!state.loadedPath;
    // if (!hasSaveTarget)
    //   throw new Error('No diagram file is loaded to auto-save into');
    // The save can add subgraph prefixes to the text, so the search below must come after it.
    if (hasSaveTarget)
        await saveDiagram();
    refreshSearchMatches();
    // selectEditorNode(null);
    // selectEditorNode(state.selectedEditorNodeId);
    selectEditorNode(state.selectedEditorNodeId, state.selectedSubgraphId);
    // With no file this opens the save window, so it comes last: the edit is then complete on screen.
    if (!hasSaveTarget)
        await saveDiagram();
}

// Retired by task 87 change: both Q_X{"text"} (diamond) and Q_X{{"text"}} (hexagon) stay valid, so a load changes nothing.
// export async function rewriteDecisionsAsHexagons() {
//   const rewrittenSource = buildSourceWithHexagonDecisions(codeBox.value);
//   const isAlreadyHexagons = rewrittenSource === codeBox.value;
//   if (isAlreadyHexagons)
//     return;
//   await applyEditorSource(rewrittenSource);
// }

function clearFailedAction() {}

export function appendEditorAction(action: () => Promise<void>) {
    const state = getState();
    // A rejected action must not permanently block every action queued after it.
    setEditorActionPromise(state.editorActionPromise.catch(clearFailedAction).then(action));
}

export function executeEditorAction(action: () => Promise<void>) {
    appendEditorAction(action);
}

// export function selectEditorNode(id: string | null) {
export function selectEditorNode(id: string | null, subgraphId: string | null = null) {
    const state = getState();
    state.selectedEditorNodeId = id;
    state.selectedSubgraphId = subgraphId;
    // A selected subgraph has no phone path.
    phoneDiagramBox.style.visibility = subgraphId ? 'hidden' : '';
    state.multiSelectedNodeIds = [];
    clearStaleNodeFollowUps(id);
    state.pendingRemoval = null;
    nodeActions.classList.remove('removing');
    nodeActions.classList.toggle('open', !!id);
    selectedNodeBox.textContent = id ?? '';
    renderSourceLines();
    renderRemovalPreview();
}

function clearStaleNodeFollowUps(id: string | null) {
    const state = getState();
    if (state.advanceAfterDecisionText?.decisionId !== id)
        state.advanceAfterDecisionText = null;
    if (state.focusDestinationAfterTextId !== id)
        state.focusDestinationAfterTextId = null;
}

export function renderRemovalPreview() {
    renderEditorSelection();
    renderNodeInspector();
}

export function setEditorActionPromise(promise: Promise<void>) {
    const state = getState();
    state.editorActionPromise = promise;
    // (window as any).editorActionPromise = promise;
    // window.editorActionPromise = promise;
    (window as unknown as EditorActionWindow).editorActionPromise = promise;
}

// setEditorActionPromise(Promise.resolve());
// The page needs window.editorActionPromise at load, and the top level allows no call.
class EditorActionPromiseInitializer {
    private constructor() {}

    static {
        setEditorActionPromise(Promise.resolve());
    }
}

