// declare const mermaid: any; declare const mermaid: import('mermaid').Mermaid;
import type { Mermaid } from 'mermaid';
// import { codeBox, darkModeToggle, decisionCounter, diagramBox, errorBox, errorLog, functionsOnlyToggle, getMermaidOptions, outputBox } from '../../app/dom.ts';
// import { codeBox, darkModeToggle, decisionCounter, diagramBox, errorBox, errorLog, outputBox } from '../../app/dom.ts';
// import { codeBox, decisionCounter, diagramBox, errorBox, errorLog, outputBox } from '../../app/dom.ts';
import { codeBox, decisionCounter, diagramBox, errorBox, errorLog, openFileMessage, outputBox } from '../../app/dom.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { updateDecisionCounter } from '../../actions/navigation/decision-nav.ts';
import { clearInvalidPhonePreview } from '../../actions/navigation/phone-path-selection.ts';
import { parseEdges } from '../../model/diagram-source.ts';
import { filterToFunctions } from '../../model/function-routing.ts';
import { moveClassLinesToEnd } from '../../model/class-lines.ts';
import { getSliceIds } from '../../model/graph-slice.ts';
import { phonePath, state } from '../../app/state.ts';
import { applyNodeTypeColors } from './node-type-colors.ts';
import { applyNoteDots } from './note-dots.ts';
// import { renderEditorSelection } from '../../actions/edit/editor-actions.ts';
import { renderEditorSelection } from './render-helpers.ts';
import { applyPathHighlight, reportEditorValidationError } from './render-helpers.ts';
import { removeImportantFromInlineStrokes } from './render-helpers.ts';
// import { /* baseScale, */ viewBoxOf } from './zoom.ts';
import { getViewBoxSize } from '../../model/svg-view-box.ts';
import { renderPhone } from '../phone/phone-html.ts';
import { updateNodeInspectorPosition } from '../inspector/node-inspector-focus.ts';
import { renderSourceLines } from '../editor-drawer/source-lines.ts';
// import { buildSourceWithCodeTags } from '../../model/label-code.ts';
import { buildSourceWithCodeTags, buildSourceWithSpareSemicolons } from '../../model/label-code.ts';
// import { buildSourceWithSizeWrappers } from '../../model/node-size.ts';
import { buildSourceWithSizeWrappers } from '../../model/node-size.ts';
import { getMermaidOptions, isDarkTheme } from './mermaid-options.ts';
import { getOutputPointerHeld, setOutputPointerHoldUntilPointerIsUp } from './output-pointer-hold.ts';
import { clearStalePhonePath, findBottomQuestionId } from './phone-path-bottom-question.ts';
import { buildSourceWithLevelBadges } from '../../model/node-level.ts';
import { applyNodeLevelMarks } from './node-level-marks.ts';
// import { buildSourceWithoutClassLevelColors } from '../../model/class-source.ts';
import { buildSourceWithoutClassLevelKeys } from '../../model/class-def-styles.ts';
import { updateOffscreenArrowHeads } from './offscreen-arrow-heads.ts';
import { renderMinimap } from './minimap.ts';
import { buildMainViewSource } from '../../actions/navigation/filtered-route-view-source.ts';
import { splitEditorMetadata } from '../../model/editor-metadata.ts';

interface DiagramDraw {
    graph: ReturnType<typeof getEditorGraph>;
    phoneEdges: ReturnType<typeof parseEdges>;
    mainSource: string;
    sourceKey: string;
    isKeptDrawing: boolean;
    renderId: number;
    viewport: { left: number; top: number };
}

// What the diagram on screen is drawn from, and its SVG text.
class RenderedDiagramMemory {
    private static instance: RenderedDiagramMemory | null = null;
    public drawnKey = '';
    public drawnSvg = '';
    public isStarted = false;

    private constructor() {}

    public static getInstance(): RenderedDiagramMemory {
        if (RenderedDiagramMemory.instance === null) {
            RenderedDiagramMemory.instance = new RenderedDiagramMemory();
        }
        return RenderedDiagramMemory.instance;
    }
}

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

function updatePhoneStateAndGetEdges(graph: ReturnType<typeof getEditorGraph>) {
    clearInvalidPhonePreview(graph);
    updateDecisionCounter(graph);
    const edges = parseEdges(codeBox.value);
    clearStalePhonePath(phonePath, edges);
    return edges;
}

function updateBottomQuestion(graph: ReturnType<typeof getEditorGraph>, edges: ReturnType<typeof parseEdges>) {
    // state.currentBottomQ is kept for the main-view decision-focus and preview (decision-nav.ts, editor-events.ts).
    // const ids = edges.length > 0 ? sliceIds(edges) : [];
    const ids = edges.length > 0 ? getSliceIds(edges, state, phonePath) : [];
    state.currentBottomQ = findBottomQuestionId(graph, edges, ids, state.phoneFocusNodeId);
}

function buildMainSource(viewSource: string) {
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithCodeTags(moveClassLinesToEnd(state.functionsOnly ? filterToFunctions(codeBox.value) : codeBox.value)));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithCodeTags(moveClassLinesToEnd(buildMainViewSource(graph))));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource)));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource))));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(buildSourceWithoutClassLevelColors(viewSource)))));
    // The keys come out after the badges: the badges read the levels toggle of each class.
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithoutClassLevelKeys(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource)))));
    const mainSource = buildSourceWithSpareSemicolons(buildSourceWithSizeWrappers(buildSourceWithoutClassLevelKeys(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource))))));
    return mainSource;
}

function computeSourceKey(mainSource: string) {
    // The view lines at the end of the text change on each click.  The marks read keys that are not in mainSource.
    return JSON.stringify([isDarkTheme(), splitEditorMetadata(codeBox.value).source, splitEditorMetadata(mainSource).source]);
}

function createDiagramDraw(): DiagramDraw {
    const graph = getEditorGraph();
    const edges = updatePhoneStateAndGetEdges(graph);
    // A view sets the phone path here, so this runs before sliceIds reads it.
    const viewSource = buildMainViewSource(graph);
    updateBottomQuestion(graph, edges);
    const mainSource = buildMainSource(viewSource);
    const phoneEdges = state.functionsOnly ? parseEdges(filterToFunctions(codeBox.value)) : edges;
    const viewport = { left: outputBox.scrollLeft, top: outputBox.scrollTop };
    const sourceKey = computeSourceKey(mainSource);
    const isKeptDrawing = sourceKey === RenderedDiagramMemory.getInstance().drawnKey;
    // A kept drawing takes a render id too, so that an older draw that is not done is dropped.
    const renderId = state.renderId++;
    return { graph, phoneEdges, mainSource, sourceKey, isKeptDrawing, renderId, viewport };
}

function updateDiagramScale(graph: ReturnType<typeof getEditorGraph>) {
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
    // Set the scale before the DOM write: awaiting after innerHTML flashes unsized, overlapping nodes.  A diagram with nodes but no edges still needs the scale and the pixel size.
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
