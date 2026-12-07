import { expect, mock, test } from "bun:test";

function ignoreShapeStyleCall(_name: string, _value: string, _priority: string) {
    return undefined;
}

function ignoreNodeStyleCall(_name: string, _value: string) {
    return undefined;
}

function createFakeNode() {
    const shape = { style: { setProperty: mock(ignoreShapeStyleCall) } };
    const nodeEl = {
        id: "flowchart-A-0",
        dataset: {} as Record<string, string>,
        style: { setProperty: mock(ignoreNodeStyleCall) },
        querySelectorAll: () => [shape],
    };
    return { nodeEl, shape };
}

function getFakeNodeId() {
    return "A";
}

function createRenderHelpersModule() {
    return { getNodeId: getFakeNodeId };
}

async function loadMarksWithFakeDom(nodeEl: unknown, classFill: string) {
    function createDomModule() {
        return {
            codeBox: { value: "" },
            diagramBox: { querySelectorAll: () => [nodeEl], querySelector: () => null },
        };
    }
    mock.module("../../app/dom.ts", createDomModule);
    mock.module("./renderHelpers.ts", createRenderHelpersModule);
    globalThis.getComputedStyle = (() => ({ fill: classFill })) as unknown as typeof getComputedStyle;
    const { applyNodeLevelMarks } = await import("./nodeLevelMarks.ts");
    return applyNodeLevelMarks;
}

async function assertBlockWithoutLevelIsNotTouched() {
    // Scenario: a block with no level gets no fill, no data, and no style.
    // the graph holds block A with no level.
    const { nodeEl, shape } = createFakeNode();
    const applyNodeLevelMarks = await loadMarksWithFakeDom(nodeEl, "rgb(255, 0, 0)");
    // apply the marks.
    applyNodeLevelMarks({ nodes: new Map([["A", {}]]) } as never);
    // nothing is set on the block or its shape.
    expect(shape.style.setProperty).not.toHaveBeenCalled();
    expect(nodeEl.style.setProperty).not.toHaveBeenCalled();
    expect(nodeEl.dataset.level).toBeUndefined();
}
test("test_applyNodeLevelMarks_does_not_touch_a_block_with_no_level", assertBlockWithoutLevelIsNotTouched);

async function assertLevelFiveBlockGetsClassFillAndBorder() {
    // Scenario: a level 5 block gets the class fill, a 6 px border, and its level in the data.
    // the graph holds block A at level 5.
    // the class fill is red.
    const { nodeEl, shape } = createFakeNode();
    const applyNodeLevelMarks = await loadMarksWithFakeDom(nodeEl, "rgb(255, 0, 0)");
    // apply the marks.
    applyNodeLevelMarks({ nodes: new Map([["A", { level: 5 }]]) } as never);
    // the shape has the red fill, inline and important.
    expect(shape.style.setProperty).toHaveBeenCalledWith("fill", "rgb(255, 0, 0)", "important");
    // the block holds level 5 and a 6 px border.
    expect(nodeEl.dataset.level).toBe("5");
    expect(nodeEl.style.setProperty).toHaveBeenCalledWith("--level-border", "6px");
}
test("test_applyNodeLevelMarks_gives_a_level_five_block_the_class_fill_and_a_six_pixel_border", assertLevelFiveBlockGetsClassFillAndBorder);
