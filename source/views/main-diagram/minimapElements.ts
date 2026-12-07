import { diagramBox } from '../../app/dom.ts';

export function getMinimapSettings() {
    return {
        gapRightPx: 16,
        gapBottomPx: 12,
        maxMapWidthPx: 320,
        maxMapHeightPx: 224,
        svgNamespace: 'http://www.w3.org/2000/svg' as const,
    };
}

export function getMinimapElements() {
    return {
        minimap: document.getElementById('minimap')!,
        drawing: document.getElementById('minimapDrawing') as unknown as SVGSVGElement,
        shapes: document.getElementById('minimapShapes')!,
        view: document.getElementById('minimapView')!,
        button: document.getElementById('minimapBtn')!,
    };
}

export function getDiagramSvg() {
    return diagramBox.querySelector('svg') as SVGSVGElement | null;
}
