import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

for (const arrow of ["-- go -->", '-- "go" -->', '-- "a --> go" -->']) {
    test(`test_phone_view_follows_an_arrow_written_as_${arrow}`, async () => {
        const diagram = ["flowchart TD", '  B_ONE["One"]', '  B_TWO["Two"]', `  B_ONE ${arrow} B_TWO`].join("\n");
        await resetEditorFixture();
        await executeAndWaitForRender(() => executeExpression(`showOpenedFile('/tmp/phone-labelled-arrow.mmd', ${JSON.stringify(diagram)})`));
        const shownIds = await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram .phone-block')].map((block) => block.dataset.nodeId))");
        assert.deepEqual(JSON.parse(shownIds), ["B_ONE", "B_TWO"]);
    });
}
