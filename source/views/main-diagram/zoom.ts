// declare const mermaid: any;
// declare const mermaid: import('mermaid').Mermaid;
// import { diagramBox, outputBox, phoneDiagramBox, zoomInBtn, zoomLevel, zoomOutBtn, zoomResetBtn } from '../../app/dom.ts';
import { diagramBox, outputBox } from '../../app/dom.ts';
// import type { Edge } from '../../app/dom.ts';
// import { MAX_MAIN_ZOOM, MIN_MAIN_ZOOM, /* PHONE_INNER, */ phonePath, state } from '../../app/state.ts';
import { state } from '../../app/state.ts';
// import { sliceIds } from '../../model/graph-slice.ts';
// import { chunkSource } from '../../model/diagram-source.ts';
import { updateOffscreenArrowHeads } from './offscreen-arrow-heads.ts';
import { updateMinimapView } from './minimap.ts';
import { updateZoomControls } from '../header-bar/zoom-controls.ts';
import { selectEditorNode } from '../../actions/edit/editor-actions.ts';
import type { EditorGraph, EditorMetadata, EditorNode } from '../../model/editor-types.ts';

// export async function baseScale(edges: Edge[]) {
//   const saved = phonePath.splice(0);
//   const ids = sliceIds(edges);
//   const source = chunkSource(new Set(ids), [], edges);
//   phonePath.push(...saved);
//   const { svg } = await mermaid.render('diagram-scale-' + (state.renderId++), source);
//   const box = viewBoxOf(svg);
//   // return Math.min(PHONE_INNER.width / box.width, PHONE_INNER.height / box.height);
//   const screenWidth = phoneDiagramBox.clientWidth;
//   const screenHeight = phoneDiagramBox.clientHeight;
//   return Math.min(screenWidth / box.width, screenHeight / box.height);
// }

export function moveNodeToViewportCenter(container: HTMLElement, diagram: Element, id: string) {
    const node = diagram.querySelector('[id*="flowchart-' + id + '-"]');
    if (!node)
        return;
    const containerRect = container.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    container.scrollLeft += nodeRect.left + nodeRect.width / 2 - containerRect.left - container.clientWidth / 2;
    container.scrollTop += nodeRect.top + nodeRect.height / 2 - containerRect.top - container.clientHeight / 2;
}

export function applyMainZoom(preserveViewportCenter = true) {
    updateZoomControls();
    // zoomLevel.textContent = `${state.mainZoomPercent}%`;
    // zoomInBtn.disabled = state.mainZoomPercent >= MAX_MAIN_ZOOM;
    // zoomOutBtn.disabled = state.mainZoomPercent <= MIN_MAIN_ZOOM;
    // zoomResetBtn.disabled = state.mainZoomPercent === 100;
    const svg = diagramBox.querySelector('svg') as SVGSVGElement | null;
    const scale = state.diagramScale;
    const hasSvg = svg !== null;
    const hasScale = scale !== null;
    if (!hasSvg)
        return;
    if (!hasScale)
        return;
    applySvgZoomKeepingCenter(svg, scale, preserveViewportCenter);
    updateOffscreenArrowHeads();
    updateMinimapView();
}

function applySvgZoomKeepingCenter(svg: SVGSVGElement, scale: number, preserveViewportCenter: boolean) {
    const oldSize = readSvgSize(svg);
    const center = measureViewportCenter(svg);
    const newSize = setSvgSizeFromZoom(svg, scale);
    if (preserveViewportCenter)
        moveScrollToKeepViewportCenter(center, oldSize, newSize);
}

interface SvgSize {
    width: number;
    height: number;
}

interface ViewportCenter {
    centerX: number;
    centerY: number;
    svgOffsetX: number;
}

function readSvgSize(svg: SVGSVGElement): SvgSize {
    const width = Number.parseFloat(svg.style.width);
    const height = Number.parseFloat(svg.style.height);
    return { width, height };
}

function measureViewportCenter(svg: SVGSVGElement): ViewportCenter {
    const centerX = outputBox.scrollLeft + outputBox.clientWidth / 2;
    const svgOffsetX = outputBox.scrollLeft + svg.getBoundingClientRect().left - outputBox.getBoundingClientRect().left;
    const centerY = outputBox.scrollTop + outputBox.clientHeight / 2;
    return { centerX, centerY, svgOffsetX };
}

function setSvgSizeFromZoom(svg: SVGSVGElement, scale: number): SvgSize {
    const zoom = state.mainZoomPercent / 100;
    const width = svg.viewBox.baseVal.width * scale * zoom;
    const height = svg.viewBox.baseVal.height * scale * zoom;
    svg.style.width = width + 'px';
    svg.style.height = height + 'px';
    return { width, height };
}

