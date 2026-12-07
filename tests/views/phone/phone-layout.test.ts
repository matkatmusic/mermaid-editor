import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForRender } from "../../cdp.ts";

interface SplitLayout { hasToggle: boolean; workspaceShare: number; phoneShare: number; phoneExtraWidth: number; regularSvg: boolean; phoneHasBlocks: boolean; regularWidthStyle: string }
interface RemovedUi { logBtn: boolean; undoBtn: boolean; logBox: boolean; phoneBar: boolean }

function parseSplitLayout(json: string) {
    return JSON.parse(json) as SplitLayout;
}

function parseRemovedUi(json: string) {
    return JSON.parse(json) as RemovedUi;
}

function getSplitLayoutScript() {
    return `JSON.stringify((() => {
    const main = document.getElementById('main').getBoundingClientRect();
    const workspace = document.getElementById('workspace').getBoundingClientRect();
    const phone = document.getElementById('phoneWorkspace').getBoundingClientRect();
    const phoneOutput = document.getElementById('phoneOutput').getBoundingClientRect();
    return {
      hasToggle: !!document.getElementById('phoneToggle'),
      workspaceShare: workspace.width / main.width, phoneShare: phone.width / main.width,
      phoneExtraWidth: phone.width - phoneOutput.width,
      regularSvg: !!document.querySelector('#diagram svg'), phoneHasBlocks: document.querySelectorAll('#phoneDiagram [data-node-id]').length > 0,
      regularWidthStyle: document.querySelector('#diagram svg')?.style.width,
    };
  })())`;
}

function getRemovedUiScript() {
    return "JSON.stringify({logBtn: !!document.getElementById('logBtn'), undoBtn: !!document.getElementById('undoBtn'), logBox: !!document.getElementById('logBox'), phoneBar: !!document.getElementById('phoneBar')})";
}

async function assertBothPanesRenderWithoutToggle() {
    // Step: the old mode switch is gone and both panes occupy their fixed shares of the canvas.
    const layout = await executeExpression<string>(getSplitLayoutScript()).then(parseSplitLayout);
    assert.equal(layout.hasToggle, false);
    // The phone area is now only as wide as the phone, so there is no fixed 65/35 split.
    // assert.ok(Math.abs(layout.workspaceShare - 0.65) < 0.02);
    // assert.ok(Math.abs(layout.phoneShare - 0.35) < 0.02);
    const phoneExtraWidthIsNotNegative = layout.phoneExtraWidth >= 0;
    const phoneExtraWidthIsUnderThirty = layout.phoneExtraWidth < 30;
    const phoneExtraWidthIsSmall = phoneExtraWidthIsNotNegative && phoneExtraWidthIsUnderThirty;
    assert.ok(phoneExtraWidthIsSmall, JSON.stringify(layout));
    assert.equal(layout.regularSvg, true);
    assert.equal(layout.phoneHasBlocks, true);
    assert.match(layout.regularWidthStyle, /^\d+(?:\.\d+)?px$/);
}

async function assertLogAndUndoUiAreGone() {
    // Step: the log/undo UI is gone; scrolling with masking replaces it.
    const removedUi = await executeExpression<string>(getRemovedUiScript()).then(parseRemovedUi);
    assert.deepEqual(removedUi, { logBtn: false, undoBtn: false, logBox: false, phoneBar: false });
}

async function assertClickOpensEditorSelectionAndPhoneChoiceAdvancesPath() {
    // Step: click opens editor selection; phone choice advances the phone path and picks the next open decision.
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
    await executeExpression("document.querySelector('#diagram [id*=\"flowchart-Q_THEM_DONE_SPEAKING-\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    assert.equal(await executeExpression("selectedEditorNodeId"), 'Q_THEM_DONE_SPEAKING');
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_THEM_DONE_SPEAKING_Y\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await waitForRender();
    assert.equal(await executeExpression("phonePath.length"), 1);
    assert.equal(await executeExpression("selectedEditorNodeId"), 'Q_DO_I_UNDERSTAND_EVERYTHING_THEY_SAID');
}

async function assertSplitWorkspaceAlwaysRendersRegularAndPhoneViewsWithDistinctClicks() {
    await assertBothPanesRenderWithoutToggle();
    await assertLogAndUndoUiAreGone();
    await assertClickOpensEditorSelectionAndPhoneChoiceAdvancesPath();
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_split_workspace_always_renders_regular_and_phone_views_with_distinct_clicks", assertSplitWorkspaceAlwaysRendersRegularAndPhoneViewsWithDistinctClicks);
}

if (import.meta.main) {
    main();
}
