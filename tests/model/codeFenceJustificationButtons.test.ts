import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { executeExpression, send, waitForRender } from "../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../real-input.ts";

// In the .mmd file a backtick is #96; a line break is <br/>; three-backtick lines are fences.
function getFenceLabel(): string {
    const fence = "#96;#96;#96;";
    const codeLine = "const aCodeLineThatIsMuchLongerThanTheIntroduction = 1;";
    return ["Intro", fence, codeLine, fence].join("<br/>");
}

function getCenterLine(): string {
    return '%% ==props==: {"blockId":"B_ONE","justification":"center"}';
}

async function loadFenceBlock(extraLines: string[] = []) {
    await resetEditorFixture();
    await setEditorSource(["flowchart TD", `  B_ONE["${getFenceLabel()}"]`, '  B_TWO["Two"]', "  B_ONE --> B_TWO", ...extraLines].join("\n"));
    // await waitMilliseconds(600);
}

async function selectBlock() {
    await dispatchMouseClickOnNode("B_ONE");
    // await waitMilliseconds(500);
}

async function dispatchAlignButtonMouseClick(attributeName: "justification" | "alignment", value: string) {
    // const center = JSON.parse(await executeExpression(`JSON.stringify((() => {
    const center: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const button = document.querySelector('#nodeAlignRow button[data-${attributeName}="${value}"]');
        button.scrollIntoView({ block: 'center', inline: 'center' });
        const rect = button.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await executeExpression("editorActionPromise");
    await waitForRender();
}

async function readPropsLines(): Promise<string[]> {
    // return (await executeExpression("codeBox.value")).split("\n").filter((line: string) => line.includes("==props=="));
    // return (await executeExpression<string>("codeBox.value")).split("\n").filter((line: string) => line.includes("==props=="));
    const codeBoxValue = await executeExpression<string>("codeBox.value");
    const propsLines: string[] = [];
    for (const line of codeBoxValue.split("\n")) {
        const isPropsLine = line.includes("==props==");
        if (isPropsLine)
            propsLines.push(line);
    }
    return propsLines;
}

async function assertClickOnAlignBottomWritesNoJustificationForCodeFenceBlock() {
    await loadFenceBlock();
    await selectBlock();
    await dispatchAlignButtonMouseClick("alignment", "bottom");
    assert.deepEqual(await readPropsLines(), ['  %% ==props==: {"blockId":"B_ONE","alignment":"bottom"}']);
}

async function assertInspectorShowsLeftPressedForCodeFenceBlockWithoutJustification() {
    await loadFenceBlock();
    await selectBlock();
    // const pressed = JSON.parse(await executeExpression(`JSON.stringify([...document.querySelectorAll('#nodeAlignRow button[aria-pressed="true"]')].map((button) => button.dataset.justification ?? button.dataset.alignment))`));
    const pressed: string[] = JSON.parse(await executeExpression<string>(`JSON.stringify([...document.querySelectorAll('#nodeAlignRow button[aria-pressed="true"]')].map((button) => button.dataset.justification ?? button.dataset.alignment))`));
    assert.deepEqual(pressed.sort(), ["center", "left"]);
}

async function assertClickOnJustifyCentreWritesCentreJustificationOfCodeFenceBlock() {
    await loadFenceBlock();
    await selectBlock();
    await dispatchAlignButtonMouseClick("justification", "center");
    assert.deepEqual(await readPropsLines(), ['  %% ==props==: {"blockId":"B_ONE","justification":"center"}']);
}

async function assertCentreJustificationOfCodeFenceBlockStaysWhenAlignmentGoesBackToMiddle() {
    await loadFenceBlock(['%% ==props==: {"blockId":"B_ONE","alignment":"bottom","justification":"center"}']);
    await selectBlock();
    await dispatchAlignButtonMouseClick("alignment", "center");
    // assert.deepEqual((await readPropsLines()).map((line) => line.trim()), ['%% ==props==: {"blockId":"B_ONE","justification":"center"}']);
    const trimmedPropsLines: string[] = [];
    for (const line of await readPropsLines())
        trimmedPropsLines.push(line.trim());
    assert.deepEqual(trimmedPropsLines, ['%% ==props==: {"blockId":"B_ONE","justification":"center"}']);
}

async function assertClickOnJustifyLeftTakesJustificationAwayFromCodeFenceBlock() {
    await loadFenceBlock([getCenterLine()]);
    await selectBlock();
    await dispatchAlignButtonMouseClick("justification", "left");
    assert.deepEqual(await readPropsLines(), []);
}

async function assertClickOnAlignBottomWritesCentreJustificationForBlockWithoutFence() {
    await loadFenceBlock();
    await dispatchMouseClickOnNode("B_TWO");
    // await waitMilliseconds(500);
    await dispatchAlignButtonMouseClick("alignment", "bottom");
    assert.deepEqual(await readPropsLines(), ['  %% ==props==: {"blockId":"B_TWO","alignment":"bottom","justification":"center"}']);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_click_on_align_bottom_writes_no_justification_for_a_code_fence_block", assertClickOnAlignBottomWritesNoJustificationForCodeFenceBlock);
    test("test_the_inspector_shows_left_pressed_for_a_code_fence_block_without_a_justification", assertInspectorShowsLeftPressedForCodeFenceBlockWithoutJustification);
    test("test_a_click_on_justify_centre_writes_the_centre_justification_of_a_code_fence_block", assertClickOnJustifyCentreWritesCentreJustificationOfCodeFenceBlock);
    test("test_the_centre_justification_of_a_code_fence_block_stays_when_the_alignment_goes_back_to_middle", assertCentreJustificationOfCodeFenceBlockStaysWhenAlignmentGoesBackToMiddle);
    test("test_a_click_on_justify_left_takes_the_justification_away_from_a_code_fence_block", assertClickOnJustifyLeftTakesJustificationAwayFromCodeFenceBlock);
    test("test_a_click_on_align_bottom_writes_the_centre_justification_for_a_block_without_a_fence", assertClickOnAlignBottomWritesCentreJustificationForBlockWithoutFence);
}

if (import.meta.main) {
    main();
}
