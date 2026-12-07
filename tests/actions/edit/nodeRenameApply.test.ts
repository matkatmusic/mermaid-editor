import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName } from "../../real-input.ts";
import { countWholeWord, getMoodSource, openSourceAndSelect, readSource, dispatchNodeNameKeystrokes, dispatchNodeNameThenKeyPress } from "./nodeRenameHelpers.ts";

async function assertRealTabRenamesABlockEverywhereInOneUndoStepAndKeepsItSelected() {
    await openSourceAndSelect(getMoodSource(), "B_END");
    // const historyBefore = await executeExpression("editorHistory.length");
    const historyBefore = await executeExpression<number>("editorHistory.length");
    await dispatchNodeNameThenKeyPress("FINISH", KeyName.Tab);
    const source = await readSource();
    assert.equal(countWholeWord(source, "B_END"), 0);
    assert.equal(countWholeWord(source, "B_FINISH"), 1 + 3 + 1);
    assert.ok(source.includes('"lastSelectedNodeId":"B_FINISH"'));
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_FINISH");
    assert.equal(await executeExpression("document.getElementById('nodeNameInput').value"), "FINISH");
    assert.equal(await executeExpression("editorHistory.length"), historyBefore + 1);
}

async function assertRealEnterRenamesAQuestionAndItsChoicesButNotLongerNames() {
    await openSourceAndSelect(getMoodSource(), "Q_MOOD");
    await dispatchNodeNameThenKeyPress("FEEL", KeyName.Enter);
    const source = await readSource();
    assert.equal(countWholeWord(source, "Q_MOOD"), 0);
    assert.equal(countWholeWord(source, "Q_CHOICE_MOOD_GOOD"), 0);
    assert.equal(countWholeWord(source, "Q_CHOICE_MOOD_BAD"), 0);
    assert.ok(source.includes('  Q_FEEL{"Mood?"}'));
    assert.equal(countWholeWord(source, "Q_CHOICE_FEEL_GOOD"), 2);
    assert.equal(countWholeWord(source, "Q_CHOICE_FEEL_BAD"), 2);
    assert.ok(source.includes("  class Q_FEEL,Q_MOODY question"));
    assert.equal(countWholeWord(source, "Q_MOODY"), 5);
    assert.equal(await executeExpression("selectedEditorNodeId"), "Q_FEEL");
}

async function assertRenamingAChoiceAddsTheParentNameAndRenamesOnlyThatChoice() {
    await openSourceAndSelect(getMoodSource(), "Q_CHOICE_MOOD_GOOD");
    await dispatchNodeNameThenKeyPress("FINE", KeyName.Tab);
    const source = await readSource();
    assert.equal(countWholeWord(source, "Q_CHOICE_MOOD_GOOD"), 0);
    assert.equal(countWholeWord(source, "Q_CHOICE_MOOD_FINE"), 2 + 1);
    assert.equal(countWholeWord(source, "Q_MOOD"), 5);
}

async function assertClickAwayFromNodeNameAppliesTheRename() {
    await openSourceAndSelect(getMoodSource(), "B_END");
    await dispatchNodeNameKeystrokes("FINISH");
    await dispatchMouseClickOnNode("B_START");
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(800);
    const source = await readSource();
    assert.equal(countWholeWord(source, "B_END"), 0);
    assert.equal(countWholeWord(source, "B_FINISH"), 4);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_real_tab_renames_a_block_everywhere_in_one_undo_step_and_keeps_it_selected", assertRealTabRenamesABlockEverywhereInOneUndoStepAndKeepsItSelected);
    test("test_real_enter_renames_a_question_and_its_choices_but_not_longer_names", assertRealEnterRenamesAQuestionAndItsChoicesButNotLongerNames);
    test("test_renaming_a_choice_adds_the_parent_name_and_renames_only_that_choice", assertRenamingAChoiceAddsTheParentNameAndRenamesOnlyThatChoice);
    test("test_click_away_from_node_name_applies_the_rename", assertClickAwayFromNodeNameAppliesTheRename);
}

if (import.meta.main) {
    main();
}
