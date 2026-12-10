import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../tests/browserHarness.ts";
import { executeExpression } from "../../tests/cdp.ts";

async function assert_the_loaded_page_has_the_listener_that_closes_the_keys_popup_on_escape(): Promise<void> {
    // Scenario: only the page listener registration makes Escape close the Keys popup.
    await executeExpression("document.getElementById('keysMenu').open = true");
    await executeExpression("window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))");
    assert.equal(await executeExpression("document.getElementById('keysMenu').open"), false);
}

function main(): void {
    registerBrowserHooks(import.meta.url);
    test("test_the_loaded_page_has_the_listener_that_closes_the_keys_popup_on_escape", assert_the_loaded_page_has_the_listener_that_closes_the_keys_popup_on_escape);
}

if (import.meta.main) {
    main();
}
