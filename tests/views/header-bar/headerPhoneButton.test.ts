import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";
import { dispatchClickWithMouse } from "../../filteredRouteViewHelpers.ts";
import { getIsPhoneVisibleExpression, getReadDiagramWidthExpression, openFileWithViewChoices, readStyle, resetPageToDefaults, waitForTextInFile } from "./headerTweaksHelpers.ts";

async function assertClickOnPhoneButtonHidesPhoneViewAndWidensDiagramArea() {
    await resetPageToDefaults();
    const widthBefore = await executeExpression<number>(getReadDiagramWidthExpression());
    await dispatchClickWithMouse("#phoneViewBtn");
    assert.equal(await executeExpression(getIsPhoneVisibleExpression()), false);
    assert.ok(await executeExpression<number>(getReadDiagramWidthExpression()) > widthBefore + 100);
}

async function assertSecondClickOnPhoneButtonShowsPhoneViewAgain() {
    await resetPageToDefaults();
    await dispatchClickWithMouse("#phoneViewBtn");
    await dispatchClickWithMouse("#phoneViewBtn");
    assert.equal(await executeExpression(getIsPhoneVisibleExpression()), true);
}

async function assertHiddenPhoneViewIsSavedInFileAndStaysHiddenAtNextOpen() {
    await resetPageToDefaults();
    await dispatchClickWithMouse("#phoneViewBtn");
    await waitForTextInFile(getEditorFixtureName(), '"phoneViewShown":false');
    await executeExpression("loadDiagram('accountability.mmd')");
    await executeExpression(`loadDiagram('${getEditorFixtureName()}')`);
    assert.equal(await executeExpression(getIsPhoneVisibleExpression()), false);
}

async function assertPhoneViewShowsItsBlocksAfterFileOpensWithItHidden() {
    await resetPageToDefaults();
    await openFileWithViewChoices("view-choices-a.mmd", { phoneViewShown: false });
    await dispatchClickWithMouse("#phoneViewBtn");
    assert.equal(await executeExpression("[...document.querySelectorAll('#phoneDiagram [data-node-id]')].some((each) => each.getBoundingClientRect().height > 0)"), true);
}

async function assertPhoneButtonHasTextPhoneAndStyleOfDarkButton() {
    await resetPageToDefaults();
    assert.equal(await executeExpression("document.getElementById('phoneViewBtn').textContent"), "Phone");
    assert.equal(await readStyle("#phoneViewBtn"), await readStyle("#lightDarkModeBtn"));
}

async function assertPhoneButtonIsDirectlyToLeftOfDarkButton() {
    await resetPageToDefaults();
    assert.equal(await executeExpression("document.getElementById('lightDarkModeBtn').previousElementSibling.id"), "phoneViewBtn");
    const gap = await executeExpression<number>("document.getElementById('lightDarkModeBtn').getBoundingClientRect().left - document.getElementById('phoneViewBtn').getBoundingClientRect().right");
    assert.ok(gap >= 0, String(gap));
    assert.ok(gap <= 8, String(gap));
}

async function setFilteredRouteView(view: string) {
    await executeExpression(`(() => { const select = document.getElementById('filteredRouteViewSelect'); select.value = '${view}'; select.dispatchEvent(new Event('change')); })()`);
}

async function readDarkButtonGaps() {
    return executeExpression<{ edge: number; nearest: number }>(`(() => {
        const button = document.getElementById('lightDarkModeBtn').getBoundingClientRect();
        const header = document.getElementById('header');
        const others = [...header.children].filter((each) => each.id !== 'status' && each.id !== 'lightDarkModeBtn' && each.checkVisibility()).map((each) => each.getBoundingClientRect().right);
        return { edge: header.getBoundingClientRect().right - button.right, nearest: button.left - Math.max(...others) };
    })()`);
}

function createDarkButtonAtRightEdgeAssertion(view: string) {
    async function assertDarkButtonIsLastPartAtRightEdgeOfHeader() {
        await resetPageToDefaults();
        await setFilteredRouteView(view);
        const gaps = await readDarkButtonGaps();
        await setFilteredRouteView("all");
        assert.ok(Math.abs(gaps.edge - 8) <= 1, JSON.stringify(gaps));
        assert.ok(gaps.nearest >= 0, JSON.stringify(gaps));
    }
    return assertDarkButtonIsLastPartAtRightEdgeOfHeader;
}

async function assertDecisionArrowsSitInOneGroupThatLooksLikeUndoRedoGroup() {
    await resetPageToDefaults();
    assert.equal(await executeExpression("document.getElementById('previousDecisionBtn').parentElement.id"), "decisionArrowControls");
    assert.equal(await executeExpression("document.getElementById('nextDecisionBtn').parentElement.id"), "decisionArrowControls");
    assert.equal(await readStyle("#decisionArrowControls"), await readStyle("#editorHistoryControls"));
    await executeExpression("document.getElementById('editorUndoBtn').disabled = false");
    assert.equal(await readStyle("#nextDecisionBtn"), await readStyle("#editorUndoBtn"));
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_a_click_on_the_phone_button_hides_the_phone_view_and_widens_the_diagram_area", assertClickOnPhoneButtonHidesPhoneViewAndWidensDiagramArea);
    test("test_a_second_click_on_the_phone_button_shows_the_phone_view_again", assertSecondClickOnPhoneButtonShowsPhoneViewAgain);
    test("test_a_hidden_phone_view_is_saved_in_the_file_and_stays_hidden_at_the_next_open", assertHiddenPhoneViewIsSavedInFileAndStaysHiddenAtNextOpen);
    test("test_the_phone_view_shows_its_blocks_after_a_file_opens_with_it_hidden", assertPhoneViewShowsItsBlocksAfterFileOpensWithItHidden);
    test("test_the_phone_button_has_the_text_Phone_and_the_style_of_the_dark_button", assertPhoneButtonHasTextPhoneAndStyleOfDarkButton);
    test("test_the_phone_button_is_directly_to_the_left_of_the_dark_button", assertPhoneButtonIsDirectlyToLeftOfDarkButton);
    for (const view of ["all", "onePath"]) {
        test(`test_the_dark_button_is_the_last_part_at_the_right_edge_of_the_header_in_the_${view}_view`, createDarkButtonAtRightEdgeAssertion(view));
    }
    test("test_the_decision_arrows_sit_in_one_group_that_looks_like_the_undo_redo_group", assertDecisionArrowsSitInOneGroupThatLooksLikeUndoRedoGroup);
}

if (import.meta.main) {
    main();
}
