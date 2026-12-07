import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getSource,type ScreenBox, getNodeScreenBox, loadSource, moveMouse, readCursor } from "./nodeResizeHelpers.ts";

type CursorExpectation = [string, number, number, string];

function buildEdgeCursorExpectations(box: ScreenBox): CursorExpectation[] {
    const middleX = (box.left + box.right) / 2;
    const middleY = (box.top + box.bottom) / 2;
    return [
        ["right edge", box.right - 2, middleY, "ew-resize"],
        ["left edge", box.left + 2, middleY, "ew-resize"],
        ["top edge", middleX, box.top + 2, "ns-resize"],
        ["bottom edge", middleX, box.bottom - 2, "ns-resize"],
        ["just outside the right edge", box.right + 3, middleY, "ew-resize"],
    ];
}

function buildCornerCursorExpectations(box: ScreenBox): CursorExpectation[] {
    return [
        ["top-left corner", box.left + 2, box.top + 2, "nwse-resize"],
        ["bottom-right corner", box.right - 2, box.bottom - 2, "nwse-resize"],
        ["top-right corner", box.right - 2, box.top + 2, "nesw-resize"],
        ["bottom-left corner", box.left + 2, box.bottom - 2, "nesw-resize"],
    ];
}

function buildNoResizeCursorExpectations(box: ScreenBox): CursorExpectation[] {
    const middleX = (box.left + box.right) / 2;
    const middleY = (box.top + box.bottom) / 2;
    return [
        ["middle of the node", middleX, middleY, "auto"],
        ["far outside the node", box.right + 40, middleY, "auto"],
    ];
}

function buildCursorExpectations(box: ScreenBox): CursorExpectation[] {
    return [...buildEdgeCursorExpectations(box), ...buildCornerCursorExpectations(box), ...buildNoResizeCursorExpectations(box)];
}

async function assertHoveringNearEdgeOrCornerShowsMatchingResizeCursor() {
    await loadSource(getSource());
    const box = await getNodeScreenBox("B_START");
    const expectations = buildCursorExpectations(box);
    for (const [place, x, y, cursor] of expectations) {
        await moveMouse(x, y);
        assert.equal(await readCursor(), cursor, place);
    }
}

async function readDiamondDecisionScreenBox(): Promise<ScreenBox> {
    // const diamondBox = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const boxJson = await executeExpression<string>(`JSON.stringify((() => {
        const node = document.querySelector('#diagram g.node[id*="flowchart-Q_D-"]');
        node.scrollIntoView({ block: 'center', inline: 'center' });
        const box = node.getBoundingClientRect();
        return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
    })())`);
    return JSON.parse(boxJson);
}

async function assertChoiceBlockShowsResizeCursorAndDiamondDecisionDoesNot() {
    await loadSource(getSource());
    const choiceBox = await getNodeScreenBox("Q_CHOICE_A_Y");
    await moveMouse(choiceBox.right - 2, (choiceBox.top + choiceBox.bottom) / 2);
    assert.equal(await readCursor(), "ew-resize");
    const diamondBox = await readDiamondDecisionScreenBox();
    await moveMouse(diamondBox.right - 2, (diamondBox.top + diamondBox.bottom) / 2);
    assert.equal(await readCursor(), "auto");
}

function registerResizeCursorTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_hovering_near_an_edge_or_corner_of_a_block_shows_the_matching_resize_cursor", assertHoveringNearEdgeOrCornerShowsMatchingResizeCursor);
    test("test_a_choice_block_shows_the_resize_cursor_and_a_diamond_decision_does_not", assertChoiceBlockShowsResizeCursorAndDiamondDecisionDoesNot);
}

describe("node resize cursor", registerResizeCursorTests);
