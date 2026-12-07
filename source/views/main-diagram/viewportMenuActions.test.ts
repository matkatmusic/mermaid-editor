import "../../../tests/replacePageElements.ts";
import { test } from "node:test";
import assert from "node:assert/strict";

async function executeAddStandaloneBlockInViewRunsTheBlockActionWhenTheViewAllowsEdits() {
    // Loaded here: a static import links the page elements before the first file replaces them.
    const { addStandaloneBlockInView } = await import("./viewportMenuActions.ts");
    // const { state } = await import("../../app/state.ts");
    const { getState } = await import("../../app/state.ts");
    const state = getState();
    // Scenario: addStandaloneBlockInView queues the add-block action when no route filter refuses.
    let callCount = 0;
    async function addBlock() {
        callCount += 1;
    }
    // Step: run the function, then wait for the editor action queue to finish.
    addStandaloneBlockInView(addBlock);
    await state.editorActionPromise;
    // Step: the stand-in action ran once.
    assert.equal(callCount, 1);
}

test("test_addStandaloneBlockInView_runs_the_block_action_when_the_view_allows_edits", executeAddStandaloneBlockInViewRunsTheBlockActionWhenTheViewAllowsEdits);
