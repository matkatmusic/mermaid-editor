import { diagramBox, outputBox } from '../../app/dom.ts';

function getMinimapSettings() {
    return {
        gapRightPx: 16,
        gapBottomPx: 12,
        maxMapWidthPx: 320,
        maxMapHeightPx: 224,
        svgNamespace: 'http://www.w3.org/2000/svg' as const,
    };
}

function getMinimapElements() {
    return {
        minimap: document.getElementById('minimap')!,
        drawing: document.getElementById('minimapDrawing') as unknown as SVGSVGElement,
        shapes: document.getElementById('minimapShapes')!,
        view: document.getElementById('minimapView')!,
        button: document.getElementById('minimapBtn')!,
    };
}

function getDiagramSvg() {
    return diagramBox.querySelector('svg') as SVGSVGElement | null;
}

function moveMinimapToCorner(minimap: HTMLElement) {
    const settings = getMinimapSettings();
    minimap.style.right = settings.gapRightPx + 'px';
    minimap.style.top = outputBox.offsetTop + outputBox.offsetHeight - minimap.offsetHeight - settings.gapBottomPx + 'px';
}

// Every number is in the coordinates of the diagram's viewBox, so zoom changes only the view rectangle.
function updateMinimapViewRectangle(svg: SVGSVGElement) {
    const { view } = getMinimapElements();
    const toDiagram = svg.getScreenCTM()!.inverse();
    const paneRect = outputBox.getBoundingClientRect();
    const corner = new DOMPoint(paneRect.left + outputBox.clientLeft, paneRect.top + outputBox.clientTop).matrixTransform(toDiagram);
    view.setAttribute('x', String(corner.x));
    view.setAttribute('y', String(corner.y));
    view.setAttribute('width', String(outputBox.clientWidth * toDiagram.a));
    view.setAttribute('height', String(outputBox.clientHeight * toDiagram.d));
}

export function updateMinimapView() {
    installMinimapListeners();
    const { minimap } = getMinimapElements();
    if (minimap.hidden)
        return;
    const svg = getDiagramSvg();
    if (!svg)
        return;
    moveMinimapToCorner(minimap);
    updateMinimapViewRectangle(svg);
}

function setMinimapDrawingSize(drawing: SVGSVGElement, viewBox: SVGRect) {
    const settings = getMinimapSettings();
    drawing.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`);
    const mapScale = Math.min(1, settings.maxMapWidthPx / viewBox.width, settings.maxMapHeightPx / viewBox.height);
    drawing.style.width = viewBox.width * mapScale + 'px';
    drawing.style.height = viewBox.height * mapScale + 'px';
}

function buildMinimapLinkLines(svg: SVGSVGElement, toDiagram: DOMMatrix) {
    const settings = getMinimapSettings();
    const lines: SVGElement[] = [];
    for (const path of svg.querySelectorAll<SVGPathElement>('path.flowchart-link')) {
        const line = document.createElementNS(settings.svgNamespace, 'path');
        const matrix = toDiagram.multiply(path.getScreenCTM()!);
        line.setAttribute('d', path.getAttribute('d')!);
        line.setAttribute('transform', `matrix(${matrix.a} ${matrix.b} ${matrix.c} ${matrix.d} ${matrix.e} ${matrix.f})`);
        lines.push(line);
    }
    return lines;
}

function buildMinimapNodeBoxes(svg: SVGSVGElement, toDiagram: DOMMatrix) {
    const settings = getMinimapSettings();
    const boxes: SVGElement[] = [];
    for (const node of svg.querySelectorAll('g.node')) {
        const nodeRect = node.getBoundingClientRect();
        const corner = new DOMPoint(nodeRect.left, nodeRect.top).matrixTransform(toDiagram);
        const box = document.createElementNS(settings.svgNamespace, 'rect');
        box.setAttribute('x', String(corner.x));
        box.setAttribute('y', String(corner.y));
        box.setAttribute('width', String(nodeRect.width * toDiagram.a));
        box.setAttribute('height', String(nodeRect.height * toDiagram.d));
        boxes.push(box);
    }
    return boxes;
}

export function renderMinimap() {
    const { minimap, drawing, shapes } = getMinimapElements();
    installMinimapListeners();
    if (minimap.hidden)
        return;
    const svg = getDiagramSvg();
    if (!svg)
        return;
    setMinimapDrawingSize(drawing, svg.viewBox.baseVal);
    const toDiagram = svg.getScreenCTM()!.inverse();
    const linkLines = buildMinimapLinkLines(svg, toDiagram);
    const nodeBoxes = buildMinimapNodeBoxes(svg, toDiagram);
    shapes.replaceChildren(...linkLines, ...nodeBoxes);
    updateMinimapView();
}

function moveMainViewToMinimapPoint(event: PointerEvent) {
    const { drawing } = getMinimapElements();
    const svg = getDiagramSvg()!;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(drawing.getScreenCTM()!.inverse());
    const target = point.matrixTransform(svg.getScreenCTM()!);
    const paneRect = outputBox.getBoundingClientRect();
    outputBox.scrollLeft += target.x - (paneRect.left + outputBox.clientLeft + outputBox.clientWidth / 2);
    outputBox.scrollTop += target.y - (paneRect.top + outputBox.clientTop + outputBox.clientHeight / 2);
}

function setMinimapPointerCapture(event: PointerEvent) {
    const { drawing } = getMinimapElements();
    drawing.setPointerCapture(event.pointerId);
    moveMainViewToMinimapPoint(event);
}

function moveMainViewWithMinimapDrag(event: PointerEvent) {
    const { drawing } = getMinimapElements();
    const pointerIsCaptured = drawing.hasPointerCapture(event.pointerId);
    if (!pointerIsCaptured)
        return;
    moveMainViewToMinimapPoint(event);
}

function toggleMinimap() {
    const { minimap, shapes, button } = getMinimapElements();
    minimap.hidden = !minimap.hidden;
    button.setAttribute('aria-pressed', String(!minimap.hidden));
    // A closed map keeps no shapes: it is drawn again from the diagram when it opens.
    if (minimap.hidden)
        shapes.replaceChildren();
    renderMinimap();
}

// The module has no top-level code, so the first draw or update installs the listeners once.
function installMinimapListeners() {
    const { drawing, button } = getMinimapElements();
    const listenersAreInstalled = button.dataset.minimapListeners === 'installed';
    if (listenersAreInstalled)
        return;
    button.dataset.minimapListeners = 'installed';
    drawing.addEventListener('pointerdown', setMinimapPointerCapture);
    drawing.addEventListener('pointermove', moveMainViewWithMinimapDrag);
    button.addEventListener('click', toggleMinimap);
    outputBox.addEventListener('scroll', updateMinimapView);
    new ResizeObserver(updateMinimapView).observe(outputBox);
}
