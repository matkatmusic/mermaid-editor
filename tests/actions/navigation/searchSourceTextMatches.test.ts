import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, send, waitForRender } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { isNodeInMainView, searchState, resetSearchTestState } from "../../search-helpers.ts";

async function sendQueryToSearchBoxAndWaitForRender(query: string) {
    // Scenario: real keystrokes in the Search box, for a query whose last key starts a render.
    await executeExpression("(() => { const input = document.getElementById('searchInput'); input.focus(); input.select(); })()");
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
    for (const character of query.slice(0, -1))
        await send("Input.dispatchKeyEvent", { type: "char", text: character, key: character });
    const lastCharacter = query.slice(-1);
    function sendLastCharacter() {
        return send("Input.dispatchKeyEvent", { type: "char", text: lastCharacter, key: lastCharacter });
    }
    await executeAndWaitForRender(sendLastCharacter);
    await waitForRender();
}

async function triggerSearchButtonClick(id: string) {
    await executeExpression(`document.getElementById('${id}').click()`);
    // await waitMilliseconds(500);
}

async function assertSearchCountsEverySourceOccurrenceAsOneMatch() {
    // Scenario: Q_FIRST appears on its definition line and on three edge lines.
    await resetSearchTestState();
    // await sendQueryToSearchBox("q_first");
    await sendQueryToSearchBoxAndWaitForRender("q_first");
    assert.equal((await searchState()).counter, "1 / 4");
}

async function assertSearchMatchOnNodeDefinitionLineSelectsAndCentersNode() {
    // Scenario: the first "q_second" is on the definition line of Q_SECOND.
    await resetSearchTestState();
    // await sendQueryToSearchBox("q_second");
    await sendQueryToSearchBoxAndWaitForRender("q_second");
    assert.equal((await searchState()).selected, "Q_SECOND");
    assert.equal(await isNodeInMainView("Q_SECOND"), true);
}

async function assertSearchMatchInsideEdgeLineSelectsNodeContainingMatch() {
    // Scenario: the second "q_first" is inside the Q_FIRST part of an edge line, not the line's first node.
    await resetSearchTestState();
    // await sendQueryToSearchBox("q_first");
    await sendQueryToSearchBoxAndWaitForRender("q_first");
    await triggerSearchButtonClick("searchNextBtn");
    assert.equal((await searchState()).counter, "2 / 4");
    assert.equal((await searchState()).selected, "Q_FIRST");
}

async function assertSearchMatchOutsideEveryNodePartSelectsFirstNodeOfLine() {
    // Scenario: "-->" is in no node part, so the first "-->" line selects its first node, B_START.
    await resetSearchTestState();
    // await sendQueryToSearchBox("-->");
    await sendQueryToSearchBoxAndWaitForRender("-->");
    assert.equal((await searchState()).selected, "B_START");
}

function registerSearchSourceTextMatchTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_search_counts_every_source_occurrence_as_one_match", assertSearchCountsEverySourceOccurrenceAsOneMatch);
    test("test_search_match_on_a_node_definition_line_selects_and_centers_that_node", assertSearchMatchOnNodeDefinitionLineSelectsAndCentersNode);
    test("test_search_match_inside_an_edge_line_selects_the_node_the_match_is_inside", assertSearchMatchInsideEdgeLineSelectsNodeContainingMatch);
    test("test_search_match_outside_every_node_part_selects_the_first_node_of_the_line", assertSearchMatchOutsideEveryNodePartSelectsFirstNodeOfLine);
}

describe("search_source_text_matches", registerSearchSourceTextMatchTests);
