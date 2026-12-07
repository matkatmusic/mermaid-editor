import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { executeExpression } from "../cdp.ts";
import { openEditorDrawer } from "../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../real-input.ts";
import { getCodeLabel, buildRectSource, loadSource } from "./code-fence-block-helpers.ts";
import type { PhoneMeasure } from "./code-fence-block-helpers.ts";

async function measurePhoneCodeBlock(): Promise<PhoneMeasure> {
    const measuredJson = await executeExpression<string>(`JSON.stringify((() => {
        const block = document.querySelector('#phoneDiagram [data-node-id="B_ONE"]');
        const codes = [...block.querySelectorAll('code')];
        const style = getComputedStyle(codes[0]);
        return { codeCount: codes.length, display: style.display, textAlign: style.textAlign, whiteSpace: style.whiteSpace, text: codes[0].innerText, blockText: block.innerText };
    })())`);
    return JSON.parse(measuredJson);
}

async function assertPhoneViewShowsTheSameLeftJustifiedCodeBlock() {
    await loadSource(buildRectSource(getCodeLabel()));
    await dispatchMouseClickOnNode("B_ONE");
    const measured = await measurePhoneCodeBlock();
    console.log(`MEASURED phone code block: ${JSON.stringify(measured)}`);
    assert.equal(measured.codeCount, 1, JSON.stringify(measured));
    assert.equal(measured.display, "block");
    assert.equal(measured.textAlign, "left");
    assert.equal(measured.whiteSpace, "pre");
    assert.equal(measured.text, "if (a) {\n  go();\n}");
    assert.ok(!measured.blockText.includes("`"), measured.blockText);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_phone_view_shows_the_same_left_justified_code_block", assertPhoneViewShowsTheSameLeftJustifiedCodeBlock);
}

if (import.meta.main) {
    main();
}
