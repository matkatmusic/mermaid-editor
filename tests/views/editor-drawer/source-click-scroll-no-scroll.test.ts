import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickAtPoint, findLineNumberPoint, findTextPoint, loadChainScrolledToTop } from "./source-click-scroll-helpers.ts";

async function assertClickOnABlockNameDoesNotSelectTheBlock() {
    await loadChainScrolledToTop();
    await dispatchMouseClickAtPoint(await findTextPoint(2, "B_30"));
    // Step: no block of the diagram carries the selection mark.
    assert.equal(await executeExpression<number>("document.querySelectorAll('#diagram .editor-selected').length"), 0);
}

async function assertClickOnBlockTextDoesNotScrollTheDiagram() {
    await loadChainScrolledToTop();
    // Step: "Last" is the text of a block, not a block name.
    await dispatchMouseClickAtPoint(await findTextPoint(2, "Last"));
    assert.equal(await executeExpression<number>("document.getElementById('output').scrollTop"), 0);
}

async function assertClickOnALineNumberWithTwoBlockNamesDoesNotScrollTheDiagram() {
    // Scenario: line 31 is "B_29 --> B_30", and both blocks are below the diagram view.
    await loadChainScrolledToTop();
    await dispatchMouseClickAtPoint(await findLineNumberPoint(31));
    assert.equal(await executeExpression<number>("document.getElementById('output').scrollTop"), 0);
}

async function assertDragThatSelectsTextOnABlockNameDoesNotScrollTheDiagram() {
    await loadChainScrolledToTop();
    const middle = await findTextPoint(2, "B_30");
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: middle.x - 12, y: middle.y, button: "left", buttons: 1, clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: middle.x + 12, y: middle.y, button: "left", buttons: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: middle.x + 12, y: middle.y, button: "left", clickCount: 1 });
    await waitForTwoFrames();
    // Step: the drag selected text.
    assert.ok(await executeExpression<boolean>("codeBox.selectionEnd > codeBox.selectionStart"));
    assert.equal(await executeExpression<number>("document.getElementById('output').scrollTop"), 0);
}

async function assertClickAfterTheEndOfALineDoesNotScrollTheDiagram() {
    // Scenario: the last line ends with a block name, and the click is on the empty space after it.
    await loadChainScrolledToTop();
    const lineEnd = await findTextPoint(3, "B_2");
    const rightEdge = await executeExpression<number>("document.querySelectorAll('#code .cm-line')[2].getBoundingClientRect().right");
    await dispatchMouseClickAtPoint({ x: rightEdge - 4, y: lineEnd.y });
    assert.equal(await executeExpression<number>("document.getElementById('output').scrollTop"), 0);
}

function registerSourceClickScrollNoScrollTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_click_on_a_block_name_does_not_select_the_block", assertClickOnABlockNameDoesNotSelectTheBlock);
    test("test_click_on_block_text_does_not_scroll_the_diagram", assertClickOnBlockTextDoesNotScrollTheDiagram);
    test("test_click_on_a_line_number_with_two_block_names_does_not_scroll_the_diagram", assertClickOnALineNumberWithTwoBlockNamesDoesNotScrollTheDiagram);
    test("test_drag_that_selects_text_on_a_block_name_does_not_scroll_the_diagram", assertDragThatSelectsTextOnABlockNameDoesNotScrollTheDiagram);
    test("test_click_after_the_end_of_a_line_does_not_scroll_the_diagram", assertClickAfterTheEndOfALineDoesNotScrollTheDiagram);
}

describe("source click scroll no scroll", registerSourceClickScrollNoScrollTests);
