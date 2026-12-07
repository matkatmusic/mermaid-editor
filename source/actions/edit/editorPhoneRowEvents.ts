import { codeBox, diagramBox, outputBox, phoneDiagramBox } from '../../app/dom.ts';
import { selectEditorNode } from './editorActions.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { render } from '../../views/main-diagram/render.ts';
import { selectPhonePathToNode } from '../navigation/phonePathSelection.ts';
import { parseEdges } from '../../model/diagramSource.ts';
import { selectNodeSourceLine } from '../../views/editor-drawer/sourceLines.ts';
import { saveEditorViewState } from '../file/editorViewState.ts';
import { blockMoveWhileNodeNameIsInvalid } from './editorRename.ts';
// import { filterDownstreamView } from './path-view.ts';
import { filterDownstreamView } from '../navigation/filteredRouteViewClicks.ts';
import { isNodeDrawn } from '../navigation/filteredRouteViewState.ts';

function findPhoneRowThatMayBeSelected(event: MouseEvent): HTMLElement | null {
    const row = (event.target as HTMLElement).closest<HTMLElement>('.phone-block, .phone-question, .phone-choice-chosen');
    if (!row)
        return null;
    const isDrawn = isNodeDrawn(row.dataset.nodeId!);
    if (!isDrawn)
        return null;
    const isMoveRefused = blockMoveWhileNodeNameIsInvalid();
    if (isMoveRefused)
        return null;
    return row;
}

function selectNodeInEditor(nodeId: string) {
    selectNodeSourceLine(nodeId);
    selectEditorNode(nodeId);
    saveEditorViewState();
}

// A tap on a side node acts like a click on it in the main view; true means done.
async function applySidePathTap(nodeId: string): Promise<boolean> {
    const state = getState();
    const isDownstreamView = state.filteredRouteView?.kind === 'downstream';
    if (isDownstreamView) {
        filterDownstreamView(nodeId);
        return true;
    }
    if (!state.filteredRouteView)
        selectPhonePathToNode(nodeId, parseEdges(codeBox.value), getEditorGraph());
    await render();
    return false;
}

function moveMainViewToNode(nodeId: string) {
    const node = diagramBox.querySelector('[id*="flowchart-' + nodeId + '-"]')!;
    const outputRect = outputBox.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    outputBox.scrollBy({
        left: nodeRect.left + nodeRect.width / 2 - outputRect.left - outputBox.clientWidth / 2,
        top: nodeRect.top + nodeRect.height / 2 - outputRect.top - outputBox.clientHeight / 2,
        behavior: 'smooth',
    });
}

async function selectPhoneRow(event: MouseEvent) {
    const row = findPhoneRowThatMayBeSelected(event);
    if (!row)
        return;
    const nodeId = row.dataset.nodeId!;
    selectNodeInEditor(nodeId);
    const isSideNode = row.closest('.phone-side-path') !== null;
    if (isSideNode) {
        const isTapFinished = await applySidePathTap(nodeId);
        if (isTapFinished)
            return;
    }
    moveMainViewToNode(nodeId);
}

// renderPhone scrolls to the bottom; the tapped place must stay in view.
async function renderPhoneKeepingScrollTops() {
    const historyTop = phoneDiagramBox.querySelector('#phoneHistory')!.scrollTop;
    const footerTop = phoneDiagramBox.querySelector('#phoneFooter')!.scrollTop;
    await render();
    phoneDiagramBox.querySelector('#phoneHistory')!.scrollTop = historyTop;
    phoneDiagramBox.querySelector('#phoneFooter')!.scrollTop = footerTop;
}

function moveOpenedNoteIntoView(toggleSelector: string, toggleIndex: number) {
    // const openedArea = phoneDiagramBox.querySelectorAll(toggleSelector)[toggleIndex].closest('.phone-note-area')!;
    // The note box stands right above the row of its button.
    const openedButton = phoneDiagramBox.querySelectorAll(toggleSelector)[toggleIndex];
    const noteBox = openedButton.closest('.phone-side-badges')!.previousElementSibling!;
    // The node under the button comes into view first; the note wins if both do not fit.
    openedButton.closest('.phone-side-area, .phone-note-area')!.nextElementSibling!.scrollIntoView({ block: 'nearest' });
    // 'nearest' leaves a fully visible note where it is.
    // openedArea.querySelector('.phone-note')!.scrollIntoView({ block: 'nearest' });
    noteBox.scrollIntoView({ block: 'nearest' });
}

async function renderPhoneAndShowOpenedNote(button: HTMLButtonElement, key: string) {
    const state = getState();
    // A node can be drawn twice, so the place of the tapped button tells which note was opened.
    const toggleSelector = `[data-open-toggle="${CSS.escape(key)}"]`;
    const toggleIndex = [...phoneDiagramBox.querySelectorAll(toggleSelector)].indexOf(button);
    const noteNodeId = button.dataset.noteOf;
    await renderPhoneKeepingScrollTops();
    if (!noteNodeId)
        return;
    const isKeyOpen = state.phoneOpenKeys.has(key);
    if (!isKeyOpen)
        return;
    moveOpenedNoteIntoView(toggleSelector, toggleIndex);
}

// const togglePhoneSidePath = async (event: MouseEvent) => {
async function togglePhoneOpenPart(event: MouseEvent) {
    const state = getState();
    // const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-side-toggle]');
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-open-toggle]');
    if (!button)
        return;
    // const key = button.dataset.sideToggle!;
    // if (!state.phoneOpenSidePaths.delete(key))
    //   state.phoneOpenSidePaths.add(key);
    const key = button.dataset.openToggle!;
    const wasKeyOpen = state.phoneOpenKeys.delete(key);
    if (!wasKeyOpen)
        state.phoneOpenKeys.add(key);
    await renderPhoneAndShowOpenedNote(button, key);
}

export function registerPhoneRowEvents() {
    phoneDiagramBox.addEventListener('click', selectPhoneRow);
    // phoneDiagramBox.addEventListener('click', togglePhoneSidePath);
    phoneDiagramBox.addEventListener('click', togglePhoneOpenPart);
}
