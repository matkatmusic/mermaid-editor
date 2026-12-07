import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { loadSource, containsLineIncluding, findClickPoint, dispatchDoubleClickWithMouse, readSourceLines } from "./nodeSizeResetDoubleClickSetup.ts";

function getSizeAndAlignLineQOne(): string {
    return '%% ==props==: {"blockId":"Q_ONE","alignment":"center","justification":"left","width":600,"height":160}';
}
function getAlignLineQOne(): string {
    return '%% ==props==: {"blockId":"Q_ONE","alignment":"center","justification":"left"}';
}

async function assertDoubleClickOutsideTheTextOfAHexagonDecisionRemovesItsSizeLineAndKeepsItsAlignLine() {
    await loadSource([getSizeAndAlignLineQOne()]);
    await dispatchDoubleClickWithMouse(await findClickPoint("Q_ONE", "empty"));
    const lines = await readSourceLines();
    assert.ok(!containsLineIncluding(lines, '"width"'), lines.join("|"));
    assert.equal(lines[lines.indexOf('  Q_ONE{{"Does it work?"}}') - 1], `  ${getAlignLineQOne()}`, lines.join("|"));
    assert.notEqual(await executeExpression("document.activeElement.id"), "nodeTextInput");
}

function registerNodeSizeResetDoubleClickHexagonTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_double_click_outside_the_text_of_a_hexagon_decision_removes_its_size_line_and_keeps_its_align_line", assertDoubleClickOutsideTheTextOfAHexagonDecisionRemovesItsSizeLineAndKeepsItsAlignLine);
}

describe("node size reset double click hexagon", registerNodeSizeResetDoubleClickHexagonTests);
