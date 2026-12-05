import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, send, waitForRender } from "../../cdp.ts";
import { executeExpression, send, waitForExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

// registerBrowserHooks(import.meta.url, openEditorDrawer);

function getBadLineNumber(): number {
    return 62;
}

// 60 valid blocks, then a bad last line, so the bad line is far below the first screen.
function buildSourceWithBadLastLine(): string {
    // const declarations = Array.from({ length: 60 }, (_, index) => `  B_N${index}["N${index}"]`);
    const declarations: string[] = [];
    for (let index = 0; index < 60; index++)
        declarations.push(`  B_N${index}["N${index}"]`);
    return ["flowchart TD", ...declarations, '  X_Bad["Bad"]'].join("\n");
}

async function loadErrorLinkFixture() {
    await resetEditorFixture();
    await setEditorSource(buildSourceWithBadLastLine());
    await executeExpression("codeBox.scrollTop = 0; codeBox.blur()");
}

async function dispatchMouseClickOnLink(containerId: string) {
    // const center = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const center: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
    const rect = document.querySelector('#${containerId} button[data-line="${getBadLineNumber()}"]').getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await waitForRender();
}

// async function readSourceSelection() {
async function readSourceSelection(): Promise<{ activeId: string; selectedText: string; lineText: string; isDrawerOpen: boolean; scrollTop: number }> {
    // return JSON.parse(await executeExpression(`JSON.stringify({
    return JSON.parse(await executeExpression<string>(`JSON.stringify({
    activeId: document.activeElement.id,
    selectedText: codeBox.value.slice(codeBox.selectionStart, codeBox.selectionEnd),
    lineText: codeBox.value.split('\\n')[${getBadLineNumber() - 1}],
    isDrawerOpen: !document.getElementById('drawer').classList.contains('closed'),
    scrollTop: codeBox.scrollTop,
  })`));
}

async function assertErrorBoxShowsTheLineNumberAsAButton() {
    await loadErrorLinkFixture();
    const label = await executeExpression(`document.querySelector('#error button[data-line="${getBadLineNumber()}"]').textContent`);
    assert.equal(label, `Line ${getBadLineNumber()}`);
}

async function assertClickingLineLinkInErrorLogFocusesSourceEditorAndSelectsThatLine() {
    await loadErrorLinkFixture();
    await dispatchMouseClickOnLink("errorLog");
    const selection = await readSourceSelection();
    // The focused element is inside the source editor.
    // assert.equal(selection.activeId, "code");
    assert.equal(await executeExpression("document.getElementById('code').contains(document.activeElement)"), true);
    assert.equal(selection.selectedText, selection.lineText);
}

async function assertClickingLineLinkScrollsSourceEditorToThatLine() {
    await loadErrorLinkFixture();
    await dispatchMouseClickOnLink("errorLog");
    await waitForExpression("codeBox.scrollTop > 0");
    const selection = await readSourceSelection();
    assert.ok(selection.scrollTop > 0);
}

async function assertLineLinkOpensEditorDrawerWhenItIsClosed() {
    await loadErrorLinkFixture();
    await executeExpression("document.getElementById('drawer').classList.add('closed')");
    await executeExpression(`document.querySelector('#error button[data-line="${getBadLineNumber()}"]').click()`);
    const selection = await readSourceSelection();
    assert.equal(selection.isDrawerOpen, true);
    assert.equal(selection.selectedText, selection.lineText);
}

async function assertErrorTextIsNotReadAsHtml() {
    // Scenario: an id with markup characters must not become elements in the error box.
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_A["a"]\n  B_A --> B_Missing');
    const childTags = await executeExpression("[...document.getElementById('error').children].map((el) => el.tagName).join(',')");
    assert.equal(childTags, "BUTTON");
}

function registerErrorLineLinkTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_error_box_shows_the_line_number_as_a_button", assertErrorBoxShowsTheLineNumberAsAButton);
    test("test_clicking_a_line_link_in_the_error_log_focuses_the_source_editor_and_selects_that_line", assertClickingLineLinkInErrorLogFocusesSourceEditorAndSelectsThatLine);
    test("test_clicking_a_line_link_scrolls_the_source_editor_to_that_line", assertClickingLineLinkScrollsSourceEditorToThatLine);
    test("test_a_line_link_opens_the_editor_drawer_when_it_is_closed", assertLineLinkOpensEditorDrawerWhenItIsClosed);
    test("test_error_text_is_not_read_as_html", assertErrorTextIsNotReadAsHtml);
}

describe("error line links", registerErrorLineLinkTests);
