import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getBody, type Box, getSource,getHexagonScreenBox, loadSource, moveMouse, readCursor, readHexagonSize } from "./nodeResizeHexagonHelpers.ts";

async function assertSizedHexagonRendersWithStoredSizeAsOuterBox() {
    // Scenario: the numbers of the size line are the width and height of the whole hexagon, points included.
    for (const [width, height] of [[400, 120], [350, 130], [500, 160]]) {
        await loadSource(`${getBody()}\n%% ==props==: {"blockId":"Q_A","width":${width},"height":${height}}`);
        const box = await readHexagonSize("Q_A");
        assert.ok(Math.abs(box.width - width) < 1.5, JSON.stringify({ width, height, box }));
        assert.ok(Math.abs(box.height - height) < 1.5, JSON.stringify({ width, height, box }));
    }
}

async function assertSizedHexagonNeverGetsSmallerThanMinimumTextBox() {
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"Q_A","width":50,"height":20}`);
    const box = await readHexagonSize("Q_A");
    // Text area is 209.77 by 48 px; the box adds 48 px height, 8 px width, two points.
    assert.ok(Math.abs(box.height - 96) < 1.5, JSON.stringify(box));
    assert.ok(Math.abs(box.width - (209.77 + 8 + 96 * 4 / 7)) < 1.5, JSON.stringify(box));
}

function buildHexagonCursorExpectations(box: Box): [string, number, number, string][] {
    const middleX = (box.left + box.right) / 2;
    const middleY = (box.top + box.bottom) / 2;
    const slant = (box.bottom - box.top) / 4;
    return [
        ["top flat edge", middleX, box.top + 2, "ns-resize"],
        ["bottom flat edge", middleX, box.bottom - 2, "ns-resize"],
        ["left point", box.left + 2, middleY, "ew-resize"],
        ["right point", box.right - 2, middleY, "ew-resize"],
        ["middle of the hexagon", middleX, middleY, "auto"],
        ["top-left corner of the box, which is outside the hexagon", box.left + 2, box.top + 2, "auto"],
        ["middle of the upper left slanted edge", box.left + slant / 2, box.top + (box.bottom - box.top) / 4, "auto"],
        ["far outside", box.right + 40, middleY, "auto"],
    ];
}

async function assertHexagonShowsResizeCursorOnlyAtFourGrabPlaces() {
    await loadSource(getSource());
    const box = await getHexagonScreenBox("Q_A");
    const expectations = buildHexagonCursorExpectations(box);
    for (const [place, x, y, cursor] of expectations) {
        await moveMouse(x, y);
        assert.equal(await readCursor(), cursor, place);
    }
}

async function readDiamondScreenBox(): Promise<Box> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const node = document.querySelector('#diagram g.node[id*="flowchart-Q_D-"]');
        node.scrollIntoView({ block: 'center', inline: 'center' });
        const box = node.querySelector('polygon').getBoundingClientRect();
        return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
    })())`));
}

async function assertDiamondNeverShowsResizeCursor() {
    await loadSource(getSource());
    const box = await readDiamondScreenBox();
    const middleX = (box.left + box.right) / 2;
    const middleY = (box.top + box.bottom) / 2;
    for (const [x, y] of [[middleX, box.top + 2], [middleX, box.bottom - 2], [box.left + 2, middleY], [box.right - 2, middleY]]) {
        await moveMouse(x, y);
        assert.equal(await readCursor(), "auto");
    }
}

function registerHexagonSizeAndCursorTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_sized_hexagon_renders_with_the_stored_size_as_its_outer_box", assertSizedHexagonRendersWithStoredSizeAsOuterBox);
    test("test_a_sized_hexagon_never_gets_smaller_than_25_zero_characters_of_text_and_2_rows", assertSizedHexagonNeverGetsSmallerThanMinimumTextBox);
    test("test_hexagon_decisions_show_the_resize_cursor_only_at_the_four_grab_places", assertHexagonShowsResizeCursorOnlyAtFourGrabPlaces);
    test("test_a_diamond_decision_never_shows_a_resize_cursor", assertDiamondNeverShowsResizeCursor);
}

describe("node-resize-hexagon-size-and-cursor", registerHexagonSizeAndCursorTests);
