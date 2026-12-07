import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { getSearchFixtureSource } from "../../fixtures.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";

async function selectAllNodeText() {
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); })()");
}

async function moveCaretToEndOfNodeText() {
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.setSelectionRange(input.value.length, input.value.length); })()");
}

async function insertTextAndPressTab(text: string) {
    await send("Input.insertText", { text });
    await dispatchKeyPress(KeyName.Tab);
    await executeExpression("window.editorActionPromise");
}

async function readSourceLines(): Promise<string[]> {
    const source = await executeExpression<string>("codeBox.value");
    return source.split("\n");
}

function listMiddleNodeLines(lines: string[]): string {
    const middleNodeLines: string[] = [];
    for (const line of lines) {
        const isMiddleNodeLine = line.includes("B_MIDDLE[");
        if (isMiddleNodeLine)
            middleNodeLines.push(line);
    }
    return middleNodeLines.join("|");
}

async function assertSourceHoldsLine(expectedLine: string) {
    const lines = await readSourceLines();
    const holdsLine = lines.includes(expectedLine);
    assert.ok(holdsLine, listMiddleNodeLines(lines));
}

async function assertFirstEditShowsQuote() {
    await assertSourceHoldsLine('  B_MIDDLE["Say #quot;hi#quot;"]');
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), 'Say "hi"');
    const diagramText = await executeExpression<string>("document.querySelector('#diagram [id*=\"flowchart-B_MIDDLE-\"]').textContent");
    assert.ok(diagramText.includes('Say "hi"'));
}

async function assertTypedQuoteIsWrittenAsQuotEntity() {
    // Scenario: type Say "hi" in Node text, press Tab; the source holds #quot;, the box and diagram show ".
    await resetEditorFixture();
    await setEditorSource(getSearchFixtureSource());
    await dispatchMouseClickOnNode("B_MIDDLE");
    await selectAllNodeText();
    await insertTextAndPressTab('Say "hi"');
    await assertFirstEditShowsQuote();
    // Step: a second edit of the same node must not double the entity.
    await moveCaretToEndOfNodeText();
    await insertTextAndPressTab(" now");
    await assertSourceHoldsLine('  B_MIDDLE["Say #quot;hi#quot; now"]');
}

async function assertOtherNodeKeepsQuotEntities() {
    // Scenario: another node already holds #quot; in the file; editing B_MIDDLE leaves that line as it is.
    await resetEditorFixture();
    await setEditorSource(getSearchFixtureSource().replace('  B_START["Start"]', '  B_START["Say #quot;go#quot;"]'));
    await dispatchMouseClickOnNode("B_MIDDLE");
    await selectAllNodeText();
    await insertTextAndPressTab("Halfway");
    await assertSourceHoldsLine('  B_START["Say #quot;go#quot;"]');
}

function registerNodeTextQuotTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_real_tab_writes_a_typed_double_quote_as_a_quot_entity_and_the_box_and_diagram_show_the_quote", assertTypedQuoteIsWrittenAsQuotEntity);
    test("test_real_tab_leaves_other_nodes_with_quot_entities_as_they_are", assertOtherNodeKeepsQuotEntities);
}

describe("node text real tab quot", registerNodeTextQuotTests);
