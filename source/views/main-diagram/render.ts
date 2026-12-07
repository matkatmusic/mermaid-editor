// declare const mermaid: any; declare const mermaid: import('mermaid').Mermaid;
import type { Mermaid } from 'mermaid';
// import { codeBox, darkModeToggle, decisionCounter, diagramBox, errorBox, errorLog, functionsOnlyToggle, getMermaidOptions, outputBox } from '../../app/dom.ts';
// import { codeBox, darkModeToggle, decisionCounter, diagramBox, errorBox, errorLog, outputBox } from '../../app/dom.ts';
// import { codeBox, decisionCounter, diagramBox, errorBox, errorLog, outputBox } from '../../app/dom.ts';
import { codeBox, decisionCounter, diagramBox, errorBox, errorLog, openFileMessage, outputBox } from '../../app/dom.ts';
import { createDiagramDraw, RenderedDiagramMemory } from './renderDraw.ts';
import type { DiagramDraw } from './renderDraw.ts';
import type { getEditorGraph } from '../../model/editorGraph.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { applyNodeTypeColors } from './nodeTypeColors.ts';
import { applyNoteDots } from './noteDots.ts';
// import { renderEditorSelection } from '../../actions/edit/editor-actions.ts';
import { renderEditorSelection } from './renderHelpers.ts';
import { applyPathHighlight, reportEditorValidationError } from './renderHelpers.ts';
import { removeImportantFromInlineStrokes } from './renderHelpers.ts';
// import { /* baseScale, */ viewBoxOf } from './zoom.ts';
import { getViewBoxSize } from '../../model/svgViewBox.ts';
import { renderPhone } from '../phone/phoneHtml.ts';
import { updateNodeInspectorPosition } from '../inspector/nodeInspectorFocus.ts';
import { renderSourceLines } from '../editor-drawer/sourceLines.ts';
import { getMermaidOptions } from './mermaidOptions.ts';
import { getOutputPointerHeld, setOutputPointerHoldUntilPointerIsUp } from './outputPointerHold.ts';
import { applyNodeLevelMarks } from './nodeLevelMarks.ts';
import { updateOffscreenArrowHeads } from './offscreenArrowHeads.ts';
import { renderMinimap } from './minimap.ts';

function getMermaid(): Mermaid {
    return (globalThis as unknown as { mermaid: Mermaid }).mermaid;
}

function initRenderingOnce() {
    const memory = RenderedDiagramMemory.getInstance();
    if (memory.isStarted)
        return;
    memory.isStarted = true;
    getMermaid().initialize(getMermaidOptions());
    outputBox.addEventListener('pointerdown', setOutputPointerHoldUntilPointerIsUp, true);
}

function updateDiagramScale(graph: ReturnType<typeof getEditorGraph>) {
    const state = getState();
    const hasNodes = graph.nodes.size > 0;
    const scaleIsUnset = state.diagramScale === null;
    if (hasNodes) {
        // A fixed scale keeps main-view text the same size; baseScale tied it to the window height at load.
        if (scaleIsUnset)
            state.diagramScale = 1;
        // if (scaleIsUnset)
        //   state.diagramScale = await baseScale(edges);
    }
}

function applyMarksToNewDrawing(draw: DiagramDraw, regularSvg: string) {
    applyNodeTypeColors(draw.graph);
    applyNodeLevelMarks(draw.graph);
    applyNoteDots(draw.graph);
    removeImportantFromInlineStrokes();
    const memory = RenderedDiagramMemory.getInstance();
    memory.drawnKey = draw.sourceKey;
    memory.drawnSvg = regularSvg;
}

function setDiagramSvgSize(graph: ReturnType<typeof getEditorGraph>, regularSvg: string) {
    const state = getState();
    const hasNodes = graph.nodes.size > 0;
    if (hasNodes) {
        const scale = state.diagramScale!;
        const mainZoom = state.mainZoomPercent / 100;
        const regularSvgEl = diagramBox.querySelector('svg')!;
        const regularBox = getViewBoxSize(regularSvg);
        regularSvgEl.style.width = regularBox.width * scale * mainZoom + 'px';
        regularSvgEl.style.height = regularBox.height * scale * mainZoom + 'px';
    }
}

function updateDiagramOnPage(draw: DiagramDraw, regularSvg: string) {
    // Scale before the DOM write, or unsized nodes flash. A diagram with no edges needs the size too.
    updateDiagramScale(draw.graph);
    if (!draw.isKeptDrawing) {
        RenderedDiagramMemory.getInstance().drawnKey = '';
        diagramBox.innerHTML = regularSvg;
    }
    renderPhone(draw.phoneEdges, draw.graph);
    // A kept drawing has these marks: a second level mark reads the color of the first one.
    if (!draw.isKeptDrawing)
        applyMarksToNewDrawing(draw, regularSvg);
    renderEditorSelection();
    applyPathHighlight();
    setDiagramSvgSize(draw.graph, regularSvg);
}

function updateViewAfterDraw(draw: DiagramDraw) {
    outputBox.scrollLeft = draw.viewport.left;
    outputBox.scrollTop = draw.viewport.top;
    updateNodeInspectorPosition();
    updateOffscreenArrowHeads();
    renderMinimap();
    // A test waits for this value to know that this render() call is done.
    diagramBox.dataset.renderId = String(draw.renderId);
    errorLog.textContent = '';
    errorLog.classList.remove('open');
}

async function renderDiagram() {
    const state = getState();
    const draw = createDiagramDraw();
    let regularSvg = RenderedDiagramMemory.getInstance().drawnSvg;
    if (!draw.isKeptDrawing) {
        const rendered = await getMermaid().render('diagram-' + draw.renderId, draw.mainSource);
        regularSvg = rendered.svg;
    }
    // New nodes under a held mouse button swallow the click and the dblclick.
    await getOutputPointerHeld();
    // A newer render() started while this one was awaiting Mermaid; drop this stale result.
    if (state.renderId !== draw.renderId + 1)
        return;
    updateDiagramOnPage(draw, regularSvg);
    updateViewAfterDraw(draw);
}

export async function render() {
    const state = getState();
    initRenderingOnce();
    if (codeBox.value !== '')
        openFileMessage.hidden = true;
    renderSourceLines();
    errorBox.textContent = '';
    try {
        // Validate first; invalid diagrams only show their editor error, not editing or rendering.
        await renderDiagram();
    }
    catch (err) {
        state.currentDecisionId = null;
        decisionCounter.textContent = '0 / 0';
        reportEditorValidationError(err);
    }
}
