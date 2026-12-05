import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { assertEditorSourceIsSavedAndValid, dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { selectDestination, triggerInspectorAction, readInspectorFocus, readInspectorState } from "../../inspector-helpers.ts";

function getFixtureSource(): string {
    return 'flowchart TD\n  Q_Q{"Q"}\n  Q_CHOICE_Q_A["A"]\n  B_B["B"]\n  B_C["C"]\n  Q_Q --> Q_CHOICE_Q_A\n  Q_CHOICE_Q_A --> B_B\n  B_B --> B_C';
}

async function resetFixtureAndClickChoice(): Promise<number> {
    await resetEditorFixture();
    await setEditorSource(getFixtureSource());
    await dispatchNodeClick('Q_CHOICE_Q_A');
    return executeExpression<number>('editorHistory.length');
}

function assertButtonSourceIsTerminalOrphan(buttonSource: string): void {
    assert.ok(buttonSource.includes('Q_CHOICE_Q_A --> B_NEW_1'));
    assert.ok(buttonSource.includes('B_NEW_1["New static block"]'));
    assert.ok(!buttonSource.includes('Q_CHOICE_Q_A --> B_B'));
    assert.ok(buttonSource.includes('B_B --> B_C'));
}

async function assertNewStaticIsFocusedAndSaved(historyLengthBefore: number): Promise<void> {
    assert.deepEqual(await readInspectorFocus(), { activeId: 'nodeTextInput', selectedId: 'B_NEW_1' });
    assert.equal(await executeExpression('editorHistory.length'), historyLengthBefore + 1);
    await assertEditorSourceIsSavedAndValid();
}

async function executeNewStaticButtonScenario(): Promise<string> {
    const buttonHistoryLength = await resetFixtureAndClickChoice();
    await triggerInspectorAction('add-static-after');
    const buttonSource = await executeExpression<string>('codeBox.value');
    assertButtonSourceIsTerminalOrphan(buttonSource);
    assert.equal((await readInspectorState()).text, 'New static block');
    await assertNewStaticIsFocusedAndSaved(buttonHistoryLength);
    return buttonSource;
}

async function executeNewStaticDestinationScenario(buttonSource: string): Promise<void> {
    const menuHistoryLength = await resetFixtureAndClickChoice();
    await selectDestination('new-static');
    assert.equal(await executeExpression('codeBox.value'), buttonSource);
    await assertNewStaticIsFocusedAndSaved(menuHistoryLength);
}

async function assertButtonAndDestinationHaveIdenticalResults(): Promise<void> {
    const buttonSource = await executeNewStaticButtonScenario();
    await executeNewStaticDestinationScenario(buttonSource);
}

async function dispatchEnterInNodeTextInput(): Promise<void> {
    await executeExpression(`(() => { const input = document.getElementById('nodeTextInput'); input.value = 'Follow up'; input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); })()`);
    await executeExpression('window.editorActionPromise');
}

async function assertNewStaticTextEnterFocusesDestination(): Promise<void> {
    await resetEditorFixture();
    await dispatchNodeClick('B_LetGo');
    await selectDestination('new-static');
    await dispatchEnterInNodeTextInput();
    assert.ok((await executeExpression<string>('codeBox.value')).includes('B_NEW_1["Follow up"]'));
    assert.deepEqual(await readInspectorFocus(), { activeId: 'destinationInput', selectedId: 'B_NEW_1' });
    await assertEditorSourceIsSavedAndValid();
}

function registerNewStaticTests(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_new_static_button_and_destination_option_have_identical_terminal_orphan_results', assertButtonAndDestinationHaveIdenticalResults);
    test('test_new_static_text_enter_keeps_selection_and_focuses_destination', assertNewStaticTextEnterFocusesDestination);
}

describe('insert after new static', registerNewStaticTests);
