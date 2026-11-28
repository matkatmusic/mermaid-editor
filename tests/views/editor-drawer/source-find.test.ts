import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../editor-helpers.ts";
import { KeyName, Modifier, pressKey } from "../../real-input.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const TWO_BLOCKS = 'flowchart TD\n  B_A["Old label"]\n  B_B["B"]\n  B_A --> B_B';
const FIND_PANEL = "#code .cm-panel.cm-search";

// The page lives across tests, so close the find box and forget the block of an earlier test.
async function startFindTest() {
    await resetEditorFixture();
    await setEditorSource(TWO_BLOCKS);
    await executeExpression(`document.querySelector('${FIND_PANEL} button[name=close]')?.click()`);
    await selectEditorNode(null);
}

async function focusSourceStart() {
    await executeExpression("codeBox.focus(); codeBox.setSelectionRange(0, 0)");
}

async function openFindPanelFromSource() {
    await focusSourceStart();
    await pressKey(KeyName.F, Modifier.Meta);
    await waitForTwoFrames();
}

async function countFindPanels() {
    return executeExpression<number>(`document.querySelectorAll('${FIND_PANEL}').length`);
}

// The find box keeps a typed text when the field reports a change, which it does when the focus leaves it.
async function typeInFindField(fieldName: string, text: string) {
    await executeExpression(`document.querySelector('${FIND_PANEL} input[name=${fieldName}]').select()`);
    await send("Input.insertText", { text });
    await executeExpression("document.activeElement.blur()");
}

async function setDarkMode(isDark: boolean) {
    await executeExpression(`(() => { const toggle = document.getElementById('darkModeToggle'); toggle.checked = ${isDark}; toggle.dispatchEvent(new Event('change')); })()`);
}

async function readVariableColor(variableName: string) {
    return executeExpression<string>(`(() => {
        const probe = document.body.appendChild(document.createElement('span'));
        probe.style.color = 'var(${variableName})';
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    })()`);
}

async function readShownStyle(selector: string, propertyName: string) {
    return executeExpression<string>(`getComputedStyle(document.querySelector('${selector}')).${propertyName}`);
}

async function assertFindPanelHasPageColors() {
    const background = await readVariableColor("--bg");
    const lightBackground = await readVariableColor("--bg-light");
    const text = await readVariableColor("--text");
    const line = await readVariableColor("--line");
    assert.equal(await readShownStyle("#code .cm-panels", "backgroundColor"), lightBackground);
    assert.equal(await readShownStyle(`${FIND_PANEL} input[name=search]`, "backgroundColor"), background);
    assert.equal(await readShownStyle(`${FIND_PANEL} input[name=search]`, "color"), text);
    assert.equal(await readShownStyle(`${FIND_PANEL} button[name=replaceAll]`, "backgroundColor"), lightBackground);
    assert.equal(await readShownStyle(`${FIND_PANEL} button[name=replaceAll]`, "color"), text);
    assert.equal(await readShownStyle(`${FIND_PANEL} button[name=replaceAll]`, "borderTopColor"), line);
    // Step: the close button is plain: no background and no border.
    assert.equal(await readShownStyle(`${FIND_PANEL} button[name=close]`, "backgroundColor"), "rgba(0, 0, 0, 0)");
    assert.equal(await readShownStyle(`${FIND_PANEL} button[name=close]`, "borderTopStyle"), "none");
    assert.equal(await readShownStyle(`${FIND_PANEL} button[name=close]`, "color"), text);
}

test("test_command_f_in_the_source_editor_opens_the_find_panel", async () => {
    // Scenario: Cmd-F with the cursor in the drawer opens only the drawer find box.
    await startFindTest();
    await openFindPanelFromSource();
    assert.equal(await countFindPanels(), 1);
    assert.equal(await executeExpression(`document.activeElement === document.querySelector('${FIND_PANEL} input[name=search]')`), true);
});

test("test_command_f_outside_the_source_editor_focuses_the_header_search_box", async () => {
    // Scenario: Cmd-F in every other place goes to the search box of the page header.
    await startFindTest();
    await executeExpression("document.activeElement.blur()");
    await pressKey(KeyName.F, Modifier.Meta);
    assert.equal(await executeExpression("document.activeElement.id"), "searchInput");
    assert.equal(await countFindPanels(), 0);
});

test("test_replace_all_in_the_find_panel_changes_the_source_and_redraws_the_diagram", async () => {
    // Scenario: a replace in the find box is a text change of the user.
    await startFindTest();
    await openFindPanelFromSource();
    await typeInFindField("search", "Old label");
    await typeInFindField("replace", "New label");
    await executeExpression(`document.querySelector('${FIND_PANEL} button[name=replaceAll]').click()`);
    assert.equal(await executeExpression("codeBox.value.includes('New label') && !codeBox.value.includes('Old label')"), true);
    await waitForExpression("document.querySelector('#diagram').textContent.includes('New label')");
});

test("test_escape_in_the_find_panel_closes_only_the_panel", async () => {
    // Scenario: the first Escape closes the find box and keeps the selected block.
    await startFindTest();
    await dispatchNodeClick("B_A");
    await openFindPanelFromSource();
    await pressKey(KeyName.Escape);
    assert.equal(await countFindPanels(), 0);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_A");
});

test("test_second_escape_after_the_find_panel_closes_clears_the_selected_block", async () => {
    // Scenario: with the find box closed, the next Escape clears the selected block.
    await startFindTest();
    await dispatchNodeClick("B_A");
    await openFindPanelFromSource();
    await pressKey(KeyName.Escape);
    assert.equal(await countFindPanels(), 0);
    await pressKey(KeyName.Escape);
    assert.equal(await executeExpression("selectedEditorNodeId"), null);
});

test("test_second_escape_clears_the_selected_block_when_a_found_match_is_selected", async () => {
    // Scenario: 2 presses of Escape are enough after a find with a match.
    await startFindTest();
    await dispatchNodeClick("B_A");
    await openFindPanelFromSource();
    await typeInFindField("search", "Old label");
    await executeExpression(`document.querySelector('${FIND_PANEL} input[name=search]').select()`);
    await pressKey(KeyName.Enter);
    // Step: the editor holds the found match as its text selection.
    assert.equal(await executeExpression("codeBox.value.slice(codeBox.selectionStart, codeBox.selectionEnd)"), "Old label");
    // Step: the first Escape closes the find box and keeps the selected block.
    await pressKey(KeyName.Escape);
    assert.equal(await countFindPanels(), 0);
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_A");
    // Step: the second Escape clears the selected block.
    await pressKey(KeyName.Escape);
    assert.equal(await executeExpression("selectedEditorNodeId"), null);
});

test("test_find_box_colors_follow_light_and_dark_mode", async () => {
    // Scenario: the find box has the page colors in both modes.
    await startFindTest();
    await openFindPanelFromSource();
    // Step: dark mode.
    await setDarkMode(true);
    await assertFindPanelHasPageColors();
    // Step: light mode.
    await setDarkMode(false);
    await assertFindPanelHasPageColors();
    await setDarkMode(true);
});