function moveScrollToKeepViewportCenter(center: ViewportCenter, oldSize: SvgSize, newSize: SvgSize) {
    const hadWidth = oldSize.width > 0;
    const hadHeight = oldSize.height > 0;
    if (hadWidth) {
        if (hadHeight) {
            // outputBox.scrollLeft = centerX * newWidth / oldWidth - outputBox.clientWidth / 2;
            outputBox.scrollLeft = center.svgOffsetX + (center.centerX - center.svgOffsetX) * newSize.width / oldSize.width - outputBox.clientWidth / 2;
            outputBox.scrollTop = center.centerY * newSize.height / oldSize.height - outputBox.clientHeight / 2;
        }
    }
}

function isBlockReachedByEdge(graph: EditorGraph, id: string): boolean {
    for (const edge of graph.edges) {
        const pointsAtBlock = edge.to === id;
        if (pointsAtBlock)
            return true;
    }
    return false;
}

function findFirstStartBlockId(graph: EditorGraph): string | undefined {
    for (const id of graph.nodes.keys()) {
        const isReached = isBlockReachedByEdge(graph, id);
        if (!isReached)
            return id;
    }
    return undefined;
}

function moveToFirstStartBlock(graph: EditorGraph): boolean {
    const firstStartBlockId = findFirstStartBlockId(graph);
    if (!firstStartBlockId)
        return false;
    selectEditorNode(firstStartBlockId);
    moveNodeToViewportCenter(outputBox, diagramBox, firstStartBlockId);
    return true;
}

function applySavedScroll(metadata: EditorMetadata | null): boolean {
    const savedLeft = metadata?.outputScrollLeft;
    const savedTop = metadata?.outputScrollTop;
    const hasSavedLeft = typeof savedLeft === 'number';
    const hasSavedTop = typeof savedTop === 'number';
    if (hasSavedLeft)
        outputBox.scrollLeft = savedLeft;
    if (hasSavedTop)
        outputBox.scrollTop = savedTop;
    return hasSavedLeft && hasSavedTop;
}

export function applyMainViewport(metadata: EditorMetadata | null, graph: EditorGraph) {
    // With no valid saved selected block, the load selects and shows the first starting block of the file.
    const hasSavedSelectedNode = graph.nodes.has(metadata?.lastSelectedNodeId ?? '');
    if (!hasSavedSelectedNode) {
        const didMoveToStartBlock = moveToFirstStartBlock(graph);
        if (didMoveToStartBlock)
            return;
    }
    // // With no saved selected block and no saved scroll except 0,0, the view shows the first starting block of the file.
    // const hasScrolledAway = !!metadata?.outputScrollLeft || !!metadata?.outputScrollTop;
    // if (!metadata?.lastSelectedNodeId) {
    //   if (!hasScrolledAway) {
    //     const firstStartId = [...graph.nodes.keys()].find((id) => !graph.edges.some((edge) => edge.to === id));
    //     if (firstStartId) {
    //       moveNodeToViewportCenter(outputBox, diagramBox, firstStartId);
    //       return;
    //     }
    //   }
    // }
    const hasBothSavedScrolls = applySavedScroll(metadata);
    if (hasBothSavedScrolls)
        return;
    moveToFirstNode(graph, metadata);
}

function findFirstNodeElement(graph: EditorGraph): Element | null {
    const firstNode = graph.nodes.values().next().value as EditorNode | undefined;
    if (!firstNode)
        return null;
    return diagramBox.querySelector('[id*="flowchart-' + firstNode.id + '-"]');
}

function moveToFirstNode(graph: EditorGraph, metadata: EditorMetadata | null) {
    const node = findFirstNodeElement(graph);
    if (!node)
        return;
    const hasSavedLeft = typeof metadata?.outputScrollLeft === 'number';
    const hasSavedTop = typeof metadata?.outputScrollTop === 'number';
    const outputRect = outputBox.getBoundingClientRect();
    const nodeRect = node.getBoundingClientRect();
    // const nodeLeft = outputBox.scrollLeft + nodeRect.left - outputRect.left;
    const nodeCenterX = outputBox.scrollLeft + nodeRect.left + nodeRect.width / 2 - outputRect.left;
    const nodeTop = outputBox.scrollTop + nodeRect.top - outputRect.top;
    if (!hasSavedLeft)
    // outputBox.scrollLeft = Math.max(0, nodeLeft - 12);
        outputBox.scrollLeft = Math.max(0, nodeCenterX - outputBox.clientWidth / 2);
    if (!hasSavedTop)
        outputBox.scrollTop = Math.max(0, nodeTop - 12);
}
