import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

function getEdgeLines(): string[] {
    return [
        'B_ONE -- go --> B_TWO',
        'B_ONE -- "go" --> B_TWO',
        'B_ONE -- "a --> go" --> B_TWO',
        'B_ONE-- go -->B_TWO',
        'B_ONE -->|go| B_TWO',
        'B_ONE -->|"a --> go"| B_TWO',
    ];
}

function createPhoneViewFollowsArrowLineTest(edgeLine: string): () => Promise<void> {
    async function test_assertPhoneViewFollowsArrowLine(): Promise<void> {
        const diagram = ["flowchart TD", '  B_ONE["One"]', '  B_TWO["Two"]', `  ${edgeLine}`].join("\n");
        await resetEditorFixture();
        async function executeShowOpenedFile(): Promise<unknown> {
            return executeExpression(`renderOpenedFile('/tmp/phone-labelled-arrow.mmd', ${JSON.stringify(diagram)})`);
        }
        await executeAndWaitForRender(executeShowOpenedFile);
        const shownIds = await executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram .phone-block')].map((block) => block.dataset.nodeId))");
        assert.deepEqual(JSON.parse(shownIds), ["B_ONE", "B_TWO"]);
    }
    return test_assertPhoneViewFollowsArrowLine;
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const edgeLine of getEdgeLines()) {
        test(`test_phone_view_follows_the_arrow_line_${edgeLine}`, createPhoneViewFollowsArrowLineTest(edgeLine));
    }
}

if (import.meta.main) {
    main();
}
