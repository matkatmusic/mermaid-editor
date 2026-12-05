import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression } from "../../cdp.ts";

async function dispatchDoubleClickWithMouse(selector: string) {
    const center: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const rect = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    for (const clickCount of [1, 2]) {
        await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount });
        await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount });
    }
}

async function assertDoubleClickOnFileNameCopiesFullFilePath() {
    // The header shows the name of the loaded file, and its tooltip holds the full path.
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForExpression("document.getElementById('currentFileName').title.endsWith('/accountability.mmd')");
    const fullPath = await executeExpression<string>("document.getElementById('currentFileName').title");
    assert.ok(fullPath.startsWith("/"));
    // The test reads what the page writes to the clipboard.
    await executeExpression("window.copied = []; navigator.clipboard.writeText = async (text) => { window.copied.push(text); };");
    await dispatchDoubleClickWithMouse("#currentFileName");
    assert.deepEqual(await executeExpression("window.copied"), [fullPath]);
}

function registerFileNameCopyTests() {
    registerBrowserHooks(import.meta.url);
    test("test_double_click_on_the_loaded_file_name_copies_the_full_file_path", assertDoubleClickOnFileNameCopiesFullFilePath);
}

describe("file name copy", registerFileNameCopyTests);
