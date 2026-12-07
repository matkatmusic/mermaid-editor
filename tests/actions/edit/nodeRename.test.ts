import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName } from "../../real-input.ts";
import { getMoodSource, openSourceAndSelect, readCheck, readKindRow, readSource, dispatchNodeNameKeystrokes, dispatchNodeNameThenKeyPress } from "./nodeRenameHelpers.ts";

async function assertTypeRowChecksTheKindOfTheSelectedNodeAndNamesTheParentOfAChoice() {
    await openSourceAndSelect(getMoodSource(), "B_END");
    assert.deepEqual(await readKindRow(), { static: true, question: false, choice: false, disabled: true, parent: "" });
    await dispatchMouseClickOnNode("Q_MOOD");
    assert.deepEqual(await readKindRow(), { static: false, question: true, choice: false, disabled: true, parent: "" });
    await dispatchMouseClickOnNode("Q_CHOICE_MOOD_GOOD");
    assert.deepEqual(await readKindRow(), { static: false, question: false, choice: true, disabled: true, parent: "- parent: Q_MOOD" });
}

async function assertNodeNameBoxShowsTheNameWithoutThePrefixAndTheCheckerShowsTheFullId() {
    await openSourceAndSelect(getMoodSource(), "B_END");
    assert.equal(await executeExpression("document.getElementById('nodeNameInput').value"), "END");
    assert.equal(await readCheck(), "result: B_END");
    await dispatchMouseClickOnNode("Q_MOOD");
    assert.equal(await executeExpression("document.getElementById('nodeNameInput').value"), "MOOD");
    assert.equal(await readCheck(), "result: Q_MOOD");
    await dispatchMouseClickOnNode("Q_CHOICE_MOOD_GOOD");
    assert.equal(await executeExpression("document.getElementById('nodeNameInput').value"), "GOOD");
    assert.equal(await readCheck(), "result: Q_CHOICE_MOOD_GOOD");
}

async function assertAChoiceIdWithoutTheParentPrefixShowsEverythingAfterQChoice() {
    await openSourceAndSelect(getMoodSource().replaceAll("Q_CHOICE_MOODY_NO", "Q_CHOICE_ZED_GOOD"), "Q_CHOICE_ZED_GOOD");
    assert.equal(await executeExpression("document.getElementById('nodeNameInput').value"), "ZED_GOOD");
}

async function assertAChoiceWithoutAParentQuestionShowsParentNoneAndUsesThePlainPrefix() {
    const source = ["flowchart TD", '  B_START["Start"]', '  Q_CHOICE_LONE["Lone"]', '  B_END["End"]', "  B_START --> Q_CHOICE_LONE --> B_END"].join("\n");
    await openSourceAndSelect(source, "Q_CHOICE_LONE");
    assert.equal((await readKindRow()).parent, "parent: none");
    assert.equal(await executeExpression("document.getElementById('nodeNameInput').value"), "LONE");
    await dispatchNodeNameThenKeyPress("ALONE", KeyName.Tab);
    assert.ok((await readSource()).includes('  Q_CHOICE_ALONE["Lone"]'));
}

async function assertCheckerUpdatesOnEveryKeyStroke() {
    await openSourceAndSelect(getMoodSource(), "Q_MOOD");
    await dispatchNodeNameKeystrokes("FEEL");
    assert.equal(await readCheck(), "result: Q_FEEL");
    await dispatchNodeNameKeystrokes("A-B.C");
    assert.equal(await readCheck(), "error: node names cannot contain -, .");
    await dispatchNodeNameKeystrokes("");
    assert.equal(await readCheck(), "error: node name cannot be empty");
    await dispatchNodeNameKeystrokes("MOODY");
    assert.equal(await readCheck(), "error: Q_MOODY is already used");
}

function registerNodeRenameTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_type_row_checks_the_kind_of_the_selected_node_and_names_the_parent_of_a_choice", assertTypeRowChecksTheKindOfTheSelectedNodeAndNamesTheParentOfAChoice);
    test("test_node_name_box_shows_the_name_without_the_prefix_and_the_checker_shows_the_full_id", assertNodeNameBoxShowsTheNameWithoutThePrefixAndTheCheckerShowsTheFullId);
    test("test_a_choice_id_without_the_parent_prefix_shows_everything_after_q_choice", assertAChoiceIdWithoutTheParentPrefixShowsEverythingAfterQChoice);
    test("test_a_choice_without_a_parent_question_shows_parent_none_and_uses_the_plain_prefix", assertAChoiceWithoutAParentQuestionShowsParentNoneAndUsesThePlainPrefix);
    test("test_checker_updates_on_every_key_stroke", assertCheckerUpdatesOnEveryKeyStroke);
}

describe("node rename", registerNodeRenameTests);
