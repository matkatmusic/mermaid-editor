import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, send, waitForEditorAction, waitForExpression } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";
import { SEARCH_FIXTURE } from "../../../tests/fixtures.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

async function clickViewportMenuAction(action: string) {
    // Scenario: right click empty space in the viewport, then click one menu choice.
    const point: { x: number; y: number } = JSON.parse(await executeExpression(`JSON.stringify((() => {
        const rect = document.getElementById('output').getBoundingClientRect();
        return { x: rect.left + 30, y: rect.top + 30 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "right", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "right", clickCount: 1 });
    await waitForExpression(`!document.getElementById('viewportMenu').hidden`);
    await executeExpression(`document.querySelector('[data-menu-action="${action}"]').click()`);
    await waitForEditorAction();
}

test("test_add_standalone_static_block_adds_a_new_block_with_no_edges_and_selects_it", async () => {
    // Scenario: the static block menu choice adds a block that no arrow touches, and selects it.
    await resetEditorFixture();
    await setEditorSource(SEARCH_FIXTURE);
    // choose Add Static Block from the viewport menu.
    await clickViewportMenuAction("add-standalone-static");
    // the source has the new block and no arrow touches it.
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes('B_NEW_1["New static block"]'));
    assert.equal(source.includes("--> B_NEW_1"), false);
    assert.equal(source.includes("B_NEW_1 -->"), false);
    // the new block is selected and the Node Text input has the focus.
    assert.equal(await executeExpression("document.getElementById('selectedNode').textContent"), "B_NEW_1");
    assert.equal(await executeExpression("document.activeElement.id"), "nodeTextInput");
});

test("test_add_standalone_decision_block_adds_a_question_with_yes_and_no_choices_and_selects_it", async () => {
    // Scenario: the decision block menu choice adds a question with Yes and No choices, and selects the question.
    await resetEditorFixture();
    await setEditorSource(SEARCH_FIXTURE);
    // choose Add Decision Block from the viewport menu.
    await clickViewportMenuAction("add-standalone-decision");
    // the source has the question, its two choices, and the two arrows out of the question.
    const source = await executeExpression<string>("codeBox.value");
    assert.ok(source.includes('Q_NEW_1{{"New Decision"}}'));
    assert.ok(source.includes('Q_CHOICE_NEW_1_Y["Yes"]'));
    assert.ok(source.includes('Q_CHOICE_NEW_1_N["No"]'));
    assert.ok(source.includes("Q_NEW_1 --> Q_CHOICE_NEW_1_Y"));
    assert.ok(source.includes("Q_NEW_1 --> Q_CHOICE_NEW_1_N"));
    // no arrow goes into the question.
    assert.equal(source.includes("--> Q_NEW_1\n"), false);
    // the question is selected and the Node Text input has the focus.
    assert.equal(await executeExpression("document.getElementById('selectedNode').textContent"), "Q_NEW_1");
    assert.equal(await executeExpression("document.activeElement.id"), "nodeTextInput");
});
