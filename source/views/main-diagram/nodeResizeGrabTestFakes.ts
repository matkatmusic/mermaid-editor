export interface FakeNodeElement { id: string; querySelector: (selector: string) => object | null }

export class FakeDomPoint {
    public x: number;
    public y: number;
    public constructor(x: number, y: number) {
        this.x = x;
        this.y = y;
    }
    public matrixTransform() {
        return this;
    }
}

export function createBlockNode(): FakeNodeElement {
    const rectangle = { getBoundingClientRect: () => ({ left: 100, right: 200, top: 100, bottom: 150 }) };
    return { id: "B_ONE", querySelector: (selector) => (selector === "rect" ? rectangle : null) };
}

export function createDecisionNode(pointCount: number): FakeNodeElement {
    const allPoints = [{ x: 10, y: 0 }, { x: 30, y: 0 }, { x: 40, y: 10 }, { x: 30, y: 20 }, { x: 10, y: 20 }, { x: 0, y: 10 }];
    const points = Object.assign(allPoints.slice(0, pointCount), { numberOfItems: pointCount });
    const polygon = { points, getScreenCTM: () => ({}) };
    return { id: "Q_ONE", querySelector: (selector) => (selector === "polygon" ? polygon : null) };
}
