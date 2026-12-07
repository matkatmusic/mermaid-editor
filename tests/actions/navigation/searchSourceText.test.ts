import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, send, waitForRender, waitMilliseconds } from "../../cdp.ts";
// import { executeAndWaitForRender, executeExpression, send, waitForRender } from "../../cdp.ts";
import { executeAndWaitForRender, executeExpression, send, waitForExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getSearchFixtureSource } from "../../fixtures.ts";
import { searchState, resetSearchTestState } from "../../search-helpers.ts";

function getBrokenSource(): string {
    return getSearchFixtureSource() + "\n  Q_UNDECLARED --> B_START";
}

async function sendQueryToSearchBox(query: string) {
    // Scenario: real keystrokes in the Search box, one key at a time.
    await executeExpression("(() => { const input = document.getElementById('searchInput'); input.focus(); input.select(); })()");
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
    for (const character of query)
        await send("Input.dispatchKeyEvent", { type: "char", text: character, key: character });
    // await waitMilliseconds(500);
    await waitForRender();
}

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

async function readSourceSelection(): Promise<{ start: number; end: number; text: string }> {
    // return executeExpression("JSON.stringify({ start: codeBox.selectionStart, end: codeBox.selectionEnd, text: codeBox.value.slice(codeBox.selectionStart, codeBox.selectionEnd) })").then(JSON.parse);
    return executeExpression<string>("JSON.stringify({ start: codeBox.selectionStart, end: codeBox.selectionEnd, text: codeBox.value.slice(codeBox.selectionStart, codeBox.selectionEnd) })").then(JSON.parse);
}

async function listMatchStarts(source: string, query: string): Promise<number[]> {
    const starts: number[] = [];
    let from = source.toLowerCase().indexOf(query.toLowerCase());
    while (from !== -1) {
        starts.push(from);
        from = source.toLowerCase().indexOf(query.toLowerCase(), from + query.length);
    }
    return starts;
}

async function installBrokenSourceAndErrorCapture() {
    await executeExpression(`window.capturedErrors = []; window.addEventListener('error', (event) => window.capturedErrors.push(String(event.message))); window.addEventListener('unhandledrejection', (event) => window.capturedErrors.push('rejection: ' + String(event.reason && event.reason.message || event.reason))); codeBox.value = ${JSON.stringify(getBrokenSource())};`);
}

async function assertFirstMatchIsSelectedInSource(starts: number[]) {
    // Step: the counter counts source occurrences and the first one is selected in the source editor.
    assert.equal((await searchState()).counter, "1 / 2");
    assert.deepEqual(await readSourceSelection(), { start: starts[0], end: starts[0] + "decision".length, text: "decision" });
}

async function assertSearchBoxKeepsFocus() {
    // Step: the cursor stays in the Search box.
    assert.equal(await executeExpression("document.activeElement.id"), "searchInput");
}

async function assertNextAndPreviousWrapThroughMatches(starts: number[]) {
    // Step: next goes to the second occurrence, next again wraps to the first, previous wraps to the second.
    await triggerSearchButtonClick("searchNextBtn");
    assert.equal((await readSourceSelection()).start, starts[1]);
    assert.equal((await searchState()).counter, "2 / 2");
    await triggerSearchButtonClick("searchNextBtn");
    assert.equal((await readSourceSelection()).start, starts[0]);
    await triggerSearchButtonClick("searchPreviousBtn");
    assert.equal((await readSourceSelection()).start, starts[1]);
}

async function assertNoErrorsWereCaptured() {
    // assert.deepEqual(await executeExpression("JSON.stringify(window.capturedErrors)").then(JSON.parse), []);
    // assert.deepEqual(await executeExpression<string>("JSON.stringify(window.capturedErrors)").then(JSON.parse), []);
    const capturedErrorsJson = await executeExpression<string>("JSON.stringify(window.capturedErrors)");
    const capturedErrors = JSON.parse(capturedErrorsJson) as string[];
    assert.deepEqual(capturedErrors, []);
}

async function assertSearchWorksInSourceTextWhenDiagramHasParseError() {
    // Scenario: the source has an undeclared node, so getEditorGraph() throws; the search still finds, steps and wraps.
    await resetSearchTestState();
    await installBrokenSourceAndErrorCapture();
    const starts = await listMatchStarts(getBrokenSource(), "decision");
    assert.equal(starts.length, 2);
    await sendQueryToSearchBox("decision");
    await assertFirstMatchIsSelectedInSource(starts);
    await assertSearchBoxKeepsFocus();
    await assertNextAndPreviousWrapThroughMatches(starts);
    // Step: the clear button empties the box.
    await triggerSearchButtonClick("searchClearBtn");
    assert.equal((await searchState()).value, "");
    await assertNoErrorsWereCaptured();
}

async function assertSearchOpensClosedDrawerToShowMatch() {
    // Scenario: the drawer is closed; typing a query opens it.
    await resetSearchTestState();
    await executeExpression("document.getElementById('drawer').classList.contains('closed') || document.getElementById('drawerToggle').click()");
    assert.equal(await executeExpression("document.getElementById('drawer').classList.contains('closed')"), true);
    // await sendQueryToSearchBox("middle");
    await sendQueryToSearchBoxAndWaitForRender("middle");
    assert.equal(await executeExpression("document.getElementById('drawer').classList.contains('closed')"), false);
}

async function assertSearchScrollsSourceEditorToMatchFarDown() {
    // Scenario: the only match is 200 lines down, so the source editor scrolls to it.
    await resetSearchTestState();
    let fillerLines = "";
    for (let index = 0; index < 200; index++) {
        if (index > 0)
            fillerLines += "\n";
        fillerLines += `%% filler ${index}`;
    }
    await executeExpression(`codeBox.value = ${JSON.stringify(getSearchFixtureSource() + "\n" + fillerLines + "\n%% zebra")}; codeBox.scrollTop = 0;`);
    await sendQueryToSearchBox("zebra");
    assert.equal((await searchState()).counter, "1 / 1");
    await waitForExpression("codeBox.scrollTop > 0");
    assert.ok(await executeExpression("codeBox.scrollTop > 0"));
}

function registerSearchSourceTextTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_search_works_in_the_source_text_when_the_diagram_has_a_parse_error", assertSearchWorksInSourceTextWhenDiagramHasParseError);
    test("test_search_opens_the_closed_drawer_to_show_the_match", assertSearchOpensClosedDrawerToShowMatch);
    test("test_search_scrolls_the_source_editor_to_a_match_far_down", assertSearchScrollsSourceEditorToMatchFarDown);
}

describe("search_source_text", registerSearchSourceTextTests);
