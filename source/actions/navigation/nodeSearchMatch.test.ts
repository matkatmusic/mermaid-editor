import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForRender } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

async function test_search_match_in_a_comment_line_shows_the_comment_reason(): Promise<void> {
    // Scenario: the only match is in a comment line, so no block can take the match.
    await resetEditorFixture();
    await setEditorSource(["flowchart TD", '  B_ONE["Apple one"]', "  %% grape", ""].join("\n"));
    await waitForRender();
    // Action: type the word of the comment in the search box.
    await executeExpression("searchInput.value = 'grape'; searchInput.dispatchEvent(new Event('input'))");
    // Check: the popup tells why the match is not in the diagram.
    assert.equal(await executeExpression("document.getElementById('notInDiagramPopup').textContent"), "not in diagram: comment");
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_search_match_in_a_comment_line_shows_the_comment_reason", test_search_match_in_a_comment_line_shows_the_comment_reason);
}

if (import.meta.main) {
    main();
}
