import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface FakeElement { id: string; classNames: Set<string>; classList: { add: (name: string) => void; remove: (name: string) => void } }
interface FakeRect { width: number; left: number; right: number; top: number; bottom: number }
interface FakeTextNode { rects: FakeRect[] }

const fakeDiagramElements: FakeElement[] = [];
const fakeMultiSelectBadge = { hidden: true, textContent: "" };

function matchesFakeSelector(el: FakeElement, selector: string): boolean {
    const idContains = selector.match(/^\[id\*="(.*)"\]$/);
    if (idContains)
        return el.id.includes(idContains[1]);
    const idEndsWith = selector.match(/^g\.cluster\[id\$="(.*)"\]$/);
    if (idEndsWith)
        return el.id.startsWith("cluster") && el.id.endsWith(idEndsWith[1]);
    return el.classNames.has(selector.replace(/^\./, ""));
}

mock.module("../../app/dom.ts", () => ({
    codeBox: { value: "" },
    errorBox: {},
    errorLog: {},
    multiSelectBadge: fakeMultiSelectBadge,
    diagramBox: {
        querySelectorAll: (selector: string) => fakeDiagramElements.filter((el) => matchesFakeSelector(el, selector)),
        querySelector: (selector: string) => fakeDiagramElements.find((el) => matchesFakeSelector(el, selector)) ?? null,
    },
}));
mock.module("../editor-drawer/error-line-links.ts", () => ({ renderErrorMessageWithLineLinks: () => {} }));

const globalScope = globalThis as unknown as Record<string, unknown>;
let fakeLabelTextNodes: FakeTextNode[] = [];
globalScope.NodeFilter = { SHOW_TEXT: 4 };
globalScope.document = {
    createTreeWalker: () => {
        let index = 0;
        return { nextNode: () => fakeLabelTextNodes[index++] ?? null };
    },
    createRange: () => {
        let selectedNode: FakeTextNode;
        return {
            selectNodeContents: (node: FakeTextNode) => {
                selectedNode = node;
            },
            getClientRects: () => selectedNode.rects,
        };
    },
};

const renderHelpers = await import("./render-helpers.ts");
const { state } = await import("../../app/state.ts");

function makeFakeElement(id: string, classNames: string[] = []): FakeElement {
    const el: FakeElement = {
        id,
        classNames: new Set(classNames),
        classList: { add: (name) => {
            el.classNames.add(name);
        }, remove: (name) => {
            el.classNames.delete(name);
        } },
    };
    return el;
}

function addFakeDiagramElement(id: string, classNames: string[] = []): FakeElement {
    const el = makeFakeElement(id, classNames);
    fakeDiagramElements.push(el);
    return el;
}

function resetSelectionState() {
    fakeDiagramElements.length = 0;
    state.selectedEditorNodeId = null;
    state.selectedSubgraphId = null;
    state.multiSelectedNodeIds = [];
    state.pendingRemoval = null;
}

function makeFakeLabelNode(): { querySelector: () => object } {
    return { querySelector: () => ({}) };
}

test("getEdgeEnds returns the edge whose ids appear in the element id", () => {
    const edges: [string, string][] = [["A", "B"], ["B", "C"]];
    const el = makeFakeElement("L_B_C_0");
    assert.deepEqual(renderHelpers.getEdgeEnds(el as unknown as Element, edges), ["B", "C"]);
});

test("getEdgeEnds returns an empty list when no edge matches the element id", () => {
    const edges: [string, string][] = [["A", "B"]];
    const el = makeFakeElement("L_X_Y_0");
    assert.deepEqual(renderHelpers.getEdgeEnds(el as unknown as Element, edges), []);
});

test("getNodeId strips the flowchart prefix and the numeric suffix", () => {
    const el = makeFakeElement("diagram-1-flowchart-Q_START-12");
    assert.equal(renderHelpers.getNodeId(el as unknown as Element), "Q_START");
});

