interface FakeRect {
    left: number;
    top: number;
    width: number;
    height: number;
}

interface FakeScrollBox {
    scrollLeft: number;
    scrollTop: number;
    clientWidth: number;
    clientHeight: number;
    getBoundingClientRect: () => FakeRect;
}

export interface FakeZoomPage {
    outputBox: FakeScrollBox;
    svg: { style: { width: string; height: string }; viewBox: { baseVal: { width: number; height: number } }; getBoundingClientRect: () => FakeRect };
    nodeRects: Record<string, FakeRect>;
    selectedIds: string[];
}

export function createFakeZoomPage(): FakeZoomPage {
    const outputRect = { left: 0, top: 0, width: 200, height: 100 };
    const outputBox = { scrollLeft: 0, scrollTop: 0, clientWidth: 200, clientHeight: 100, getBoundingClientRect: () => outputRect };
    const svgRect = { left: 0, top: 0, width: 400, height: 200 };
    const svg = { style: { width: "400px", height: "200px" }, viewBox: { baseVal: { width: 100, height: 50 } }, getBoundingClientRect: () => svgRect };
    return { outputBox, svg, nodeRects: {}, selectedIds: [] };
}
