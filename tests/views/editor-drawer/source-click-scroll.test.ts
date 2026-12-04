import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { FILTERED_ROUTE_VIEW_SOURCE, FilteredRouteViewChoice, chooseFilteredRouteView } from "../../filtered-route-view-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

// A chain of 30 blocks is taller than the diagram area. Line 2 names only the last block.
const CHAIN_EDGES = Array.from({ length: 29 }, (_, index) => `  B_${index + 1} --> B_${index + 2}`);
const CHAIN_BLOCKS = Array.from({ length: 29 }, (_, index) => `  B_${index + 1}["Step ${index + 1}"]`);
const CHAIN = ["flowchart TD", '  B_30["Last"]', ...CHAIN_EDGES, ...CHAIN_BLOCKS].join("\n");

interface Point {
    x: number;
    y: number;
}

async function loadChainScrolledToTop() {
    await resetEditorFixture();
    await setEditorSource(CHAIN);
    await executeExpression("document.getElementById('output').scrollTop = 0");
    await waitForTwoFrames();
}

// The middle of the first place where the text shows in the editor line.
async function findTextPoint(lineNumber: number, text: string): Promise<Point> {
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const line = document.querySelectorAll('#code .cm-line')[${lineNumber - 1}];
        const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
        for (let current = walker.nextNode(); current; current = walker.nextNode()) {
            const start = current.data.indexOf(${JSON.stringify(text)});
            if (start === -1)
                continue;
            const range = document.createRange();
            range.setStart(current, start);
            range.setEnd(current, start + ${text.length});
            const rect = range.getBoundingClientRect();
            return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }
    })())`)) as Point;
}

async function findLineNumberPoint(lineNumber: number): Promise<Point> {
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const number = [...document.querySelectorAll('#code .cm-lineNumbers .cm-gutterElement')].find((element) => element.style.visibility !== 'hidden' && element.textContent === '${lineNumber}');
        const rect = number.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`)) as Point;
}

async function clickPointWithMouse(point: Point) {
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...point, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...point, button: "left", clickCount: 1 });
    await waitForTwoFrames();
}

async function isBlockInDiagramView(id: string): Promise<boolean> {
    return executeExpression<boolean>(`(() => {
        const view = document.getElementById('output').getBoundingClientRect();
        const block = document.querySelector('#diagram [id*="flowchart-${id}-"]').getBoundingClientRect();
        return block.top >= view.top && block.bottom <= view.bottom;
    })()`);
}

test("test_click_on_a_block_name_scrolls_that_block_into_view", async () => {
    // Step: the last block starts outside the diagram view.
    await loadChainScrolledToTop();
    assert.equal(await isBlockInDiagramView("B_30"), false);
    // Step: click its name in the editor text.
    await clickPointWithMouse(await findTextPoint(2, "B_30"));
    assert.equal(await isBlockInDiagramView("B_30"), true);
});

test("test_click_on_a_line_number_scrolls_the_block_of_that_line_into_view", async () => {
    await loadChainScrolledToTop();
    assert.equal(await isBlockInDiagramView("B_30"), false);
    // Step: line 2 names one block.
    await clickPointWithMouse(await findLineNumberPoint(2));
    assert.equal(await isBlockInDiagramView("B_30"), true);
});

