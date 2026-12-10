export function findHexagonPolygon(nodeEl: Element) {
    const shape = nodeEl.querySelector('polygon');
    if (!shape)
        return null;
    const hexagonPointCount = 6;
    const hasHexagonShape = shape.points.numberOfItems === hexagonPointCount;
    if (!hasHexagonShape)
        return null;
    return shape;
}

export function getScreenPoints(shape: SVGPolygonElement) {
    const matrix = shape.getScreenCTM()!;
    const points: DOMPoint[] = [];
    for (const point of shape.points)
        points.push(new DOMPoint(point.x, point.y).matrixTransform(matrix));
    return points;
}

function collectCoordinates(points: DOMPoint[], axis: 'x' | 'y') {
    const coordinates: number[] = [];
    for (const point of points)
        coordinates.push(point[axis]);
    return coordinates;
}

export function measureBounds(points: DOMPoint[]) {
    const xs = collectCoordinates(points, 'x');
    const ys = collectCoordinates(points, 'y');
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

export function collectTopEdgeXs(points: DOMPoint[], boxTop: number) {
    const xs: number[] = [];
    for (const point of points) {
        const isOnTopEdge = Math.abs(point.y - boxTop) < 1;
        if (isOnTopEdge)
            xs.push(point.x);
    }
    return xs;
}
