import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";
import { installDefaultPreventedKeydownRecorder,initShortcutTest, getThreeBlocksSource } from "./key-shortcuts-helpers.ts";

async function assertCmdEqualZoomsInLikePlusButton() {
    await initShortcutTest(getThreeBlocksSource());
    const zoomBefore: number = await executeExpression("mainZoomPercent");
    await dispatchKeyPress(KeyName.Equal, Modifier.Meta);
    assert.equal(await executeExpression("mainZoomPercent"), zoomBefore + 10);
}

async function assertCmdPlusZoomsInLikePlusButton() {
    await initShortcutTest(getThreeBlocksSource());
    const zoomBefore: number = await executeExpression("mainZoomPercent");
    await dispatchKeyPress(KeyName.Plus, Modifier.Meta | Modifier.Shift);
    assert.equal(await executeExpression("mainZoomPercent"), zoomBefore + 10);
}

async function assertCmdMinusZoomsOutLikeMinusButton() {
    await initShortcutTest(getThreeBlocksSource());
    const zoomBefore: number = await executeExpression("mainZoomPercent");
    await dispatchKeyPress(KeyName.Minus, Modifier.Meta);
    assert.equal(await executeExpression("mainZoomPercent"), zoomBefore - 10);
}

async function assertCmdMinusBlocksBrowserPageZoom() {
    await initShortcutTest(getThreeBlocksSource());
    await installDefaultPreventedKeydownRecorder();
    await dispatchKeyPress(KeyName.Minus, Modifier.Meta);
    assert.deepEqual(await executeExpression("window.defaultPreventedKeys"), [true]);
}

function registerZoomShortcutTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    // Task 55
    test("test_cmd_equal_zooms_in_like_the_plus_button", assertCmdEqualZoomsInLikePlusButton);
    test("test_cmd_plus_zooms_in_like_the_plus_button", assertCmdPlusZoomsInLikePlusButton);
    test("test_cmd_minus_zooms_out_like_the_minus_button", assertCmdMinusZoomsOutLikeMinusButton);
    test("test_cmd_minus_blocks_the_browser_page_zoom", assertCmdMinusBlocksBrowserPageZoom);
}

describe("zoom key shortcuts", registerZoomShortcutTests);