// The mouse starts away from the line numbers, because it keeps its place between tests.
async function hoverLineNumberAndReadItsLook(lineNumber: number) {
    const point = await findLineNumberPoint(lineNumber);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 0, y: 0 });
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...point });
    await waitForTwoFrames();
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const number = document.elementFromPoint(${point.x}, ${point.y}).closest('.cm-gutterElement');
        const style = getComputedStyle(number);
        return { underline: style.textDecorationLine, cursor: style.cursor, tooltip: number.title };
    })())`)) as { underline: string; cursor: string; tooltip: string };
}

test("test_mouse_over_a_line_number_of_a_block_line_shows_underline_tooltip_and_pointer", async () => {
    await loadChainScrolledToTop();
    assert.deepEqual(await hoverLineNumberAndReadItsLook(2), { underline: "underline", cursor: "pointer", tooltip: "center the main view on this node" });
});

test("test_mouse_over_a_line_number_of_a_line_with_no_block_shows_no_underline_or_tooltip", async () => {
    // Step: line 1 is "flowchart TD".
    await loadChainScrolledToTop();
    const look = await hoverLineNumberAndReadItsLook(1);
    assert.equal(look.underline, "none");
    assert.equal(look.tooltip, "");
});

test("test_mouse_over_a_line_number_with_two_block_names_shows_no_underline_or_tooltip", async () => {
    // Step: line 31 is "B_29 --> B_30".
    await loadChainScrolledToTop();
    const look = await hoverLineNumberAndReadItsLook(31);
    assert.equal(look.underline, "none");
    assert.equal(look.tooltip, "");
});

test("test_click_on_a_block_name_does_not_select_the_block", async () => {
    await loadChainScrolledToTop();
    await clickPointWithMouse(await findTextPoint(2, "B_30"));
    // Step: no block of the diagram carries the selection mark.
    assert.equal(await executeExpression<number>("document.querySelectorAll('#diagram .editor-selected').length"), 0);
});

test("test_click_on_block_text_does_not_scroll_the_diagram", async () => {
    await loadChainScrolledToTop();
    // Step: "Last" is the text of a block, not a block name.
    await clickPointWithMouse(await findTextPoint(2, "Last"));
    assert.equal(await executeExpression<number>("document.getElementById('output').scrollTop"), 0);
});

// The one path view of this source takes the Yes choice, so it hides B_NO. Line 7 declares B_NO.
async function loadOnePathView() {
    await resetEditorFixture();
    await setEditorSource(FILTERED_ROUTE_VIEW_SOURCE);
    await chooseFilteredRouteView(FilteredRouteViewChoice.OnePath);
}

async function readShownPopupText(): Promise<string> {
    return executeExpression<string>("(() => { const popup = document.getElementById('notInDiagramPopup'); return popup.checkVisibility() ? popup.textContent : ''; })()");
}

test("test_click_on_the_name_of_a_hidden_block_shows_the_not_in_diagram_popup", async () => {
    await loadOnePathView();
    await clickPointWithMouse(await findTextPoint(7, "B_NO"));
    assert.equal(await readShownPopupText(), "not in diagram: hidden by view type");
});

test("test_click_on_block_text_in_a_filtered_route_view_shows_no_popup", async () => {
    // Step: "block" is part of a block text, not a block name.
    await loadOnePathView();
    await executeExpression("document.getElementById('notInDiagramPopup').hidden = true");
    await clickPointWithMouse(await findTextPoint(7, "block"));
    assert.equal(await readShownPopupText(), "");
});

test("test_click_on_a_line_number_with_two_block_names_does_not_scroll_the_diagram", async () => {
    // Scenario: line 31 is "B_29 --> B_30", and both blocks are below the diagram view.
    await loadChainScrolledToTop();
    await clickPointWithMouse(await findLineNumberPoint(31));
    assert.equal(await executeExpression<number>("document.getElementById('output').scrollTop"), 0);
});

test("test_drag_that_selects_text_on_a_block_name_does_not_scroll_the_diagram", async () => {
    await loadChainScrolledToTop();
    const middle = await findTextPoint(2, "B_30");
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: middle.x - 12, y: middle.y, button: "left", buttons: 1, clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: middle.x + 12, y: middle.y, button: "left", buttons: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: middle.x + 12, y: middle.y, button: "left", clickCount: 1 });
    await waitForTwoFrames();
    // Step: the drag selected text.
    assert.ok(await executeExpression<boolean>("codeBox.selectionEnd > codeBox.selectionStart"));
    assert.equal(await executeExpression<number>("document.getElementById('output').scrollTop"), 0);
});

test("test_click_after_the_end_of_a_line_does_not_scroll_the_diagram", async () => {
    // Scenario: the last line ends with a block name, and the click is on the empty space after it.
    await loadChainScrolledToTop();
    const lineEnd = await findTextPoint(3, "B_2");
    const rightEdge = await executeExpression<number>("document.querySelectorAll('#code .cm-line')[2].getBoundingClientRect().right");
    await clickPointWithMouse({ x: rightEdge - 4, y: lineEnd.y });
    assert.equal(await executeExpression<number>("document.getElementById('output').scrollTop"), 0);
});
