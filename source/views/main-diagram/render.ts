// declare const mermaid: any;
declare const mermaid: import('mermaid').Mermaid;
// import { codeBox, darkModeToggle, decisionCounter, diagramBox, errorBox, errorLog, functionsOnlyToggle, getMermaidOptions, outputBox } from '../../app/dom.ts';
// import { codeBox, darkModeToggle, decisionCounter, diagramBox, errorBox, errorLog, outputBox } from '../../app/dom.ts';
// import { codeBox, decisionCounter, diagramBox, errorBox, errorLog, outputBox } from '../../app/dom.ts';
import { codeBox, decisionCounter, diagramBox, errorBox, errorLog, openFileMessage, outputBox } from '../../app/dom.ts';
import { getEditorGraph } from '../../model/editor-graph.ts';
import { clearInvalidPhonePreview, updateDecisionCounter } from '../../actions/navigation/decision-nav.ts';
import { parseEdges } from '../../model/diagram-source.ts';
import { filterToFunctions } from '../../model/function-routing.ts';
import { moveClassLinesToEnd } from '../../model/class-lines.ts';
import { sliceIds } from '../../model/graph-slice.ts';
import { phonePath, state } from '../../app/state.ts';
import { applyNodeTypeColors, applyNoteDots } from './node-type-colors.ts';
// import { renderEditorSelection } from '../../actions/edit/editor-actions.ts';
import { renderEditorSelection } from './render-helpers.ts';
import { applyPathHighlight, reportEditorValidationError } from './render-helpers.ts';
import { removeImportantFromInlineStrokes } from './render-helpers.ts';
// import { /* baseScale, */ viewBoxOf } from './zoom.ts';
import { viewBoxOf } from '../../model/svg-view-box.ts';
import { renderPhone } from '../phone/phone-html.ts';
import { updateNodeInspectorPosition } from '../inspector/node-inspector-focus.ts';
import { renderSourceLines } from '../editor-drawer/source-lines.ts';
// import { buildSourceWithCodeTags } from '../../model/label-code.ts';
import { buildSourceWithCodeTags, buildSourceWithSpareSemicolons } from '../../model/label-code.ts';
// import { buildSourceWithSizeWrappers } from '../../model/node-size.ts';
import { buildSourceWithSizeWrappers, LABEL_MARGIN_X } from '../../model/node-size.ts';
import { buildSourceWithLevelBadges } from '../../model/node-level.ts';
import { applyNodeLevelMarks } from './node-level-marks.ts';
// import { buildSourceWithoutClassLevelColors } from '../../model/class-source.ts';
import { buildSourceWithoutClassLevelKeys } from '../../model/class-source.ts';
import { updateOffscreenArrowHeads } from './offscreen-arrow-heads.ts';
import { drawMinimap } from './minimap.ts';
import { buildMainViewSource } from '../../actions/navigation/filtered-route-view.ts';
import { splitEditorMetadata } from '../../model/editor-metadata.ts';

