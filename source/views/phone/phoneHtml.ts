import { codeBox, phoneDiagramBox } from '../../app/dom.ts';
import './phoneResize.ts';
import type { Edge } from '../../model/editorTypes.ts';
import type { EditorGraph } from '../../model/editorTypes.ts';
import { getPhonePath, getState } from '../../app/state.ts';
import { isPhoneAwaitingStartNode, isPhoneShowingHistory } from '../../model/phoneRender.ts';
import { buildRows } from '../../model/phoneRows.ts';
import { refreshPhoneClassIndex } from './phoneNodeAppearance.ts';
import { buildPhoneBodyHtml } from './phoneHtmlBody.ts';
import { buildTopBarHtml } from './phoneTopBarHtml.ts';

// The clicked node keeps its animated border this long; matches the CSS animation.
function getPhoneClickedBorderMs() {
    return 3000;
}

// Capture phase and stopPropagation: the click on the copy button only copies.
async function copyPhoneNodeName(event: Event) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-copy-name]');
    if (!button)
        return;
    event.stopPropagation();
    await navigator.clipboard.writeText(button.dataset.copyName!);
}

// The same listener function and capture flag add only one listener, however often this runs.
function registerPhoneNodeNameCopy() {
    phoneDiagramBox.addEventListener('click', copyPhoneNodeName, true);
}

function renderPhoneStartPrompt(edges: Edge[], graph: EditorGraph) {
    phoneDiagramBox.innerHTML = `${buildTopBarHtml(edges, graph, 0)}<div id="phoneStartPrompt">Select a starting node to walk a path through that diagram</div>`;
}

function applyScrollToBottom(selector: string) {
    const box = phoneDiagramBox.querySelector<HTMLElement>(selector);
    if (box)
        box.scrollTop = box.scrollHeight;
}

function markRecentlyClickedPhoneNode() {
    const state = getState();
    const hasClickedNode = state.phoneClickedNodeId !== null;
    if (!hasClickedNode)
        return;
    const isClickRecent = Date.now() - state.phoneClickedAtMs < getPhoneClickedBorderMs();
    if (!isClickRecent)
        return;
    const clickedEl = phoneDiagramBox.querySelector(`[data-node-id="${state.phoneClickedNodeId}"]`);
    if (clickedEl)
        clickedEl.classList.add('phone-clicked');
}

function isStartPromptShown(edges: Edge[], graph: EditorGraph) {
    const state = getState();
    const phonePath = getPhonePath();
    const isHistoryShown = isPhoneShowingHistory(state);
    if (!isHistoryShown)
        return false;
    return isPhoneAwaitingStartNode(edges, graph, phonePath, state.phoneStartNodeId);
}

export function renderPhone(edges: Edge[], graph: EditorGraph) {
    registerPhoneNodeNameCopy();
    refreshPhoneClassIndex(codeBox.value);
    const isStartPromptNeeded = isStartPromptShown(edges, graph);
    if (isStartPromptNeeded) {
        renderPhoneStartPrompt(edges, graph);
        return;
    }
    const rows = buildRows(edges, graph);
    phoneDiagramBox.innerHTML = buildPhoneBodyHtml(rows, edges, graph);
    applyScrollToBottom('#phoneHistory');
    applyScrollToBottom('#phoneFooter');
    markRecentlyClickedPhoneNode();
}
