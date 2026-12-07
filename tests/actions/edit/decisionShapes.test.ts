import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, send, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";
import { triggerInspectorAction } from "../../inspectorHelpers.ts";
import { loadFixture } from "./decisionShapesFixture.ts";

async function readSourceLines(): Promise<string[]> {
    // return (await executeExpression("codeBox.value")).split("\n");
    return (await executeExpression<string>("codeBox.value")).split("\n");
}

async function setNodeTextAndPressEnter(id: string, text: string) {
    await dispatchMouseClickOnNode(id);
    await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); })()");
    await send("Input.insertText", { text });
    await dispatchKeyPress(KeyName.Enter);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(500);
}

async function countShapePoints(id: string): Promise<number> {
    return executeExpression(`document.querySelector('#diagram g.node[id*="flowchart-${id}-"] polygon').points.numberOfItems`);
}

async function assertHexagonAndDiamondRenderWithDifferentShapes() {
    await loadFixture();
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    assert.equal(await countShapePoints("Q_DIAMOND"), 4);
    assert.equal(await countShapePoints("Q_HEX"), 6);
}

async function assertNodeTextSaveKeepsDiamondDecisionDiamond() {
    await loadFixture();
    await setNodeTextAndPressEnter("Q_DIAMOND","Diamond } now?");
    assert.ok((await readSourceLines()).includes('  Q_DIAMOND{"Diamond } now?"}'));
}

async function assertNodeTextSaveKeepsHexagonDecisionHexagon() {
    await loadFixture();
    await setNodeTextAndPressEnter("Q_HEX","Hex }} now?");
    assert.ok((await readSourceLines()).includes('  Q_HEX{{"Hex }} now?"}}'));
}

async function assertRenameKeepsEachDecisionInItsOwnShape() {
    await loadFixture();
    for (const [id, expectedLine] of [["Q_DIAMOND", '  Q_DIAMOND2{"Diamond?"}'], ["Q_HEX", '  Q_HEX2{{"Hex } and }} ?"}}']]) {
        await dispatchMouseClickOnNode(id);
        await executeExpression("(() => { const input = document.getElementById('nodeNameInput'); input.focus(); input.select(); })()");
        await send("Input.insertText", { text: id.replace("Q_", "") + "2" });
        await dispatchKeyPress(KeyName.Enter);
        await executeExpression("window.editorActionPromise");
        // await waitMilliseconds(500);
        assert.ok((await readSourceLines()).includes(expectedLine), expectedLine);
    }
}

async function assertNewDecisionAfterBlockIsWrittenAsHexagon() {
    await loadFixture();
    await dispatchMouseClickOnNode("B_END");
    // await executeExpression("document.querySelector('#nodeInspectorActions [data-action=\"insert-decision-after\"]').click()");
    // await executeExpression("window.editorActionPromise");
    await triggerInspectorAction("insert-decision-after");
    // await waitMilliseconds(500);
    const sourceLines = await readSourceLines();
    const newDecisionLines: string[] = [];
    for (const line of sourceLines) {
        const isNewDecisionLine = line.includes('"New Decision"');
        if (isNewDecisionLine)
            newDecisionLines.push(line);
    }
    assert.equal(newDecisionLines.length, 1, newDecisionLines.join("|"));
    assert.match(newDecisionLines[0], /^  Q_[A-Za-z0-9_]+\{\{"New Decision"\}\}$/);
}

function registerDecisionShapeTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_hexagon_decision_and_a_diamond_decision_render_with_different_shapes", assertHexagonAndDiamondRenderWithDifferentShapes);
    test("test_node_text_save_keeps_a_diamond_decision_a_diamond", assertNodeTextSaveKeepsDiamondDecisionDiamond);
    test("test_node_text_save_keeps_a_hexagon_decision_a_hexagon", assertNodeTextSaveKeepsHexagonDecisionHexagon);
    test("test_rename_keeps_each_decision_in_its_own_shape", assertRenameKeepsEachDecisionInItsOwnShape);
    test("test_a_new_decision_after_a_block_is_written_as_a_hexagon", assertNewDecisionAfterBlockIsWrittenAsHexagon);
}

describe("decision shapes", registerDecisionShapeTests);
