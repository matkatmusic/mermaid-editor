import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";
import { dispatchMouseClickOnNode } from "../../realInput.ts";
import { getInspectorLayoutSource, type ItemBox } from "./inspectorLayoutHelpers.ts";

interface NodeNameCheckMeasurement { input: ItemBox; result: ItemBox; inspector: ItemBox; text: string }

async function measureNodeNameCheckLayout(): Promise<NodeNameCheckMeasurement> {
    // const measured = JSON.parse(await executeExpression(`JSON.stringify((() => {
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
      const box = (id) => { const rect = document.getElementById(id).getBoundingClientRect(); return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right }; };
      return { input: box('nodeNameInput'), result: box('nodeNameCheck'), inspector: box('nodeInspector'), text: document.getElementById('nodeNameCheck').textContent };
    })())`));
}

function assertNodeNameCheckSitsRightOfInputOnOneLine(measured: NodeNameCheckMeasurement) {
    // Step: the result text starts with "result:", sits right of the input, and stays in the inspector.
    assert.ok(measured.text.startsWith("result:"), measured.text);
    assert.ok(measured.input.right <= measured.result.left + 1, `input right ${measured.input.right}px, result left ${measured.result.left}px`);
    const inputCentre = (measured.input.top + measured.input.bottom) / 2;
    const resultCentre = (measured.result.top + measured.result.bottom) / 2;
    assert.ok(Math.abs(inputCentre - resultCentre) <= 2, `input centre ${inputCentre}px, result centre ${resultCentre}px`);
    assert.ok(measured.result.right <= measured.inspector.right, `result right ${measured.result.right}px, inspector right ${measured.inspector.right}px`);
}

function createAssertNodeNameInputAndResultTextShareOneLine(nodeId: string) {
    return async function assertNodeNameInputAndResultTextShareOneLine() {
        // Step: select a block (a short id, then a very long id).
        await resetEditorFixture();
        await setEditorSource(getInspectorLayoutSource().replaceAll("B_END", nodeId.startsWith("B_") ? nodeId : "B_END"));
        // await waitMilliseconds(500);
        await dispatchMouseClickOnNode(nodeId);
        // await waitMilliseconds(300);
        // Step: measure the Node Name input, the result text and the inspector.
        const measured = await measureNodeNameCheckLayout();
        assertNodeNameCheckSitsRightOfInputOnOneLine(measured);
    };
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const nodeId of ["Q_CHOICE_ASK_YES", "B_" + "LONG_".repeat(30) + "END"]) {
        const assertNodeNameInputAndResultTextShareOneLine = createAssertNodeNameInputAndResultTextShareOneLine(nodeId);
        test(`test_node_name_input_and_result_text_share_one_line_for_${nodeId.length}_character_id`, assertNodeNameInputAndResultTextShareOneLine);
    }
}

if (import.meta.main) {
    main();
}
