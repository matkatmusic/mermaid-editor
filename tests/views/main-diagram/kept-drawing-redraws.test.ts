import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, waitForEditorAction, waitForExpression, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer, stopTypingBurst } from "../../editor-helpers.ts";
import { getScrollFixtureName } from "../../fixtures.ts";
import { buildDiagram, dispatchClickOnNodeAndWaitForRender, openDiagramAndCountDraws, readDrawCount, readFill, readLabel, writeFixtureOnDisk } from "./kept-drawing-helpers.ts";

function executeTextEditInCodeBox() {
    return executeExpression(`codeBox.value = codeBox.value.replace('"Two"', '"Changed"'); codeBox.dispatchEvent(new Event('input'))`);
}

async function assertATextEditDrawsOnce() {
    await openDiagramAndCountDraws();
    await executeAndWaitForRender(executeTextEditInCodeBox);
    assert.equal(await readDrawCount(), 1);
    assert.equal(await readLabel("B_TWO"), "Changed");
}

function executeLevelColorChangeInCodeBox() {
    return executeExpression(`codeBox.value = codeBox.value.replaceAll('#00ff00', '#0000ff'); codeBox.dispatchEvent(new Event('input'))`);
}

async function assertANewLevelColorDrawsOnceAndShowsTheColor() {
    await openDiagramAndCountDraws();
    // The level color keys are not in the text that goes to Mermaid.
    await executeAndWaitForRender(executeLevelColorChangeInCodeBox);
    assert.equal(await readDrawCount(), 1);
    assert.equal(await readFill("B_ONE"), "rgb(0, 0, 255)");
}

function executeLightDarkModeButtonClick() {
    return executeExpression("document.getElementById('lightDarkModeBtn').click()");
}

async function assertALightOrDarkSwitchDrawsOnce() {
    await openDiagramAndCountDraws();
    await executeAndWaitForRender(executeLightDarkModeButtonClick);
    assert.equal(await readDrawCount(), 1);
    await executeAndWaitForRender(executeLightDarkModeButtonClick);
}

async function assertAnUndoDrawsOnce() {
    await openDiagramAndCountDraws();
    await dispatchClickOnNodeAndWaitForRender("B_TWO");
    await executeExpression("window.addBlockAfter()");
    await waitForEditorAction();
    await executeExpression("window.__drawCount = 0");
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.equal(await readDrawCount(), 1);
}

function executeLoadOfScrollFixture() {
    return executeExpression(`loadDiagram(${JSON.stringify(getScrollFixtureName())})`);
}

async function assertOpenFileDrawsOnce() {
    await openDiagramAndCountDraws();
    await executeAndWaitForRender(executeLoadOfScrollFixture);
    assert.equal(await readDrawCount(), 1);
}

async function assertAClickAfterAChangeOnDiskShowsTheNewText() {
    await openDiagramAndCountDraws();
    await writeFixtureOnDisk(buildDiagram("#00ff00").replace('"Two"', '"From disk"'));
    await waitForExpression(`document.querySelector('#diagram [id*="flowchart-B_TWO-"] .nodeLabel').textContent.trim() === 'From disk'`);
    await dispatchClickOnNodeAndWaitForRender("B_TWO");
    assert.equal(await readLabel("B_TWO"), "From disk");
}

function buildFastReturnToDrawnTextScript() {
    return `(() => {
        const countedRender = mermaid.render;
        mermaid.render = async (...args) => {
            const result = await countedRender.apply(mermaid, args);
            await new Promise((resolve) => setTimeout(resolve, 150));
            return result;
        };
        const drawnText = codeBox.value;
        codeBox.value = drawnText.replace('"Two"', '"Too late"');
        codeBox.dispatchEvent(new Event('input'));
        codeBox.value = drawnText;
        codeBox.dispatchEvent(new Event('input'));
    })()`;
}

async function assertAFastReturnToTheDrawnTextDropsTheDrawThatIsNotDone() {
    await openDiagramAndCountDraws();
    await executeExpression(buildFastReturnToDrawnTextScript());
    await waitMilliseconds(1000);
    assert.equal(await readLabel("B_TWO"), "Two");
}

function registerKeptDrawingRedrawsTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test.afterEach(stopTypingBurst);
    test("test_a_text_edit_draws_once", assertATextEditDrawsOnce);
    test("test_a_new_level_color_draws_once_and_shows_the_color", assertANewLevelColorDrawsOnceAndShowsTheColor);
    test("test_a_light_or_dark_switch_draws_once", assertALightOrDarkSwitchDrawsOnce);
    test("test_an_undo_draws_once", assertAnUndoDrawsOnce);
    test("test_open_file_draws_once", assertOpenFileDrawsOnce);
    test("test_a_click_after_a_change_on_disk_shows_the_new_text", assertAClickAfterAChangeOnDiskShowsTheNewText);
    test("test_a_fast_return_to_the_drawn_text_drops_the_draw_that_is_not_done", assertAFastReturnToTheDrawnTextDropsTheDrawThatIsNotDone);
}

describe("kept drawing redraws", registerKeptDrawingRedrawsTests);
