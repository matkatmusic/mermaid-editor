import { expect, mock, test } from "bun:test";

function createFakeNode(id: string) {
    const shape = { style: { fill: "" } };
    const nodeEl = { id: `flowchart-${id}-0`, querySelectorAll: () => [shape] };
    return { nodeEl, shape };
}

function createFakeSvg() {
    const insertedMarkup: string[] = [];
    const defs = {
        querySelector: () => null,
        insertAdjacentHTML: (_position: string, markup: string) => insertedMarkup.push(markup),
    };
    const svg = { querySelector: () => defs };
    return { svg, insertedMarkup };
}

function getFakeNodeId(nodeEl: { id: string }) {
    return nodeEl.id.replace(/^flowchart-/, "").replace(/-\d+$/, "");
}

function createFakeRenderHelpersModule() {
    return { getNodeId: getFakeNodeId };
}

async function loadColorsWithFakeDom(nodeEls: unknown[], svg: unknown, source: string) {
    function createFakeDomModule() {
        return {
            codeBox: { value: source },
            diagramBox: { querySelectorAll: () => nodeEls, querySelector: () => svg },
        };
    }
    mock.module("../../app/dom.ts", createFakeDomModule);
    mock.module("./renderHelpers.ts", createFakeRenderHelpersModule);
    const { applyNodeTypeColors } = await import("./nodeTypeColors.ts");
    return applyNodeTypeColors;
}

async function assertUnclassedNodeGetsStripeFill() {
    // Scenario: a node with no class gets the stripe pattern as its fill.
    // The graph holds block A. The source has no class lines.
    const { nodeEl, shape } = createFakeNode("A");
    const { svg, insertedMarkup } = createFakeSvg();
    const applyNodeTypeColors = await loadColorsWithFakeDom([nodeEl], svg, "flowchart TD\nA[Alpha]");
    // apply the colors.
    applyNodeTypeColors({ nodes: new Map([["A", { id: "A" }]]) } as never);
    // the shape fill points at the stripe pattern.
    expect(shape.style.fill).toBe("url(#unclassed-stripe-pattern)");
    // the svg holds one pattern with both stripe colors.
    expect(insertedMarkup.length).toBe(1);
    expect(insertedMarkup[0]).toContain('fill="rgb(253, 232, 232)"');
    expect(insertedMarkup[0]).toContain('fill="rgb(244, 180, 180)"');
}
test("test_applyNodeTypeColors_gives_an_unclassed_node_the_stripe_fill", assertUnclassedNodeGetsStripeFill);

async function assertClassedNodeKeepsItsFill() {
    // Scenario: a node with a class keeps its fill and the svg gets no pattern.
    // The graph holds block A. The source gives A a class with a fill.
    const { nodeEl, shape } = createFakeNode("A");
    const { svg, insertedMarkup } = createFakeSvg();
    const source = "flowchart TD\nA[Alpha]\nclassDef red fill:#f00,stroke:#900\nclass A red";
    const applyNodeTypeColors = await loadColorsWithFakeDom([nodeEl], svg, source);
    // apply the colors.
    applyNodeTypeColors({ nodes: new Map([["A", { id: "A" }]]) } as never);
    // the shape fill is not changed and no pattern is added.
    expect(shape.style.fill).toBe("");
    expect(insertedMarkup.length).toBe(0);
}
test("test_applyNodeTypeColors_leaves_a_classed_node_alone", assertClassedNodeKeepsItsFill);
