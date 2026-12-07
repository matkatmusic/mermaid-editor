import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
// import { executeExpression, send, waitForRender, waitMilliseconds } from "../cdp.ts";
import { executeExpression } from "../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../real-input.ts";

// In the .mmd file a backtick is #96; a line break is <br/>; three-backtick lines are fences.
function getFenceLabel(): string {
    const fence = "#96;#96;#96;";
    const codeLine = "const aCodeLineThatIsMuchLongerThanTheIntroduction = 1;";
    return ["Intro", fence, codeLine, fence].join("<br/>");
}

function getSizeOnlyLine(): string {
    return '%% ==props==: {"blockId":"B_ONE","width":600,"height":200}';
}

function getCenterLine(): string {
    return '%% ==props==: {"blockId":"B_ONE","justification":"center"}';
}

async function loadFenceBlock(extraLines: string[] = []) {
    await resetEditorFixture();
    await setEditorSource(["flowchart TD", `  B_ONE["${getFenceLabel()}"]`, '  B_TWO["Two"]', "  B_ONE --> B_TWO", ...extraLines].join("\n"));
    // await waitMilliseconds(600);
}

// How far in px the "Intro" text starts to the right of the left edge of the code block.
async function measureIntroOffsetInMainView(): Promise<number> {
    return Number(await executeExpression(`(() => {
        const node = document.querySelector('#diagram g.node[id*="flowchart-B_ONE-"]');
        const walker = document.createTreeWalker(node.querySelector('.nodeLabel'), NodeFilter.SHOW_TEXT);
        const introText = walker.nextNode();
        const range = document.createRange();
        range.selectNodeContents(introText);
        return range.getBoundingClientRect().left - node.querySelector('code').getBoundingClientRect().left;
    })()`));
}

async function readPhoneTextAlign(): Promise<string> {
    await dispatchMouseClickOnNode("B_ONE");
    // await waitMilliseconds(500);
    return executeExpression(`getComputedStyle(document.querySelector('#phoneDiagram [data-node-id="B_ONE"]')).textAlign`);
}

async function assertMainViewShowsCodeFenceBlockWithoutPropsLineLeftJustified() {
    await loadFenceBlock();
    const offset = await measureIntroOffsetInMainView();
    assert.ok(Math.abs(offset) < 1.5, `intro offset ${offset}`);
}

async function assertMainViewShowsCodeFenceBlockWithOnlyASizeLeftJustified() {
    await loadFenceBlock([getSizeOnlyLine()]);
    const offset = await measureIntroOffsetInMainView();
    assert.ok(Math.abs(offset) < 1.5, `intro offset ${offset}`);
}

async function assertMainViewKeepsExplicitCentreJustificationOfCodeFenceBlock() {
    await loadFenceBlock([getCenterLine()]);
    const offset = await measureIntroOffsetInMainView();
    assert.ok(offset > 20, `intro offset ${offset}`);
}

async function assertPhoneViewShowsCodeFenceBlockWithoutPropsLineLeftJustified() {
    await loadFenceBlock();
    assert.equal(await readPhoneTextAlign(), "left");
}

async function assertPhoneViewShowsCodeFenceBlockWithOnlyASizeLeftJustified() {
    await loadFenceBlock([getSizeOnlyLine()]);
    assert.equal(await readPhoneTextAlign(), "left");
}

async function assertPhoneViewKeepsExplicitCentreJustificationOfCodeFenceBlock() {
    await loadFenceBlock([getCenterLine()]);
    assert.equal(await readPhoneTextAlign(), "center");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_main_view_shows_a_code_fence_block_without_a_props_line_left_justified", assertMainViewShowsCodeFenceBlockWithoutPropsLineLeftJustified);
    test("test_main_view_shows_a_code_fence_block_with_only_a_size_left_justified", assertMainViewShowsCodeFenceBlockWithOnlyASizeLeftJustified);
    test("test_main_view_keeps_the_explicit_centre_justification_of_a_code_fence_block", assertMainViewKeepsExplicitCentreJustificationOfCodeFenceBlock);
    test("test_phone_view_shows_a_code_fence_block_without_a_props_line_left_justified", assertPhoneViewShowsCodeFenceBlockWithoutPropsLineLeftJustified);
    test("test_phone_view_shows_a_code_fence_block_with_only_a_size_left_justified", assertPhoneViewShowsCodeFenceBlockWithOnlyASizeLeftJustified);
    test("test_phone_view_keeps_the_explicit_centre_justification_of_a_code_fence_block", assertPhoneViewKeepsExplicitCentreJustificationOfCodeFenceBlock);
}

if (import.meta.main) {
    main();
}
