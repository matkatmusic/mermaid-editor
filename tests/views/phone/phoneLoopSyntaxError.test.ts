import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../cdp.ts";

// A load starts the phone path at the selected block, and these tests start with no path.
async function resetLoadedPhonePath() {
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
}

async function setCodeBoxText(diagramText: string) {
    await executeExpression(
        `codeBox.value = ${JSON.stringify(diagramText)}; codeBox.dispatchEvent(new Event('input'))`
    );
}

async function openDrawerIfClosed() {
    // Step: open the drawer if it is closed, so the editor is interactable.
    const drawerClosed = await executeExpression("document.getElementById('drawer').classList.contains('closed')");
    if (drawerClosed) {
        await executeExpression("document.getElementById('drawerToggle').click()");
    }
}

async function assertBrokenDiagramKeepsLastGoodSvgAndOpensErrorLog() {
    // Step: set broken diagram text; the last good svg stays and the error log opens.
    await setCodeBoxText('flowchart TD\n  B_OK[ok]\n  B_GOOD[good]\n  B_OK --> ');
    // await waitMilliseconds(500);
    await waitForExpression("document.getElementById('errorLog').classList.contains('open')");
    const stillHasSvg = await executeExpression("!!document.querySelector('#diagram svg')");
    assert.equal(stillHasSvg, true);
    const hasNodeB = await executeExpression('!!document.querySelector(\'#diagram [id*="flowchart-B_GOOD-"]\')');
    assert.equal(hasNodeB, true);
    const errorLogOpen = await executeExpression("document.getElementById('errorLog').classList.contains('open')");
    assert.equal(errorLogOpen, true);
    // const errorLogText = await executeExpression("document.getElementById('errorLog').textContent");
    const errorLogText = await executeExpression<string>("document.getElementById('errorLog').textContent");
    assert.ok(errorLogText.length > 0);
}

async function test_assertSyntaxErrorKeepsLastGoodDiagramAndShowsErrorLog() {
    await openDrawerIfClosed();
    // Step: set valid diagram text and confirm it renders.
    await setCodeBoxText('flowchart TD\n  B_OK[ok]\n  B_GOOD[good]\n  B_OK --> B_GOOD');
    await waitForRender();
    const hasSvg = await executeExpression("!!document.querySelector('#diagram svg')");
    assert.equal(hasSvg, true);
    await assertBrokenDiagramKeepsLastGoodSvgAndOpensErrorLog();
    // Step: fix the diagram text; the error log closes again.
    await setCodeBoxText('flowchart TD\n  B_OK[ok]\n  B_GOOD[good]\n  B_OK --> B_GOOD');
    await waitForRender();
    const errorLogClosed = await executeExpression("document.getElementById('errorLog').classList.contains('open')");
    assert.equal(errorLogClosed, false);
    // Step: restore the accountability diagram so later runs start clean.
    await executeExpression("loadDiagram('accountability.mmd')");
    await waitForRender();
}

function main(): void {
    registerBrowserHooks(import.meta.url, resetLoadedPhonePath);
    test("test_syntax_error_keeps_last_good_diagram_and_shows_error_log", test_assertSyntaxErrorKeepsLastGoodDiagramAndShowsErrorLog);
}

if (import.meta.main) {
    main();
}
