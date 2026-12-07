import { codeBox, diagramBox, errorBox, errorLog, multiSelectBadge } from '../../app/dom.ts';
import { renderErrorMessageWithLineLinks } from '../editor-drawer/errorLineLinks.ts';
import type { Edge } from '../../model/editorTypes.ts';
import { getChosenAnswers, getState } from '../../app/state.ts';
import { parseEdges } from '../../model/diagramSource.ts';
import { findTrail } from '../../model/decisionTrail.ts';

export function applyPathHighlight() {
    const svgNodes = diagramBox.querySelectorAll('g.node');
    const svgEdges = diagramBox.querySelectorAll('path.flowchart-link');
    const edges = parseEdges(codeBox.value);
    const chosenAnswers = getChosenAnswers();
    const bright = chosenAnswers.size ? findTrail(edges, chosenAnswers) : null;
    const isDim = (id: string | undefined) => bright !== null && !bright.has(id!);
    for (const el of svgNodes)
        el.classList.toggle('dim', isDim(getNodeId(el)));
    for (const el of svgEdges) {
        const [from, to] = getEdgeEnds(el, edges);
        el.classList.toggle('dim', isDim(from) || isDim(to));
    }
}

export function getEdgeEnds(el: Element, edges: Edge[]) {
    for (const edge of edges) {
        const isEdgeElement = el.id.includes('L_' + edge[0] + '_' + edge[1] + '_');
        if (isEdgeElement)
            return edge;
    }
    return [];
}

export function getNodeId(el: Element) {
    return el.id.replace(/^.*flowchart-/, '').replace(/-\d+$/, '');
}

// The id of a drawn subgraph box is "diagram-<number>-<subgraph id>".
export function getSubgraphId(el: Element) {
    return el.id.replace(/^diagram-\d+-/, '');
}



export function reportEditorValidationError(error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    renderErrorMessageWithLineLinks(errorBox, message);
    renderErrorMessageWithLineLinks(errorLog, message + '\n');
    errorLog.classList.add('open');
    errorLog.scrollTop = errorLog.scrollHeight;
}

// Mermaid writes a class border as an important inline style, which the selected and level border rules cannot beat.
export function removeImportantFromInlineStrokes() {
    for (const shape of diagramBox.querySelectorAll<SVGElement>('g.node rect, g.node path, g.node polygon, g.cluster > rect')) {
        for (const property of ['stroke', 'stroke-width'])
            shape.style.setProperty(property, shape.style.getPropertyValue(property));
    }
}

function clearEditorSelectionClasses() {
    for (const el of diagramBox.querySelectorAll('.editor-selected'))
        el.classList.remove('editor-selected');
    for (const el of diagramBox.querySelectorAll('.editor-preview'))
        el.classList.remove('editor-preview');
}

function renderMultiSelectBadge() {
    const state = getState();
    multiSelectBadge.hidden = state.multiSelectedNodeIds.length < 2;
    multiSelectBadge.textContent = `selected: ${state.multiSelectedNodeIds.length} nodes`;
}

function renderSelectedNodes() {
    const state = getState();
    const selectedIds = state.selectedEditorNodeId ? [state.selectedEditorNodeId] : state.multiSelectedNodeIds;
    for (const selectedId of selectedIds) {
        const el = diagramBox.querySelector('[id*="flowchart-' + selectedId + '-"]');
        if (el)
            el.classList.add('editor-selected');
    }
}

function renderSelectedSubgraph() {
    const state = getState();
    if (state.selectedSubgraphId) {
        const el = diagramBox.querySelector(`g.cluster[id$="-${state.selectedSubgraphId}"]`);
        if (el)
            el.classList.add('editor-selected');
    }
}

function renderPendingRemovalPreview() {
    const state = getState();
    if (state.pendingRemoval) {
        const target = state.pendingRemoval.choices[state.pendingRemoval.index];
        const el = diagramBox.querySelector('[id*="flowchart-' + target + '-"]');
        if (el)
            el.classList.add('editor-preview');
    }
}

export function renderEditorSelection() {
    clearEditorSelectionClasses();
    renderMultiSelectBadge();
    renderSelectedNodes();
    renderSelectedSubgraph();
    renderPendingRemovalPreview();
}

