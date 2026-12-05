import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitMilliseconds } from "../../cdp.ts";

async function assertNewSaveMessageStaysWhenOlderSameMessageTimerEnds() {
    // Step: a first save shows its message, which has a 2000 ms timer.
    await executeExpression("document.getElementById('saveBtn').click()");
    await waitForExpression("document.getElementById('status').textContent === 'Saved accountability.mmd'");
    // Step: 1500 ms later, a second save shows the same message again.
    await waitMilliseconds(1500);
    await executeExpression("document.getElementById('status').textContent = ''; document.getElementById('saveBtn').click()");
    await waitForExpression("document.getElementById('status').textContent === 'Saved accountability.mmd'");
    // Step: after the first timer ends, the second message still shows.
    await waitMilliseconds(900);
    assert.equal(await executeExpression("document.getElementById('status').textContent"), "Saved accountability.mmd");
}

function registerStatusMessageTimerTests() {
    registerBrowserHooks(import.meta.url);
    test("test_a_new_save_message_stays_when_the_timer_of_an_older_same_message_ends", assertNewSaveMessageStaysWhenOlderSameMessageTimerEnds);
}

describe("status message timer", registerStatusMessageTimerTests);
