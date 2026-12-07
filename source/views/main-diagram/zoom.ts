// declare const mermaid: any;
// declare const mermaid: import('mermaid').Mermaid;
import { diagramBox, outputBox } from '../../app/dom.ts';
import { getState } from '../../app/state.ts';
import { updateOffscreenArrowHeads } from './offscreenArrowHeads.ts';
import { updateMinimapView } from './minimap.ts';
import { applySvgZoomKeepingCenter } from './zoomSvgSize.ts';
import { updateZoomControls } from '../header-bar/zoomControls.ts';
import { selectEditorNode } from '../../actions/edit/editorActions.ts';
import type { EditorGraph, EditorMetadata, EditorNode } from '../../model/editorTypes.ts';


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
    const svg = diagramBox.querySelector('svg') as SVGSVGElement | null;
    const state = getState();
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
    const nodeCenterX = outputBox.scrollLeft + nodeRect.left + nodeRect.width / 2 - outputRect.left;
    const nodeTop = outputBox.scrollTop + nodeRect.top - outputRect.top;
    if (!hasSavedLeft)
        outputBox.scrollLeft = Math.max(0, nodeCenterX - outputBox.clientWidth / 2);
    if (!hasSavedTop)
        outputBox.scrollTop = Math.max(0, nodeTop - 12);
}
