import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const EDGE_LINES = [
    'B_ONE -- go --> B_TWO',
    'B_ONE -- "go" --> B_TWO',
    'B_ONE -- "a --> go" --> B_TWO',
    'B_ONE-- go -->B_TWO',
    'B_ONE -->|go| B_TWO',
    'B_ONE -->|"a --> go"| B_TWO',
];

for (const edgeLine of EDGE_LINES) {
    test(`test_phone_view_follows_the_arrow_line_${edgeLine}`, async () => {
        const diagram = ["flowchart TD", '  B_ONE["One"]', '  B_TWO["Two"]', `  ${edgeLine}`].join("\n");
        await resetEditorFixture();
        await executeAndWaitForRender(() => executeExpression(`showOpenedFile('/tmp/phone-labelled-arrow.mmd', ${JSON.stringify(diagram)})`));
        const shownIds = await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram .phone-block')].map((block) => block.dataset.nodeId))");
        assert.deepEqual(JSON.parse(shownIds), ["B_ONE", "B_TWO"]);
    });
}
