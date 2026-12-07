import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, send, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, setEditorSource } from "../../editorHelpers.ts";
import { getFindPanelSelector, openFindPanelFromSource, resetEditorForFindTest } from "./sourceFindHelpers.ts";

// Real key events: the find box reads its text when a key comes up.
async function sendKeysToFindField(text: string) {
    for (const character of text) {
        await send("Input.dispatchKeyEvent", { type: "keyDown", key: character, text: character });
        await send("Input.dispatchKeyEvent", { type: "keyUp", key: character });
    }
    await waitForTwoFrames();
}

// True when a drawer line with the word lies in the visible part of the drawer text.
async function isWordInVisibleDrawerText(word: string) {
    return executeExpression<boolean>(`(() => {
        const visible = document.querySelector('#code .cm-scroller').getBoundingClientRect();
        return [...document.querySelectorAll('#code .cm-line')].some((line) => {
            const rect = line.getBoundingClientRect();
            return line.textContent.includes('${word}') && rect.top >= visible.top - 1 && rect.bottom <= visible.bottom + 1;
        });
    })()`);
}

async function openFindPanelOnSourceWithManyBlocks() {
    await resetEditorForFindTest();
    const blocks: string[] = [];
    for (let blockNumber = 0; blockNumber < 150; blockNumber++) {
        blocks.push(`  B_${blockNumber}["Block ${blockNumber}"]`);
    }
    await setEditorSource(["flowchart TD", ...blocks, '  B_LOW["zebra"]', '  B_LOWER["yak"]'].join("\n"));
    await openFindPanelFromSource();
}

async function assertTypingInTheFindPanelScrollsTheDrawerToTheFirstMatchWithoutEnter() {
    await openFindPanelOnSourceWithManyBlocks();
    assert.equal(await isWordInVisibleDrawerText("zebra"), false);
    await sendKeysToFindField("zebra");
    assert.equal(await isWordInVisibleDrawerText("zebra"), true);
    assert.equal(await executeExpression("codeBox.value.slice(codeBox.selectionStart, codeBox.selectionEnd)"), "zebra");
    // Step: the focus stays in the find box.
    assert.equal(await executeExpression("document.activeElement.getAttribute('name')"), "search");
}

async function assertAChangedFindTextScrollsTheDrawerToTheFirstMatchOfTheNewText() {
    await openFindPanelOnSourceWithManyBlocks();
    await sendKeysToFindField("Block 3");
    await executeExpression(`document.querySelector('${getFindPanelSelector()} input[name=search]').select()`);
    await sendKeysToFindField("yak");
    assert.equal(await isWordInVisibleDrawerText("yak"), true);
}

function registerSourceFindScrollTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_typing_in_the_find_panel_scrolls_the_drawer_to_the_first_match_without_enter", assertTypingInTheFindPanelScrollsTheDrawerToTheFirstMatchWithoutEnter);
    test("test_a_changed_find_text_scrolls_the_drawer_to_the_first_match_of_the_new_text", assertAChangedFindTextScrollsTheDrawerToTheFirstMatchOfTheNewText);
}

describe("source find scroll", registerSourceFindScrollTests);
