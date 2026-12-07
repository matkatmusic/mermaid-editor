import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";
import { getBody, getSource,loadSource, readSizeLine } from "./nodeResizeHexagonHelpers.ts";

async function assertHexagonToDiamondRemovesSizeLineInOneHistoryEntry() {
    await loadSource(getSource());
    await dispatchMouseClickOnNode("Q_A");
    await executeExpression("document.getElementById('decisionShapeSwitch').click(); window.editorActionPromise");
    const source: string = await executeExpression("codeBox.value");
    assert.ok(source.includes('  Q_A{"Does it work?"}'), source);
    assert.equal(await readSizeLine("Q_A"), undefined);
    await executeExpression("window.applyEditorUndo(); window.editorActionPromise");
    const restored: string = await executeExpression("codeBox.value");
    assert.ok(restored.includes('  Q_A{{"Does it work?"}}'), restored);
    assert.equal(await readSizeLine("Q_A"), '%% ==props==: {"blockId":"Q_A","width":400,"height":120}');
}

async function assertDiamondToHexagonKeepsSizeLinesOfOtherNodes() {
    await loadSource(`${getBody()}\n%% ==props==: {"blockId":"Q_A","width":400,"height":120}\n%% ==props==: {"blockId":"B_START","width":300,"height":100}`);
    await dispatchMouseClickOnNode("Q_D");
    await executeExpression("document.getElementById('decisionShapeSwitch').click(); window.editorActionPromise");
    assert.equal(await readSizeLine("Q_A"), '%% ==props==: {"blockId":"Q_A","width":400,"height":120}');
    assert.equal(await readSizeLine("B_START"), '%% ==props==: {"blockId":"B_START","width":300,"height":100}');
}

function registerHexagonShapeSwitchTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_switching_a_hexagon_to_a_diamond_removes_its_size_line_in_one_history_entry", assertHexagonToDiamondRemovesSizeLineInOneHistoryEntry);
    test("test_switching_a_diamond_to_a_hexagon_keeps_the_size_lines_of_other_nodes", assertDiamondToHexagonKeepsSizeLinesOfOtherNodes);
}

describe("node-resize-hexagon-shape-switch", registerHexagonShapeSwitchTests);
