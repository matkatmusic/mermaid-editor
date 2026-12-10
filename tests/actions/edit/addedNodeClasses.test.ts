import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { executeEditorAction, openEditorDrawer, resetEditorFixture, selectEditorNode, setEditorSource } from "../../editorHelpers.ts";
import { getEditorFixtureName } from "../../fixtures.ts";

function getBlockSource() {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B';
}

function getFourClassDefs() {
    return '\nclassDef Decision fill:#123456,stroke:#000000\nclassDef Yes-path fill:#00ff00,stroke:#000000\nclassDef No-path fill:#ff0000,stroke:#000000\nclassDef information fill:#ffffff,stroke:#000000';
}

function getDialogIsOpenExpression() {
    return "document.getElementById('missingClassDefsDialog').open";
}

async function openDocumentWithPopupAnswersOff(source: string) {
    await resetEditorFixture();
    await setEditorSource(source);
    await executeExpression("window.isMissingClassDefsDialogAnsweredNo = false");
    await executeExpression("state.isDefaultClassDefPromptDisabled = false");
    await selectEditorNode('B_A');
}

async function triggerAddBlockAndWaitForPopup() {
    await executeExpression("window.addBlockAfter(); 0");
    await waitForExpression(getDialogIsOpenExpression());
}

async function dispatchPopupButtonClick(buttonId: string) {
    await executeExpression(`document.getElementById('${buttonId}').click(); window.editorActionPromise`);
}

async function readSource() {
    return executeExpression<string>('codeBox.value');
}

async function assertDecisionWithAllFourClassDefsGetsThreeClassesAndNoPopup() {
    await openDocumentWithPopupAnswersOff(`${getBlockSource()}\nclass B_B information${getFourClassDefs()}`);
    await executeEditorAction('addQuestionAfter');
    const source = await readSource();
    assert.ok(source.includes('class Q_NEW_1 Decision'));
    assert.ok(source.includes('class Q_CHOICE_NEW_1_Y Yes-path'));
    assert.ok(source.includes('class Q_CHOICE_NEW_1_N No-path'));
    assert.ok(source.includes('classDef Decision fill:#123456'));
    assert.equal(await executeExpression(getDialogIsOpenExpression()), false);
    assert.equal(await executeExpression("document.querySelector('[id*=\"flowchart-Q_NEW_1-\"]').classList.contains('Decision')"), true);
}

async function assertStaticBlockWithNoClassDefsShowsPopupNamingTheMissingClasses() {
    await openDocumentWithPopupAnswersOff(getBlockSource());
    await triggerAddBlockAndWaitForPopup();
    assert.equal(await executeExpression("document.getElementById('missingClassDefsNames').textContent"), 'Decision, Yes-path, No-path, information');
    await dispatchPopupButtonClick('missingClassDefsNoBtn');
}

async function assertYesAddsAllFourClassDefsAndTheInformationClass() {
    await openDocumentWithPopupAnswersOff(getBlockSource());
    await triggerAddBlockAndWaitForPopup();
    await dispatchPopupButtonClick('missingClassDefsYesBtn');
    const source = await readSource();
    for (const name of ['Decision', 'Yes-path', 'No-path', 'information'])
        assert.ok(source.includes(`classDef ${name} fill:`));
    assert.ok(source.includes('class B_NEW_1 information'));
}

async function assertYesAddsOnlyTheMissingClassDefAndKeepsTheOtherColors() {
    await openDocumentWithPopupAnswersOff(`${getBlockSource()}${getFourClassDefs().replace(/\nclassDef information[^\n]*/, '')}`);
    await triggerAddBlockAndWaitForPopup();
    await dispatchPopupButtonClick('missingClassDefsYesBtn');
    const source = await readSource();
    assert.ok(source.includes('classDef Decision fill:#123456'));
    assert.ok(source.includes('classDef information fill:#ffffff'));
    assert.ok(source.includes('class B_NEW_1 information'));
}

async function assertNoAddsNeitherClassDefsNorClassAndAsksAgainOnTheNextAdd() {
    await openDocumentWithPopupAnswersOff(getBlockSource());
    await triggerAddBlockAndWaitForPopup();
    await dispatchPopupButtonClick('missingClassDefsNoBtn');
    const source = await readSource();
    assert.ok(source.includes('B_NEW_1["New block"]'));
    assert.ok(!source.includes('classDef'));
    assert.ok(!source.includes('class B_NEW_1'));
    await triggerAddBlockAndWaitForPopup();
    await dispatchPopupButtonClick('missingClassDefsNoBtn');
}

async function assertAddWithoutPopupAddsBlockWithoutClass(blockId: string) {
    await executeEditorAction('addBlockAfter');
    const source = await readSource();
    assert.ok(source.includes(`${blockId}["New block"]`));
    assert.ok(!source.includes(`class ${blockId}`));
}

async function assertDoNotAskAgainStoresTheChoiceAndSkipsPopupAndClassAfterReload() {
    await openDocumentWithPopupAnswersOff(getBlockSource());
    await triggerAddBlockAndWaitForPopup();
    await dispatchPopupButtonClick('missingClassDefsNeverBtn');
    assert.ok(!(await readSource()).includes('classDef'));
    await assertAddWithoutPopupAddsBlockWithoutClass('B_NEW_2');
    await executeExpression("state.isDefaultClassDefPromptDisabled = false");
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
    assert.equal(await executeExpression("state.isDefaultClassDefPromptDisabled"), true);
    await selectEditorNode('B_A');
    await assertAddWithoutPopupAddsBlockWithoutClass('B_NEW_3');
}

async function assertOneUndoRemovesTheNodeTheClassAndTheClassDefs() {
    await openDocumentWithPopupAnswersOff(getBlockSource());
    await triggerAddBlockAndWaitForPopup();
    await dispatchPopupButtonClick('missingClassDefsYesBtn');
    await executeEditorAction('applyEditorUndo');
    const source = await readSource();
    assert.ok(!source.includes('B_NEW_1'));
    assert.ok(!source.includes('classDef'));
    assert.ok(!source.includes('class '));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_a_new_decision_with_all_four_class_defs_gets_three_classes_and_no_popup', assertDecisionWithAllFourClassDefsGetsThreeClassesAndNoPopup);
    test('test_a_new_static_block_with_no_class_defs_shows_a_popup_naming_the_missing_classes', assertStaticBlockWithNoClassDefsShowsPopupNamingTheMissingClasses);
    test('test_yes_adds_all_four_class_defs_and_the_information_class', assertYesAddsAllFourClassDefsAndTheInformationClass);
    test('test_yes_adds_only_the_missing_class_def_and_keeps_the_other_colors', assertYesAddsOnlyTheMissingClassDefAndKeepsTheOtherColors);
    test('test_no_adds_nothing_and_the_popup_shows_again_on_the_next_add', assertNoAddsNeitherClassDefsNorClassAndAsksAgainOnTheNextAdd);
    test('test_do_not_ask_again_stores_the_choice_and_skips_popup_and_class_after_reload', assertDoNotAskAgainStoresTheChoiceAndSkipsPopupAndClassAfterReload);
    test('test_one_undo_removes_the_node_the_class_and_the_class_defs', assertOneUndoRemovesTheNodeTheClassAndTheClassDefs);
}

if (import.meta.main) {
    main();
}
