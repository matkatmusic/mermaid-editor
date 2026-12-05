import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression } from "../../cdp.ts";

interface Box { left: number; right: number; top: number; bottom: number; width: number }

async function loadDiagramFileInWideWindow() {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForExpression("document.getElementById('currentFileName').title.endsWith('/accountability.mmd')");
}

async function measureBox(elementId: string): Promise<Box> {
    return JSON.parse(await executeExpression<string>(`JSON.stringify(document.getElementById('${elementId}').getBoundingClientRect())`)) as Box;
}

async function assertClipboardButtonShowsDirectlyToTheRightOfTheLoadedFileName() {
    await loadDiagramFileInWideWindow();
    const name = await measureBox("currentFileName");
    const button = await measureBox("copyFilePathBtn");
    assert.equal(await executeExpression("document.getElementById('copyFilePathBtn').textContent.trim()"), "📋");
    assert.ok(button.width > 0);
    const buttonStartsAfterNameEnds = button.left >= name.right;
    const buttonIsWithinSixteenPixelsOfName = button.left - name.right <= 16;
    assert.ok(buttonStartsAfterNameEnds && buttonIsWithinSixteenPixelsOfName, `gap: ${button.left - name.right}px`);
    const buttonTopIsAboveNameBottom = button.top < name.bottom;
    const buttonBottomIsBelowNameTop = button.bottom > name.top;
    assert.ok(buttonTopIsAboveNameBottom && buttonBottomIsBelowNameTop);
}

async function assertMouseClickOnClipboardButtonCopiesTheFullFilePathOnly() {
    await loadDiagramFileInWideWindow();
    const fullPath = await executeExpression<string>("document.getElementById('currentFileName').title");
    assert.ok(fullPath.startsWith("/"));
    await executeExpression("window.copied = []; navigator.clipboard.writeText = async (text) => { window.copied.push(text); };");
    const button = await measureBox("copyFilePathBtn");
    const point = { x: button.left + button.width / 2, y: (button.top + button.bottom) / 2, button: "left", clickCount: 1 };
    await send("Input.dispatchMouseEvent", { type: "mousePressed", ...point });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", ...point });
    assert.deepEqual(await executeExpression("window.copied"), [fullPath]);
}

async function assertNewDocumentWithNoFileShowsNoClipboardButton() {
    await loadDiagramFileInWideWindow();
    await executeExpression("document.getElementById('newBtn').click()");
    await waitForExpression("document.getElementById('currentFileName').title === ''");
    assert.equal((await measureBox("copyFilePathBtn")).width, 0);
}

function registerFilePathCopyButtonTests() {
    registerBrowserHooks(import.meta.url);
    test("test_a_clipboard_button_shows_directly_to_the_right_of_the_loaded_file_name", assertClipboardButtonShowsDirectlyToTheRightOfTheLoadedFileName);
    test("test_a_mouse_click_on_the_clipboard_button_copies_the_full_file_path_only", assertMouseClickOnClipboardButtonCopiesTheFullFilePathOnly);
    test("test_a_new_document_with_no_file_shows_no_clipboard_button", assertNewDocumentWithNoFileShowsNoClipboardButton);
}

describe("file path copy button", registerFilePathCopyButtonTests);
