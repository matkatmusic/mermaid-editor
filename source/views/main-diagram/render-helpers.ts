// import { codeBox, diagramBox, errorBox, errorLog, multiSelectBadge } from '../../app/dom.ts';
// import { codeBox, diagramBox, errorBox, errorLog, linkNodesHint, multiSelectBadge } from '../../app/dom.ts';
import { codeBox, diagramBox, errorBox, errorLog, multiSelectBadge } from '../../app/dom.ts';
import { renderErrorMessageWithLineLinks } from '../editor-drawer/error-line-links.ts';
// import type { Edge } from '../../app/dom.ts';
import type { Edge } from '../../model/editor-types.ts';
import { chosenAnswers, state } from '../../app/state.ts';
import { parseEdges } from '../../model/diagram-source.ts';
import { findTrail } from '../../model/decision-search.ts';

export function applyPathHighlight() {
    const svgNodes = diagramBox.querySelectorAll('g.node');
    const svgEdges = diagramBox.querySelectorAll('path.flowchart-link');
    const edges = parseEdges(codeBox.value);
    // const bright = chosenAnswers.size ? findTrail(edges) : null;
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

// export function isAnswerId(id: string, edges: Edge[]) {
//   let matched = false;
//   for (const [from, to] of edges) {
//     const targetsId = to === id;
//     const fromIsQuestion = from.startsWith('Q_');
//     const fromIsDecision = fromIsQuestion && !from.startsWith('Q_CHOICE');
//     const idIsQuestion = id.startsWith('Q_') && !id.startsWith('Q_CHOICE');
//     const idIsAnswerOfFrom = id.startsWith('Q_CHOICE_' + from.replace(/^Q_/, '') + '_') || (fromIsDecision && idIsQuestion);
//     const isMatch = targetsId && fromIsQuestion && idIsAnswerOfFrom;
//     if (isMatch) {
//       matched = true;
//       break;
//     }
//   }
//   return matched;
// }

// export function moveToNextQuestion(edges: Edge[]) {
//   const bright = [...findTrail(edges)];
//   bright.reverse();
//   let nextQuestion;
//   for (const id of bright) {
//     const isQuestion = id.startsWith('Q_');
//     const isAnswer = isAnswerId(id, edges);
//     const isUnansweredQuestion = isQuestion && !isAnswer;
//     if (isUnansweredQuestion) {
//       nextQuestion = id;
//       break;
//     }
//   }
//   if (!nextQuestion)
//     return;
//   const el = diagramBox.querySelector('[id*="flowchart-' + nextQuestion + '-"]');
//   if (el)
//     el.scrollIntoView({ behavior: 'smooth', block: 'center' });
// }

interface TextBounds { left: number; right: number; top: number; bottom: number }

function updateBoundsWithTextNode(bounds: TextBounds, textNode: Node) {
    const range = document.createRange();
    range.selectNodeContents(textNode);
    for (const rect of range.getClientRects()) {
        if (rect.width === 0)
            continue;
        bounds.left = Math.min(bounds.left, rect.left);
        bounds.right = Math.max(bounds.right, rect.right);
        bounds.top = Math.min(bounds.top, rect.top);
        bounds.bottom = Math.max(bounds.bottom, rect.bottom);
    }
}

function computeLabelTextBounds(nodeEl: Element) {
    const bounds: TextBounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    const walker = document.createTreeWalker(nodeEl.querySelector('.nodeLabel')!, NodeFilter.SHOW_TEXT);
    for (let current = walker.nextNode(); current; current = walker.nextNode())
        updateBoundsWithTextNode(bounds, current);
    return bounds;
}

// The size wrapper that fills a sized block is not text, so only text lines count.
export function isPointInsideLabelText(nodeEl: Element, x: number, y: number) {
    const bounds = computeLabelTextBounds(nodeEl);
    return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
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
    multiSelectBadge.hidden = state.multiSelectedNodeIds.length < 2;
    multiSelectBadge.textContent = `selected: ${state.multiSelectedNodeIds.length} nodes`;
    // linkNodesHint.hidden = state.multiSelectedNodeIds.length !== 2;
}

function renderSelectedNodes() {
    const selectedIds = state.selectedEditorNodeId ? [state.selectedEditorNodeId] : state.multiSelectedNodeIds;
    for (const selectedId of selectedIds) {
        const el = diagramBox.querySelector('[id*="flowchart-' + selectedId + '-"]');
        if (el)
            el.classList.add('editor-selected');
    }
}

function renderSelectedSubgraph() {
    if (state.selectedSubgraphId) {
        const el = diagramBox.querySelector(`g.cluster[id$="-${state.selectedSubgraphId}"]`);
        if (el)
            el.classList.add('editor-selected');
    }
}

function renderPendingRemovalPreview() {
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

