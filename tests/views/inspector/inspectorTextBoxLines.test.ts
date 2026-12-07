import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";
import { dispatchMouseClickOnNode } from "../../realInput.ts";
import { getInspectorLayoutSource } from "./inspectorLayoutHelpers.ts";

// Replaced by task 192: both text boxes show 6 lines.
// test("test_node_text_box_shows_3_full_lines_of_text_at_its_default_height", async () => {
//     // Scenario: a block is selected and the user never dragged the inspector.
//     await resetEditorFixture();
//     await setEditorSource(SOURCE);
//     await dispatchMouseClickOnNode("B_START");
//     // Step: one line of text is the height that one more line adds to the text.
//     const { visibleLines } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
//         const input = document.getElementById('nodeTextInput');
//         input.value = Array(8).fill('line').join('\\n');
//         const heightOfEight = input.scrollHeight;
//         input.value = Array(9).fill('line').join('\\n');
//         const lineHeight = input.scrollHeight - heightOfEight;
//         const style = getComputedStyle(input);
//         return { visibleLines: (input.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) / lineHeight };
//     })())`)) as { visibleLines: number };
//     // Step: at least 3 lines fit between the paddings, and a 4th line does not.
//     assert.ok(visibleLines >= 3, `${visibleLines} lines`);
//     assert.ok(visibleLines < 4, `${visibleLines} lines`);
// });

async function measureVisibleLines(inputId: string): Promise<number> {
    // Step: one line of text is the height that one more line adds to the text.
    const { visibleLines } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const input = document.getElementById('${inputId}');
        input.value = Array(8).fill('line').join('\\n');
        const heightOfEight = input.scrollHeight;
        input.value = Array(9).fill('line').join('\\n');
        const lineHeight = input.scrollHeight - heightOfEight;
        const style = getComputedStyle(input);
        return { visibleLines: (input.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) / lineHeight };
    })())`)) as { visibleLines: number };
    return visibleLines;
}

async function assertSixFullLinesAtDefaultHeight(inputId: string) {
    // Scenario: a block is selected and the user never dragged the inspector.
    await resetEditorFixture();
    await setEditorSource(getInspectorLayoutSource());
    await dispatchMouseClickOnNode("B_START");
    const visibleLines = await measureVisibleLines(inputId);
    // Step: at least 6 lines fit between the paddings, and a 7th line does not.
    assert.ok(visibleLines >= 6, `${visibleLines} lines`);
    assert.ok(visibleLines < 7, `${visibleLines} lines`);
}

function registerTextBoxLineTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const inputId of ["nodeTextInput", "nodeNotesInput"]) {
        const assertSixLinesForInput = assertSixFullLinesAtDefaultHeight.bind(null, inputId);
        test(`test_${inputId}_shows_6_full_lines_of_text_at_its_default_height`, assertSixLinesForInput);
    }
}

describe("inspector text box lines", registerTextBoxLineTests);