test("getSubgraphId strips the diagram prefix", () => {
    const el = makeFakeElement("diagram-3-GROUP_ONE");
    assert.equal(renderHelpers.getSubgraphId(el as unknown as Element), "GROUP_ONE");
});

test("isPointInsideLabelText is true for a point inside the text bounds", () => {
    fakeLabelTextNodes = [{ rects: [{ width: 20, left: 10, right: 30, top: 5, bottom: 15 }] }];
    assert.equal(renderHelpers.isPointInsideLabelText(makeFakeLabelNode() as unknown as Element, 20, 10), true);
});

test("isPointInsideLabelText is false for a point outside the text bounds", () => {
    fakeLabelTextNodes = [{ rects: [{ width: 20, left: 10, right: 30, top: 5, bottom: 15 }] }];
    assert.equal(renderHelpers.isPointInsideLabelText(makeFakeLabelNode() as unknown as Element, 40, 10), false);
});

test("isPointInsideLabelText ignores zero-width rectangles", () => {
    fakeLabelTextNodes = [{ rects: [{ width: 0, left: 0, right: 0, top: 0, bottom: 100 }, { width: 20, left: 10, right: 30, top: 5, bottom: 15 }] }];
    assert.equal(renderHelpers.isPointInsideLabelText(makeFakeLabelNode() as unknown as Element, 5, 50), false);
});

test("isPointInsideLabelText joins the rectangles of every text node", () => {
    fakeLabelTextNodes = [
        { rects: [{ width: 20, left: 10, right: 30, top: 5, bottom: 15 }] },
        { rects: [{ width: 20, left: 10, right: 30, top: 15, bottom: 25 }] },
    ];
    assert.equal(renderHelpers.isPointInsideLabelText(makeFakeLabelNode() as unknown as Element, 20, 22), true);
});

test("renderEditorSelection marks the selected node", () => {
    resetSelectionState();
    const selected = addFakeDiagramElement("diagram-1-flowchart-A-0");
    const other = addFakeDiagramElement("diagram-1-flowchart-B-1");
    state.selectedEditorNodeId = "A";
    renderHelpers.renderEditorSelection();
    assert.equal(selected.classNames.has("editor-selected"), true);
    assert.equal(other.classNames.has("editor-selected"), false);
});

test("renderEditorSelection clears the old selection marks", () => {
    resetSelectionState();
    const old = addFakeDiagramElement("diagram-1-flowchart-A-0", ["editor-selected", "editor-preview"]);
    renderHelpers.renderEditorSelection();
    assert.equal(old.classNames.has("editor-selected"), false);
    assert.equal(old.classNames.has("editor-preview"), false);
});

test("renderEditorSelection shows the badge for two selected nodes", () => {
    resetSelectionState();
    state.multiSelectedNodeIds = ["A", "B"];
    renderHelpers.renderEditorSelection();
    assert.equal(fakeMultiSelectBadge.hidden, false);
    assert.equal(fakeMultiSelectBadge.textContent, "selected: 2 nodes");
});

test("renderEditorSelection hides the badge for one selected node", () => {
    resetSelectionState();
    state.multiSelectedNodeIds = ["A"];
    renderHelpers.renderEditorSelection();
    assert.equal(fakeMultiSelectBadge.hidden, true);
});

test("renderEditorSelection marks the selected subgraph", () => {
    resetSelectionState();
    const cluster = addFakeDiagramElement("cluster-diagram-1-GROUP_ONE");
    state.selectedSubgraphId = "GROUP_ONE";
    renderHelpers.renderEditorSelection();
    assert.equal(cluster.classNames.has("editor-selected"), true);
});

test("renderEditorSelection previews the node chosen for removal", () => {
    resetSelectionState();
    const target = addFakeDiagramElement("diagram-1-flowchart-B-1");
    addFakeDiagramElement("diagram-1-flowchart-A-0");
    state.pendingRemoval = { choices: ["A", "B"], index: 1 } as unknown as typeof state.pendingRemoval;
    renderHelpers.renderEditorSelection();
    assert.equal(target.classNames.has("editor-preview"), true);
});
