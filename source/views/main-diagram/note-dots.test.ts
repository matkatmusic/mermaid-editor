import { test, mock } from "bun:test";
import assert from "node:assert/strict";

interface FakeNodeElement { id: string; appended: FakeDot[]; appendChild: (dot: FakeDot) => void; getBBox: () => { x: number; y: number }; querySelector: () => object }
interface FakeDot { attributes: Record<string, string>; style: { fill: string }; setAttribute: (name: string, value: string) => void }

const fakeNodeElements: FakeNodeElement[] = [];
let fakeBlockFill = "";

mock.module("../../app/dom.ts", () => ({ diagramBox: { querySelectorAll: () => fakeNodeElements } }));
mock.module("./render-helpers.ts", () => ({ getNodeId: (nodeEl: { id: string }) => nodeEl.id }));

const globalScope = globalThis as unknown as Record<string, unknown>;
globalScope.document = {
    createElementNS: () => {
        const dot: FakeDot = { attributes: {}, style: { fill: "" }, setAttribute: (name, value) => {
            dot.attributes[name] = value;
        } };
        return dot;
    },
};
globalScope.getComputedStyle = () => ({ fill: fakeBlockFill });

const noteDots = await import("./note-dots.ts");

function makeFakeNodeElement(id: string): FakeNodeElement {
    const nodeEl: FakeNodeElement = { id, appended: [], appendChild: (dot) => {
        nodeEl.appended.push(dot);
    }, getBBox: () => ({ x: 10, y: 20 }), querySelector: () => ({}) };
    return nodeEl;
}

function makeGraphWithNotes(notesByBlockId: Record<string, string>) {
    const nodes = new Map<string, { note?: string }>();
    for (const [blockId, note] of Object.entries(notesByBlockId)) {
        nodes.set(blockId, { note });
    }
    return { nodes } as unknown as Parameters<typeof noteDots.applyNoteDots>[0];
}

function drawDotOnOneNotedBlock(blockFill: string): FakeDot {
    fakeNodeElements.length = 0;
    const nodeEl = makeFakeNodeElement("B_NOTED");
    fakeNodeElements.push(nodeEl);
    fakeBlockFill = blockFill;
    noteDots.applyNoteDots(makeGraphWithNotes({ B_NOTED: "a note" }));
    return nodeEl.appended[0]!;
}

test("test_applyNoteDots_adds_one_dot_to_the_block_with_a_note_and_none_to_the_block_without", () => {
    // Scenario: only the block that has a note gets a dot.
    fakeNodeElements.length = 0;
    const notedEl = makeFakeNodeElement("B_NOTED");
    const plainEl = makeFakeNodeElement("B_PLAIN");
    fakeNodeElements.push(notedEl, plainEl);
    fakeBlockFill = "rgb(200, 100, 50)";
    noteDots.applyNoteDots(makeGraphWithNotes({ B_NOTED: "a note" }));
    assert.equal(notedEl.appended.length, 1);
    assert.equal(plainEl.appended.length, 0);
});

test("test_applyNoteDots_puts_the_dot_near_the_top_left_corner_of_the_block", () => {
    // Scenario: the dot sits 6 units right and 6 units down from the corner of the block box, with radius 4.
    const dot = drawDotOnOneNotedBlock("rgb(200, 100, 50)");
    assert.equal(dot.attributes.class, "note-dot");
    assert.equal(dot.attributes.cx, "16");
    assert.equal(dot.attributes.cy, "26");
    assert.equal(dot.attributes.r, "4");
});

test("test_applyNoteDots_fills_the_dot_with_the_inverse_color_of_a_bright_block", () => {
    // Scenario: a block that is not mid gray gets a dot with each color channel flipped.
    const dot = drawDotOnOneNotedBlock("rgb(200, 100, 50)");
    assert.equal(dot.style.fill, "rgb(55, 155, 205)");
});

test("test_applyNoteDots_fills_the_dot_with_white_on_a_dark_mid_gray_block", () => {
    // Scenario: a mid gray block with a low average gets a white dot.
    const dot = drawDotOnOneNotedBlock("rgb(100, 100, 100)");
    assert.equal(dot.style.fill, "rgb(255, 255, 255)");
});

test("test_applyNoteDots_fills_the_dot_with_black_on_a_light_mid_gray_block", () => {
    // Scenario: a mid gray block with a high average gets a black dot.
    const dot = drawDotOnOneNotedBlock("rgb(150, 150, 150)");
    assert.equal(dot.style.fill, "rgb(0, 0, 0)");
});

test("test_applyNoteDots_fills_the_dot_with_teal_when_the_block_fill_is_not_an_rgb_color", () => {
    // Scenario: a block fill like a pattern url gives the fallback teal dot.
    const dot = drawDotOnOneNotedBlock("url(#stripes)");
    assert.equal(dot.style.fill, "rgb(11, 75, 75)");
});
