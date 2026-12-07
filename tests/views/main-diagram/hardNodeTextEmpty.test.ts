import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../real-input.ts";

interface BlockStyle {
    name: string;
    id: string;
    lines: string[];
    isCodeBlock?: boolean;
}

function getBlockStyles(): BlockStyle[] {
    const classLines = ["  classDef loud fill:#ffd54f,stroke:#000", "  class B_ONE loud"];
    const levelLine = '  %% ==props==: {"blockId":"B_ONE","level":5}';
    return [
        { name: "a_block_with_no_class", id: "B_ONE", lines: ['  B_ONE["x"]'] },
        { name: "a_block_with_a_class", id: "B_ONE", lines: ['  B_ONE["x"]', ...classLines] },
        { name: "a_block_with_a_level", id: "B_ONE", lines: [levelLine, '  B_ONE["x"]'] },
        { name: "a_block_with_a_class_and_a_level", id: "B_ONE", lines: [levelLine, '  B_ONE["x"]', ...classLines] },
        { name: "a_code_block", id: "B_ONE", lines: ['  B_ONE["x"]'], isCodeBlock: true },
        { name: "a_decision", id: "Q_ONE", lines: ['  Q_ONE{"x"}'] },
        { name: "a_choice", id: "Q_CHOICE_ONE", lines: ['  Q_CHOICE_ONE["x"]'] },
    ];
}

async function readShownTexts(id: string) {
    return await executeExpression(`(() => {
        const mainBlock = document.querySelector('#diagram g.node[id*="flowchart-${id}-"]');
        const phoneBlock = document.querySelector('#phoneDiagram [data-node-id="${id}"]');
        return {
            field: document.getElementById('nodeTextInput').value,
            main: mainBlock ? readMainDrawnText(mainBlock) : 'no block in the main diagram',
            phone: phoneBlock ? readPhoneDrawnText(phoneBlock) : 'no block in the phone view',
            error: document.getElementById('error').textContent,
        };
    })()`);
}

function createEmptyTextTest(style: BlockStyle): () => Promise<void> {
    async function test_assertShowsTheNameWhenTheTextIsEmpty(): Promise<void> {
        await resetEditorFixture();
        await setEditorSource(["flowchart TD", ...style.lines].join("\n"));
        await dispatchMouseClickOnNode(style.id);
        await executeExpression("(() => { const input = document.getElementById('nodeTextInput'); input.focus(); input.select(); document.execCommand('delete'); })()");
        await dispatchKeyPress(KeyName.Enter);
        assert.deepEqual(await readShownTexts(style.id), { field: "", main: style.id, phone: style.id, error: "" });
    }
    return test_assertShowsTheNameWhenTheTextIsEmpty;
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const style of getBlockStyles()) {
        // A code block always has its fence lines, so its text is never empty.
        if (style.isCodeBlock)
            continue;
        test(`test_${style.name}_shows_its_name_when_the_typed_text_is_empty`, createEmptyTextTest(style));
    }
}

if (import.meta.main) {
    main();
}
