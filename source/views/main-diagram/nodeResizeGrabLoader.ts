import { FakeDomPoint } from "./nodeResizeGrabTestFakes.ts";
import type { FakeNodeElement } from "./nodeResizeGrabTestFakes.ts";

function listFakeNodeElements(): FakeNodeElement[] {
    return (globalThis as unknown as { fakeNodeElements: FakeNodeElement[] }).fakeNodeElements;
}

export function createFakeDomModule() {
    return { diagramBox: { querySelectorAll: listFakeNodeElements } };
}

function getFakeNodeId(nodeEl: { id: string }) {
    return nodeEl.id;
}

export function createFakeRenderHelpersModule() {
    return { getNodeId: getFakeNodeId };
}

export async function loadNodeResizeGrabWithNodes(fakeNodeElements: FakeNodeElement[]) {
    Object.assign(globalThis, { DOMPoint: FakeDomPoint, fakeNodeElements });
    return await import("./nodeResizeGrab.ts");
}

export async function findGrabOnOneNode(node: FakeNodeElement, x: number, y: number) {
    const nodeResizeGrab = await loadNodeResizeGrabWithNodes([node]);
    return nodeResizeGrab.findGrabAt(x, y);
}
