import { diagramBox, outputBox } from '../../app/dom.ts';
import { buildArrowHead } from './offscreen-arrow-head-element.ts';
import { findLastVisibleLength, getScreenPointAtLength, getVisibleArea, isPointInArea, isRectOverlappingArea } from './offscreen-arrow-geometry.ts';
import type { ScreenArea } from './offscreen-arrow-geometry.ts';
import { installOffscreenArrowHeadClickListeners } from './offscreen-arrow-head-clicks.ts';

function removeOffscreenArrowHeads() {
    for (const oldHead of diagramBox.querySelectorAll('.offscreen-arrow-head'))
        oldHead.remove();
}

function findLastVisibleLengthOfOffscreenEnd(path: SVGPathElement, visibleArea: ScreenArea, insetArea: ScreenArea) {
    const pathRect = path.getBoundingClientRect();
    const isPathOverlappingVisibleArea = isRectOverlappingArea(pathRect, visibleArea);
    if (!isPathOverlappingVisibleArea)
        return null;
    const matrix = path.getScreenCTM()!;
    const totalLength = path.getTotalLength();
    const endPoint = getScreenPointAtLength(path, totalLength, matrix);
    const isEndPointVisible = isPointInArea(endPoint, visibleArea);
    if (isEndPointVisible)
        return null;
    return findLastVisibleLength(path, totalLength, matrix, insetArea);
}

function addOffscreenArrowHead(path: SVGPathElement, visibleArea: ScreenArea, insetArea: ScreenArea) {
    const markerEnd = path.getAttribute('marker-end');
    if (markerEnd === null)
        return;
    const lastVisibleLength = findLastVisibleLengthOfOffscreenEnd(path, visibleArea, insetArea);
    if (lastVisibleLength === null)
        return;
    const markerId = markerEnd.match(/#([^)"']+)/)![1];
    const marker = diagramBox.querySelector(`#${CSS.escape(markerId)}`) as SVGMarkerElement;
    path.after(buildArrowHead(path, lastVisibleLength, marker));
}

// A line whose end point is off screen gets one extra arrow head at the last visible point of the line.
export function updateOffscreenArrowHeads() {
    // The extra arrow tip sits this many pixels inside the visible area, so the whole head shows.
    const edgeInsetPixels = 2;
    removeOffscreenArrowHeads();
    const visibleArea = getVisibleArea(0);
    const insetArea = getVisibleArea(edgeInsetPixels);
    for (const path of diagramBox.querySelectorAll<SVGPathElement>('path.flowchart-link'))
        addOffscreenArrowHead(path, visibleArea, insetArea);
}

export function installOffscreenArrowHeads() {
    installOffscreenArrowHeadClickListeners();
    outputBox.addEventListener('scroll', updateOffscreenArrowHeads);
    window.addEventListener('resize', updateOffscreenArrowHeads);
}
