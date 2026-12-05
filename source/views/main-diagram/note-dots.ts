import type { EditorGraph } from '../../model/editor-types.ts';
import { diagramBox } from '../../app/dom.ts';
import { getNodeId } from './render-helpers.ts';

function isMidGrayColor(channels: number[]) {
    let isMidGray = true;
    for (const channel of channels) {
        const isAtLeastLow = channel >= 96;
        const isAtMostHigh = channel <= 159;
        const isInMidRange = isAtLeastLow && isAtMostHigh;
        if (!isInMidRange)
            isMidGray = false;
    }
    return isMidGray;
}

function computeNoteDotFill(blockFill: string) {
    const rgb = blockFill.match(/rgb\((\d+), (\d+), (\d+)/);
    if (!rgb)
        return 'rgb(11, 75, 75)';
    const [r, g, b] = [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
    const isMidGray = isMidGrayColor([r, g, b]);
    const midGrayFill = (r + g + b) / 3 >= 128 ? 'rgb(0, 0, 0)' : 'rgb(255, 255, 255)';
    return isMidGray ? midGrayFill : `rgb(${255 - r}, ${255 - g}, ${255 - b})`;
}

function createNoteDot(nodeEl: Element) {
    const box = (nodeEl as SVGGraphicsElement).getBBox();
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('class', 'note-dot');
    dot.setAttribute('cx', String(box.x + 6));
    dot.setAttribute('cy', String(box.y + 6));
    dot.setAttribute('r', '4');
    const blockFill = getComputedStyle(nodeEl.querySelector('rect, path, polygon')!).fill;
    dot.style.fill = computeNoteDotFill(blockFill);
    return dot;
}

export function applyNoteDots(graph: EditorGraph) {
    for (const nodeEl of diagramBox.querySelectorAll('g.node')) {
        const node = graph.nodes.get(getNodeId(nodeEl));
        const note = node?.note;
        if (!note)
            continue;
        nodeEl.appendChild(createNoteDot(nodeEl));
    }
}
