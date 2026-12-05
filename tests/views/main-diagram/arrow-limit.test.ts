import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

function buildManyArrowsSource(arrowCount: number): string {
    // The editor allows one arrow out of a block, so the arrows make one chain.
    const boxLines = ["flowchart TD", '  B_N0["n"]'];
    const arrowLines: string[] = [];
    for (let number = 1; number <= arrowCount; number += 1) {
        boxLines.push(`  B_N${number}["n"]`);
        arrowLines.push(`  B_N${number - 1} --> B_N${number}`);
    }
    return [...boxLines, ...arrowLines].join("\n");
}

async function countDrawnArrows(): Promise<number> {
    return Number(await executeExpression("String(document.querySelectorAll('#diagram path.flowchart-link').length)"));
}

async function test_assertDrawsMoreArrowsThanTheMermaidDefault(): Promise<void> {
    await resetEditorFixture();
    await setEditorSource(buildManyArrowsSource(520));
    await waitForTwoFrames();
    assert.equal(await countDrawnArrows(), 520);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("a diagram with more than 500 arrows draws", test_assertDrawsMoreArrowsThanTheMermaidDefault);
}

if (import.meta.main) {
    main();
}
