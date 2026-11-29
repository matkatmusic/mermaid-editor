import { diagramBox, outputBox } from '../../app/dom.ts';

const MINIMAP_GAP_RIGHT_PX = 16;
const MINIMAP_GAP_BOTTOM_PX = 12;
const MINIMAP_MAX_MAP_WIDTH_PX = 320;
const MINIMAP_MAX_MAP_HEIGHT_PX = 224;
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

const minimap = document.getElementById('minimap')!;
const minimapDrawing = document.getElementById('minimapDrawing') as unknown as SVGSVGElement;
const minimapShapes = document.getElementById('minimapShapes')!;
const minimapView = document.getElementById('minimapView')!;
const minimapBtn = document.getElementById('minimapBtn')!;

function getDiagramSvg() {
    return diagramBox.querySelector('svg') as SVGSVGElement | null;
}

// Every number is in the coordinates of the diagram's viewBox, so zoom changes only the view rectangle.
export function updateMinimapView() {
    if (minimap.hidden)
        return;
    const svg = getDiagramSvg();
    if (!svg)
        return;
    minimap.style.right = MINIMAP_GAP_RIGHT_PX + 'px';
    minimap.style.top = outputBox.offsetTop + outputBox.offsetHeight - minimap.offsetHeight - MINIMAP_GAP_BOTTOM_PX + 'px';
    const toDiagram = svg.getScreenCTM()!.inverse();
    const paneRect = outputBox.getBoundingClientRect();
    const corner = new DOMPoint(paneRect.left + outputBox.clientLeft, paneRect.top + outputBox.clientTop).matrixTransform(toDiagram);
    minimapView.setAttribute('x', String(corner.x));
    minimapView.setAttribute('y', String(corner.y));
    minimapView.setAttribute('width', String(outputBox.clientWidth * toDiagram.a));
    minimapView.setAttribute('height', String(outputBox.clientHeight * toDiagram.d));
}

export function drawMinimap() {
    if (minimap.hidden)
        return;
    const svg = getDiagramSvg();
    if (!svg)
        return;
    const viewBox = svg.viewBox.baseVal;
    minimapDrawing.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`);
    const mapScale = Math.min(1, MINIMAP_MAX_MAP_WIDTH_PX / viewBox.width, MINIMAP_MAX_MAP_HEIGHT_PX / viewBox.height);
    minimapDrawing.style.width = viewBox.width * mapScale + 'px';
    minimapDrawing.style.height = viewBox.height * mapScale + 'px';
    const toDiagram = svg.getScreenCTM()!.inverse();
    const shapes: SVGElement[] = [];
    for (const path of svg.querySelectorAll<SVGPathElement>('path.flowchart-link')) {
        const line = document.createElementNS(SVG_NAMESPACE, 'path');
        const matrix = toDiagram.multiply(path.getScreenCTM()!);
        line.setAttribute('d', path.getAttribute('d')!);
        line.setAttribute('transform', `matrix(${matrix.a} ${matrix.b} ${matrix.c} ${matrix.d} ${matrix.e} ${matrix.f})`);
        shapes.push(line);
    }
    for (const node of svg.querySelectorAll('g.node')) {
        const nodeRect = node.getBoundingClientRect();
        const corner = new DOMPoint(nodeRect.left, nodeRect.top).matrixTransform(toDiagram);
        const box = document.createElementNS(SVG_NAMESPACE, 'rect');
        box.setAttribute('x', String(corner.x));
        box.setAttribute('y', String(corner.y));
        box.setAttribute('width', String(nodeRect.width * toDiagram.a));
        box.setAttribute('height', String(nodeRect.height * toDiagram.d));
        shapes.push(box);
    }
    minimapShapes.replaceChildren(...shapes);
    updateMinimapView();
}

function centerMainViewOnMinimapPoint(event: PointerEvent) {
    const svg = getDiagramSvg()!;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(minimapDrawing.getScreenCTM()!.inverse());
    const target = point.matrixTransform(svg.getScreenCTM()!);
    const paneRect = outputBox.getBoundingClientRect();
    outputBox.scrollLeft += target.x - (paneRect.left + outputBox.clientLeft + outputBox.clientWidth / 2);
    outputBox.scrollTop += target.y - (paneRect.top + outputBox.clientTop + outputBox.clientHeight / 2);
}

function startMinimapDrag(event: PointerEvent) {
    minimapDrawing.setPointerCapture(event.pointerId);
    centerMainViewOnMinimapPoint(event);
}
minimapDrawing.addEventListener('pointerdown', startMinimapDrag);

function followMinimapDrag(event: PointerEvent) {
    if (!minimapDrawing.hasPointerCapture(event.pointerId))
        return;
    centerMainViewOnMinimapPoint(event);
}
minimapDrawing.addEventListener('pointermove', followMinimapDrag);

function toggleMinimap() {
    minimap.hidden = !minimap.hidden;
    minimapBtn.setAttribute('aria-pressed', String(!minimap.hidden));
    // A closed map keeps no shapes: it is drawn again from the diagram when it opens.
    if (minimap.hidden)
        minimapShapes.replaceChildren();
    drawMinimap();
}
minimapBtn.addEventListener('click', toggleMinimap);

outputBox.addEventListener('scroll', updateMinimapView);
new ResizeObserver(updateMinimapView).observe(outputBox);