// A label wraps at 80 "0" characters of the Mermaid label font, as an IDE wraps its lines.
const getLabelWrapWidthInPixels = () => {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;font:16px "trebuchet ms", verdana, arial, sans-serif;width:80ch';
    document.body.appendChild(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    // Mermaid measures a label without its negative side margins, so the wrap width is 80 characters minus both margins.
    return width - 2 * LABEL_MARGIN_X;
};
// export const getMermaidOptions = () => ({ startOnLoad: false, suppressErrorRendering: true, maxTextSize: 1000000, flowchart: { wrappingWidth: getLabelWrapWidthInPixels(), minNodeWidth: 0 }, theme: darkModeToggle.checked ? 'dark' : 'default', themeVariables: darkModeToggle.checked ? { primaryColor: '#ececff', nodeBkg: '#ececff', mainBkg: '#ececff', primaryTextColor: '#000', nodeTextColor: '#000', primaryBorderColor: '#9370db', nodeBorder: '#9370db' } : {} });
// export const getMermaidOptions = () => ({ startOnLoad: false, suppressErrorRendering: true, maxTextSize: 1000000, flowchart: { wrappingWidth: getLabelWrapWidthInPixels(), minNodeWidth: 0 }, theme: darkModeToggle.checked ? 'dark' as const : 'default' as const, themeVariables: darkModeToggle.checked ? { primaryColor: '#ececff', nodeBkg: '#ececff', mainBkg: '#ececff', primaryTextColor: '#000', nodeTextColor: '#000', primaryBorderColor: '#9370db', nodeBorder: '#9370db' } : {} });
const isDarkTheme = () => document.body.classList.contains('dark');
// export const getMermaidOptions = () => ({ startOnLoad: false, suppressErrorRendering: true, maxTextSize: 1000000, flowchart: { wrappingWidth: getLabelWrapWidthInPixels(), minNodeWidth: 0 }, theme: isDarkTheme() ? 'dark' as const : 'default' as const, themeVariables: isDarkTheme() ? { primaryColor: '#ececff', nodeBkg: '#ececff', mainBkg: '#ececff', primaryTextColor: '#000', nodeTextColor: '#000', primaryBorderColor: '#9370db', nodeBorder: '#9370db' } : {} });
export const getMermaidOptions = () => ({ startOnLoad: false, suppressErrorRendering: true, maxTextSize: 1000000, maxEdges: 1500, flowchart: { wrappingWidth: getLabelWrapWidthInPixels(), minNodeWidth: 0 }, theme: isDarkTheme() ? 'dark' as const : 'default' as const, themeVariables: isDarkTheme() ? { primaryColor: '#ececff', nodeBkg: '#ececff', mainBkg: '#ececff', primaryTextColor: '#000', nodeTextColor: '#000', primaryBorderColor: '#9370db', nodeBorder: '#9370db' } : {} });
// mermaid.initialize({ startOnLoad: false });
// mermaid.initialize({ startOnLoad: false, suppressErrorRendering: true, maxTextSize: 1000000 });
mermaid.initialize(getMermaidOptions());

let outputPointerHeld: Promise<void> | null = null;
function holdNewDrawingUntilPointerIsUp() {
  outputPointerHeld = new Promise<void>((resolve) => {
    function endHold() {
      outputPointerHeld = null;
      resolve();
    }
    // pointerup, mouseup, click and dblclick run in one task; the timeout lets them reach the old nodes first.
    function endHoldAfterClick() {
      setTimeout(endHold, 0);
    }
    document.addEventListener('pointerup', endHoldAfterClick, { once: true, capture: true });
    document.addEventListener('pointercancel', endHoldAfterClick, { once: true, capture: true });
  });
}
outputBox.addEventListener('pointerdown', holdNewDrawingUntilPointerIsUp, true);

// What the diagram on screen is drawn from, and its SVG text.
let drawnKey = '';
let drawnSvg = '';

export async function render() {
  if (codeBox.value !== '')
    openFileMessage.hidden = true;
  renderSourceLines();
  errorBox.textContent = '';
  try {
    // Validate first; invalid diagrams only show their editor error, not editing or rendering.
    const graph = getEditorGraph();
    clearInvalidPhonePreview(graph);
    updateDecisionCounter(graph);
    const edges = parseEdges(codeBox.value);
    // drop a phonePath that no longer matches the diagram, like resetBtn does
    let phonePathIsStale = false;
    for (const id of phonePath) {
      let idIsInDiagram = false;
      for (const [, to] of edges) {
        const isTarget = to === id;
        if (isTarget)
          idIsInDiagram = true;
      }
      if (!idIsInDiagram)
        phonePathIsStale = true;
    }
    if (phonePathIsStale)
      phonePath.length = 0;
    // A view sets the phone path here, so this runs before sliceIds reads it.
    const viewSource = buildMainViewSource(graph);
    // state.currentBottomQ is kept for the main-view decision-focus/preview integration (decision-nav.ts, editor-events.ts); the phone pane itself no longer needs it.
    // const ids = edges.length > 0 ? sliceIds(edges) : [];
    const ids = edges.length > 0 ? sliceIds(edges, state, phonePath) : [];
    const reversedIds = [...ids].reverse();
    let bottomQ = state.phoneFocusNodeId && graph.nodes.get(state.phoneFocusNodeId)?.kind === 'question'
      ? state.phoneFocusNodeId
      : undefined;
    if (!bottomQ) {
      for (const rid of reversedIds) {
        let outgoingCount = 0;
        for (const [from] of edges) {
          if (from === rid)
            outgoingCount++;
        }
        const hasBranch = outgoingCount > 1;
        if (hasBranch) {
          bottomQ = rid;
          break;
        }
      }
    }
    state.currentBottomQ = bottomQ;
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithCodeTags(moveClassLinesToEnd(state.functionsOnly ? filterToFunctions(codeBox.value) : codeBox.value)));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithCodeTags(moveClassLinesToEnd(buildMainViewSource(graph))));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource)));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource))));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(buildSourceWithoutClassLevelColors(viewSource)))));
    // The keys come out after the badges: the badges read the levels toggle of each class.
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithoutClassLevelKeys(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource)))));
    const mainSource = buildSourceWithSpareSemicolons(buildSourceWithSizeWrappers(buildSourceWithoutClassLevelKeys(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource))))));
    const phoneEdges = state.functionsOnly ? parseEdges(filterToFunctions(codeBox.value)) : edges;
    const regularViewport = { left: outputBox.scrollLeft, top: outputBox.scrollTop };
    // const myRenderId = state.renderId;
    // const { svg: regularSvg } = await mermaid.render('diagram-' + (state.renderId++), mainSource);
    // The view lines at the end of the text change on each click. The marks read keys that are not in mainSource.
    const sourceKey = JSON.stringify([isDarkTheme(), splitEditorMetadata(codeBox.value).source, splitEditorMetadata(mainSource).source]);
    const isKeptDrawing = sourceKey === drawnKey;
    // A kept drawing takes a render id too, so that an older draw that is not done is dropped.
    const myRenderId = state.renderId++;
    let regularSvg = drawnSvg;
    if (!isKeptDrawing)
        regularSvg = (await mermaid.render('diagram-' + myRenderId, mainSource)).svg;
    // New nodes under a held mouse button swallow the click and the dblclick.
    await outputPointerHeld;
    // A newer render() started while this one was awaiting Mermaid; drop this stale result.
    if (state.renderId !== myRenderId + 1)
      return;
    // Resolve scale before the DOM write; awaiting after innerHTML flashes one frame of unsized, overlapping nodes.
    // A diagram with nodes but no edges (a new document) still needs the scale and the pixel size below: the svg's own width of 100% is 0 inside the padded #diagram.
    const hasNodes = graph.nodes.size > 0;
    const scaleIsUnset = state.diagramScale === null;
    if (hasNodes) {
      // A fixed scale keeps main-view text the same size; baseScale tied it to the window height at load.
      if (scaleIsUnset)
        state.diagramScale = 1;
      // if (scaleIsUnset)
      //   state.diagramScale = await baseScale(edges);
    }
    // diagramBox.innerHTML = regularSvg;
    if (!isKeptDrawing) {
        drawnKey = '';
        diagramBox.innerHTML = regularSvg;
    }
    // applyCodeSpans(diagramBox);
    renderPhone(phoneEdges, graph);
    // applyNodeTypeColors(graph);
    // applyNodeLevelMarks(graph);
    // applyNoteDots(graph);
    // A kept drawing has these marks: a second level mark reads the color of the first one.
    if (!isKeptDrawing) {
        applyNodeTypeColors(graph);
        applyNodeLevelMarks(graph);
        applyNoteDots(graph);
        removeImportantFromInlineStrokes();
        drawnKey = sourceKey;
        drawnSvg = regularSvg;
    }
    renderEditorSelection();
    applyPathHighlight();
    if (hasNodes) {
      const scale = state.diagramScale!;
      const mainZoom = state.mainZoomPercent / 100;
      const regularSvgEl = diagramBox.querySelector('svg')!;
      const regularBox = viewBoxOf(regularSvg);
      regularSvgEl.style.width = regularBox.width * scale * mainZoom + 'px';
      regularSvgEl.style.height = regularBox.height * scale * mainZoom + 'px';
    }
    outputBox.scrollLeft = regularViewport.left;
    outputBox.scrollTop = regularViewport.top;
    updateNodeInspectorPosition();
    updateOffscreenArrowHeads();
    drawMinimap();
    // A test waits for this value to know that this render() call is done.
    diagramBox.dataset.renderId = String(myRenderId);
    errorLog.textContent = '';
    errorLog.classList.remove('open');
  }
  catch (err) {
    state.currentDecisionId = null;
    decisionCounter.textContent = '0 / 0';
    reportEditorValidationError(err);
  }
}
