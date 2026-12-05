function computeDirectionAngleDegrees(path: SVGPathElement, length: number): number {
    // A short step ahead on the line is enough to read its direction.
    const directionLength = 2;
    const point = path.getPointAtLength(length);
    const pointAhead = path.getPointAtLength(Math.min(length + directionLength, path.getTotalLength()));
    return Math.atan2(pointAhead.y - point.y, pointAhead.x - point.x) * 180 / Math.PI;
}

function computeMarkerScale(marker: SVGMarkerElement): number {
    const viewBox = marker.viewBox.baseVal;
    return Math.min(marker.markerWidth.baseVal.value / viewBox.width, marker.markerHeight.baseVal.value / viewBox.height);
}

function copyMarkerPathLook(head: SVGPathElement, markerPath: SVGPathElement) {
    head.setAttribute('d', markerPath.getAttribute('d')!);
    head.setAttribute('class', 'arrowMarkerPath offscreen-arrow-head');
    head.setAttribute('style', markerPath.getAttribute('style') ?? '');
    const markerPathStyle = getComputedStyle(markerPath);
    head.style.fill = markerPathStyle.fill;
    head.style.stroke = markerPathStyle.stroke;
}

// Same shape and style as the marker the line uses for its normal arrow head; the tip lands on the point.
export function buildArrowHead(path: SVGPathElement, length: number, marker: SVGMarkerElement) {
    const point = path.getPointAtLength(length);
    const angleDegrees = computeDirectionAngleDegrees(path, length);
    const scale = computeMarkerScale(marker);
    const head = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    copyMarkerPathLook(head, marker.querySelector('path')!);
    head.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angleDegrees}) scale(${scale}) translate(${-marker.refX.baseVal.value} ${-marker.refY.baseVal.value})`);
    // head.setAttribute('pointer-events', 'none');
    head.setAttribute('data-edge-id', path.getAttribute('data-id')!);
    return head;
}
