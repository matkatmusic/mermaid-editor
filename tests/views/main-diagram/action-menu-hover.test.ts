import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, send, waitForExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";
import { moveMouseOntoActionMenuItem, moveMouseAwayFromActionMenu, openActionMenuOnSelection, triggerRightClickOnEmptySpaceWithMouse } from "../../action-menu-helpers.ts";
import { getActionMenuPictures } from "../../../source/views/main-diagram/actionMenuPictures.ts";

function getDiagramSource() {
    return [
        "flowchart TD",
        '  B_ONE["One"]',
        '  B_TWO["Two"]',
        '  B_THREE["Three"]',
        '  B_LONE["Lone"]',
        "  B_ONE --> B_TWO",
        "  B_TWO --> B_THREE",
    ].join("\n");
}

async function selectBlockAfterLoadingSource(id: string) {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: "PUT", body: getDiagramSource() });
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    // The page keeps the selection and the open menu of the test before.
    await executeExpression("selectEditorNode(null); document.getElementById('viewportMenu').hidden = true");
    await dispatchMouseClickOnNode(id);
}

function readOpacityOfBlock(id: string) {
    return executeExpression<string>(`getComputedStyle(document.querySelector('#diagram [id*="flowchart-${id}-"]')).opacity`);
}

function isPictureBoxShown() {
    return executeExpression<boolean>("!document.getElementById('actionMenuPicture').hidden");
}

async function assertPictureBoxShowsPictureOfHoveredItem() {
    await selectBlockAfterLoadingSource("B_TWO");
    await openActionMenuOnSelection();
    assert.equal(await isPictureBoxShown(), false);
    await moveMouseOntoActionMenuItem("insert-static-after");
    await waitForExpression("!document.getElementById('actionMenuPicture').hidden");
    // The page writes the picture text as markup, so the expected text goes through the same parser.
    const isPictureOfItem = await executeExpression<boolean>(`(() => {
        const expected = document.createElement('div');
        expected.innerHTML = ${JSON.stringify(getActionMenuPictures()["insert-static-after"])};
        return expected.innerHTML === document.getElementById('actionMenuPicture').innerHTML;
    })()`);
    assert.equal(isPictureOfItem, true);
}

async function assertPictureBoxHidesWhenMouseLeavesItem() {
    await selectBlockAfterLoadingSource("B_TWO");
    await openActionMenuOnSelection();
    await moveMouseOntoActionMenuItem("insert-static-after");
    await waitForExpression("!document.getElementById('actionMenuPicture').hidden");
    await moveMouseAwayFromActionMenu();
    await waitForExpression("document.getElementById('actionMenuPicture').hidden");
    assert.equal(await isPictureBoxShown(), false);
}

async function assertUnchangedBlockIsDimmedThenBrightAgain() {
    await selectBlockAfterLoadingSource("B_TWO");
    await openActionMenuOnSelection();
    assert.equal(await readOpacityOfBlock("B_ONE"), "1");
    await moveMouseOntoActionMenuItem("insert-static-after");
    await waitForExpression("getComputedStyle(document.querySelector('#diagram [id*=\"flowchart-B_ONE-\"]')).opacity !== '1'");
    assert.ok(Number(await readOpacityOfBlock("B_ONE")) < 1);
    assert.ok(Number(await readOpacityOfBlock("B_LONE")) < 1);
    await moveMouseAwayFromActionMenu();
    await waitForExpression("getComputedStyle(document.querySelector('#diagram [id*=\"flowchart-B_ONE-\"]')).opacity === '1'");
    assert.equal(await readOpacityOfBlock("B_LONE"), "1");
}

async function assertSelectedAndArrowReceivingBlocksStayBright() {
    await selectBlockAfterLoadingSource("B_TWO");
    await openActionMenuOnSelection();
    await moveMouseOntoActionMenuItem("insert-static-after");
    await waitForExpression("getComputedStyle(document.querySelector('#diagram [id*=\"flowchart-B_ONE-\"]')).opacity !== '1'");
    // Insert Block After puts a new block between B_TWO and B_THREE: B_THREE gets an arrow from the new block.
    assert.equal(await readOpacityOfBlock("B_TWO"), "1");
    assert.equal(await readOpacityOfBlock("B_THREE"), "1");
}

async function assertHoverKeepsDiagramTextAndUndoList() {
    await selectBlockAfterLoadingSource("B_TWO");
    await openActionMenuOnSelection();
    const stateBefore = await executeExpression<string>("JSON.stringify([codeBox.value, state.editorHistory.length])");
    await moveMouseOntoActionMenuItem("insert-static-after");
    await waitForExpression("!document.getElementById('actionMenuPicture').hidden");
    assert.equal(await executeExpression<string>("JSON.stringify([codeBox.value, state.editorHistory.length])"), stateBefore);
    await moveMouseAwayFromActionMenu();
    assert.equal(await executeExpression<string>("JSON.stringify([codeBox.value, state.editorHistory.length])"), stateBefore);
}

async function assertStandaloneItemDimsEveryUnselectedBlock() {
    await selectBlockAfterLoadingSource("B_ONE");
    await triggerRightClickOnEmptySpaceWithMouse();
    await moveMouseOntoActionMenuItem("add-standalone-static");
    await waitForExpression("getComputedStyle(document.querySelector('#diagram [id*=\"flowchart-B_TWO-\"]')).opacity !== '1'");
    assert.equal(await readOpacityOfBlock("B_ONE"), "1");
    assert.ok(Number(await readOpacityOfBlock("B_TWO")) < 1);
    assert.ok(Number(await readOpacityOfBlock("B_THREE")) < 1);
    assert.ok(Number(await readOpacityOfBlock("B_LONE")) < 1);
}

async function assertMenuClosingRemovesDimmingAndPictureBox() {
    await selectBlockAfterLoadingSource("B_TWO");
    await openActionMenuOnSelection();
    await moveMouseOntoActionMenuItem("insert-static-after");
    await waitForExpression("!document.getElementById('actionMenuPicture').hidden");
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await waitForExpression("document.getElementById('actionMenuPicture').hidden");
    assert.equal(await readOpacityOfBlock("B_ONE"), "1");
}

function registerActionMenuHoverTests() {
    registerBrowserHooks(import.meta.url);
    test("test_the_picture_box_shows_the_picture_of_the_hovered_item", assertPictureBoxShowsPictureOfHoveredItem);
    test("test_the_picture_box_hides_when_the_mouse_leaves_the_item", assertPictureBoxHidesWhenMouseLeavesItem);
    test("test_a_block_that_the_hovered_action_does_not_change_is_dimmed_and_is_bright_again_after_the_hover", assertUnchangedBlockIsDimmedThenBrightAgain);
    test("test_the_selected_block_and_a_block_that_gets_an_arrow_stay_bright_during_the_hover", assertSelectedAndArrowReceivingBlocksStayBright);
    test("test_a_hover_does_not_change_the_diagram_text_or_the_undo_list", assertHoverKeepsDiagramTextAndUndoList);
    test("test_an_item_that_joins_a_new_block_to_nothing_dims_every_block_that_is_not_selected", assertStandaloneItemDimsEveryUnselectedBlock);
    test("test_the_menu_closing_takes_the_dimming_and_the_picture_box_away", assertMenuClosingRemovesDimmingAndPictureBox);
}

describe("action menu hover", registerActionMenuHoverTests);
