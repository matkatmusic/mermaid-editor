import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface FakeNodeElement { id: string; appended: FakeDot[]; appendChild: (dot: FakeDot) => void; getBBox: () => { x: number; y: number }; querySelector: () => object }
interface FakeDot { attributes: Record<string, string>; style: { fill: string }; setAttribute: (name: string, value: string) => void }

function createFakeNodeElement(id: string): FakeNodeElement {
    const nodeEl: FakeNodeElement = { id, appended: [], appendChild: (dot) => {
        nodeEl.appended.push(dot);
    }, getBBox: () => ({ x: 10, y: 20 }), querySelector: () => ({}) };
    return nodeEl;
}

function createGraphWithNotes(notesByBlockId: Record<string, string>) {
    const nodes = new Map<string, { note?: string }>();
    for (const [blockId, note] of Object.entries(notesByBlockId)) {
        nodes.set(blockId, { note });
    }
    return { nodes } as never;
}

function createFakeDomModule(fakeNodeElements: FakeNodeElement[]) {
    return { diagramBox: { querySelectorAll: () => fakeNodeElements } };
}

function createFakeRenderHelpersModule() {
    return { getNodeId: (nodeEl: { id: string }) => nodeEl.id };
}

function createFakeDot(): FakeDot {
    const dot: FakeDot = { attributes: {}, style: { fill: "" }, setAttribute: (name, value) => {
        dot.attributes[name] = value;
    } };
    return dot;
}

function getFakeComputedStyle(fakeBlockFill: string) {
    return { fill: fakeBlockFill };
}

async function loadNoteDotsWithFakeDom(fakeNodeElements: FakeNodeElement[], fakeBlockFill: string) {
    mock.module("../../app/dom.ts", createFakeDomModule.bind(null, fakeNodeElements));
    mock.module("./renderHelpers.ts", createFakeRenderHelpersModule);
    const globalScope = globalThis as unknown as Record<string, unknown>;
    globalScope.document = { createElementNS: createFakeDot };
    globalScope.getComputedStyle = getFakeComputedStyle.bind(null, fakeBlockFill);
    return await import("./noteDots.ts");
}

async function loadDotFromOneNotedBlock(blockFill: string): Promise<FakeDot> {
    const nodeEl = createFakeNodeElement("B_NOTED");
    const noteDots = await loadNoteDotsWithFakeDom([nodeEl], blockFill);
    noteDots.applyNoteDots(createGraphWithNotes({ B_NOTED: "a note" }));
    return nodeEl.appended[0]!;
}

async function assertOnlyTheNotedBlockGetsADot() {
    // Scenario: only the block that has a note gets a dot.
    const notedEl = createFakeNodeElement("B_NOTED");
    const plainEl = createFakeNodeElement("B_PLAIN");
    const noteDots = await loadNoteDotsWithFakeDom([notedEl, plainEl], "rgb(200, 100, 50)");
    noteDots.applyNoteDots(createGraphWithNotes({ B_NOTED: "a note" }));
    assert.equal(notedEl.appended.length, 1);
    assert.equal(plainEl.appended.length, 0);
}
test("test_applyNoteDots_adds_one_dot_to_the_block_with_a_note_and_none_to_the_block_without", assertOnlyTheNotedBlockGetsADot);

async function assertDotSitsNearTopLeftCorner() {
    // Scenario: the dot sits 6 right and 6 down from the block corner, with radius 4.
    const dot = await loadDotFromOneNotedBlock("rgb(200, 100, 50)");
    assert.equal(dot.attributes.class, "note-dot");
    assert.equal(dot.attributes.cx, "16");
    assert.equal(dot.attributes.cy, "26");
    assert.equal(dot.attributes.r, "4");
}
test("test_applyNoteDots_puts_the_dot_near_the_top_left_corner_of_the_block", assertDotSitsNearTopLeftCorner);

async function assertBrightBlockGetsInverseColorDot() {
    // Scenario: a block that is not mid gray gets a dot with each color channel flipped.
    const dot = await loadDotFromOneNotedBlock("rgb(200, 100, 50)");
    assert.equal(dot.style.fill, "rgb(55, 155, 205)");
}
test("test_applyNoteDots_fills_the_dot_with_the_inverse_color_of_a_bright_block", assertBrightBlockGetsInverseColorDot);

async function assertDarkMidGrayBlockGetsWhiteDot() {
    // Scenario: a mid gray block with a low average gets a white dot.
    const dot = await loadDotFromOneNotedBlock("rgb(100, 100, 100)");
    assert.equal(dot.style.fill, "rgb(255, 255, 255)");
}
test("test_applyNoteDots_fills_the_dot_with_white_on_a_dark_mid_gray_block", assertDarkMidGrayBlockGetsWhiteDot);

async function assertLightMidGrayBlockGetsBlackDot() {
    // Scenario: a mid gray block with a high average gets a black dot.
    const dot = await loadDotFromOneNotedBlock("rgb(150, 150, 150)");
    assert.equal(dot.style.fill, "rgb(0, 0, 0)");
}
test("test_applyNoteDots_fills_the_dot_with_black_on_a_light_mid_gray_block", assertLightMidGrayBlockGetsBlackDot);

async function assertNonRgbBlockFillGetsTealDot() {
    // Scenario: a block fill like a pattern url gives the fallback teal dot.
    const dot = await loadDotFromOneNotedBlock("url(#stripes)");
    assert.equal(dot.style.fill, "rgb(11, 75, 75)");
}
test("test_applyNoteDots_fills_the_dot_with_teal_when_the_block_fill_is_not_an_rgb_color", assertNonRgbBlockFillGetsTealDot);
