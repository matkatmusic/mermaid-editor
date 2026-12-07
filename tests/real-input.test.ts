import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "./browser-harness.ts";
import { executeExpression } from "./cdp.ts";
import { getNodeIds, openEditorDrawer, resetEditorFixture } from "./editor-helpers.ts";
import { KeyName, Modifier, dispatchMouseClickOnNode, getHighlightedNodeIds, dispatchKeyPress, dispatchShiftEnterKeyPress } from "./real-input.ts";

async function installKeydownRecorder() {
    await executeExpression("window.keydownEvents = []; document.addEventListener('keydown', (event) => window.keydownEvents.push({ key: event.key, code: event.code, shiftKey: event.shiftKey, ctrlKey: event.ctrlKey }), true); true");
}

async function assertPressKeySendsKeyNameCodeAndModifier() {
    // Step: the page records each keydown, then the test presses Control and Z.
    await resetEditorFixture();
    await installKeydownRecorder();
    await dispatchKeyPress(KeyName.Z, Modifier.Control);
    // Step: the page saw a keydown with key z, code KeyZ and the Control key held.
    const keydownEvents = await executeExpression<{ key: string; code: string; ctrlKey: boolean }[]>("window.keydownEvents");
    const lastEvent = keydownEvents[keydownEvents.length - 1];
    assert.equal(lastEvent.key, "z");
    assert.equal(lastEvent.code, "KeyZ");
    assert.equal(lastEvent.ctrlKey, true);
}

async function assertPressShiftEnterSendsEnterWithShiftHeld() {
    // Step: the page records each keydown, then the test presses Shift and Enter.
    await resetEditorFixture();
    await installKeydownRecorder();
    await dispatchShiftEnterKeyPress();
    // Step: the page saw a keydown with key Enter and the Shift key held.
    const keydownEvents = await executeExpression<{ key: string; shiftKey: boolean }[]>("window.keydownEvents");
    const lastEvent = keydownEvents[keydownEvents.length - 1];
    assert.equal(lastEvent.key, "Enter");
    assert.equal(lastEvent.shiftKey, true);
}

async function assertClickNodeWithMouseHighlightsTheNode() {
    // Step: the editor shows its fixture.
    // A load selects the first start block, so pick an unhighlighted node.
    await resetEditorFixture();
    const nodeIds = await getNodeIds();
    const highlightedBefore = await getHighlightedNodeIds();
    const unhighlightedNodeIds: string[] = [];
    for (const candidateId of nodeIds) {
        const isHighlighted = highlightedBefore.includes(candidateId);
        if (!isHighlighted) {
            unhighlightedNodeIds.push(candidateId);
        }
    }
    const nodeId = unhighlightedNodeIds[0];
    // Step: the mouse clicks the first node, so that node is the only highlighted node.
    await dispatchMouseClickOnNode(nodeId);
    assert.deepEqual(await getHighlightedNodeIds(), [nodeId]);
}

function registerRealInputTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_dispatchKeyPress_sends_the_key_name_code_and_modifier_to_the_page", assertPressKeySendsKeyNameCodeAndModifier);
    test("test_pressShiftEnter_sends_enter_with_shift_held_to_the_page", assertPressShiftEnterSendsEnterWithShiftHeld);
    test("test_dispatchMouseClickOnNode_clicks_the_node_so_the_node_is_highlighted", assertClickNodeWithMouseHighlightsTheNode);
}

describe("real input", registerRealInputTests);
