import { test } from "node:test";
import assert from "node:assert/strict";

import { buildSourceWithAddedNodeClasses, buildSourceWithDefaultClassDefs, listMissingDefaultClassNames } from "./addedNodeClasses.ts";
import { findClassDef, findClassOfNode } from "./classLookup.ts";

function getAllFourClassDefs() {
    return 'classDef Decision fill:#111111,stroke:#000000\nclassDef Yes-path fill:#222222,stroke:#000000\nclassDef No-path fill:#333333,stroke:#000000\nclassDef information fill:#444444,stroke:#000000';
}

function getBlockSource() {
    return 'flowchart TD\n  B_A["A"]';
}

function getDecisionAfterBlockSource() {
    return `${getBlockSource()}\n  Q_NEW_1{{"New Decision"}}\n  Q_CHOICE_NEW_1_Y["Yes"]\n  Q_CHOICE_NEW_1_N["No"]\n  B_A --> Q_NEW_1\n  Q_NEW_1 --> Q_CHOICE_NEW_1_Y\n  Q_NEW_1 --> Q_CHOICE_NEW_1_N`;
}

function assertListMissingDefaultClassNamesNamesEveryClassOfAnEmptyDocument() {
    // A document with no classDef lines lacks all four names.
    const missingNames = listMissingDefaultClassNames(getBlockSource());
    assert.deepEqual(missingNames, ["Decision", "Yes-path", "No-path", "information"]);
}
test("test_list_missing_default_class_names_names_every_class_of_an_empty_document", assertListMissingDefaultClassNamesNamesEveryClassOfAnEmptyDocument);

function assertListMissingDefaultClassNamesIsEmptyWhenAllFourAreThere() {
    // A classDef with the right name counts, whatever its colors are.
    const missingNames = listMissingDefaultClassNames(`${getBlockSource()}\n${getAllFourClassDefs()}`);
    assert.deepEqual(missingNames, []);
}
test("test_list_missing_default_class_names_is_empty_when_all_four_are_there", assertListMissingDefaultClassNamesIsEmptyWhenAllFourAreThere);

function assertListMissingDefaultClassNamesNamesOnlyTheCommentedOutClass() {
    // A classDef that is commented out does not count.
    const source = `${getBlockSource()}\n${getAllFourClassDefs().replace('classDef No-path', '%% classDef No-path')}`;
    assert.deepEqual(listMissingDefaultClassNames(source), ["No-path"]);
}
test("test_list_missing_default_class_names_names_only_the_commented_out_class", assertListMissingDefaultClassNamesNamesOnlyTheCommentedOutClass);

function assertBuildSourceWithDefaultClassDefsAddsTheDefaultColors() {
    // Add two missing names: the lines carry the colors of the default lines.
    const source = buildSourceWithDefaultClassDefs(getBlockSource(), ["Yes-path", "information"]);
    assert.equal(findClassDef(source, "Yes-path")?.fill, "#00ff00");
    assert.equal(findClassDef(source, "information")?.fill, "#ffffff");
    assert.equal(findClassDef(source, "information")?.stroke, "#000000");
}
test("test_build_source_with_default_class_defs_adds_the_default_colors", assertBuildSourceWithDefaultClassDefsAddsTheDefaultColors);

function assertBuildSourceWithDefaultClassDefsAddsOnlyTheNamedClasses() {
    const source = buildSourceWithDefaultClassDefs(getBlockSource(), ["Yes-path"]);
    assert.deepEqual(listMissingDefaultClassNames(source), ["Decision", "No-path", "information"]);
}
test("test_build_source_with_default_class_defs_adds_only_the_named_classes", assertBuildSourceWithDefaultClassDefsAddsOnlyTheNamedClasses);

function assertNewDecisionGetsDecisionAndTwoPathClasses() {
    const source = buildSourceWithAddedNodeClasses(getBlockSource(), getDecisionAfterBlockSource());
    assert.equal(findClassOfNode(source, "Q_NEW_1"), "Decision");
    assert.equal(findClassOfNode(source, "Q_CHOICE_NEW_1_Y"), "Yes-path");
    assert.equal(findClassOfNode(source, "Q_CHOICE_NEW_1_N"), "No-path");
}
test("test_a_new_decision_gets_the_decision_class_and_the_two_path_classes", assertNewDecisionGetsDecisionAndTwoPathClasses);

function assertNewDecisionWithoutNoChoiceGetsNoNoPathClass() {
    // The filtered route view makes only the Yes choice.
    const withNoChoiceRemoved = getDecisionAfterBlockSource().replace('  Q_CHOICE_NEW_1_N["No"]\n', '');
    const after = withNoChoiceRemoved.replace('\n  Q_NEW_1 --> Q_CHOICE_NEW_1_N', '');
    const source = buildSourceWithAddedNodeClasses(getBlockSource(), after);
    assert.equal(findClassOfNode(source, "Q_CHOICE_NEW_1_Y"), "Yes-path");
    assert.ok(!source.includes("No-path"));
}
test("test_a_new_decision_without_a_no_choice_gets_no_no_path_class", assertNewDecisionWithoutNoChoiceGetsNoNoPathClass);

function assertNewDecisionWithNewChoiceGetsOnlyTheDecisionClass() {
    const after = `${getBlockSource()}\n  Q_NEW_1{{"New Decision"}}\n  Q_CHOICE_NEW_1_NEW["New choice"]\n  Q_NEW_1 --> Q_CHOICE_NEW_1_NEW\n  Q_CHOICE_NEW_1_NEW --> B_A`;
    const source = buildSourceWithAddedNodeClasses(getBlockSource(), after);
    assert.equal(findClassOfNode(source, "Q_NEW_1"), "Decision");
    assert.equal(findClassOfNode(source, "Q_CHOICE_NEW_1_NEW"), null);
}
test("test_a_new_decision_with_a_new_choice_gets_only_the_decision_class", assertNewDecisionWithNewChoiceGetsOnlyTheDecisionClass);

function assertNewStaticBlockGetsInformationClass() {
    const after = `${getBlockSource()}\n  B_NEW_1["New static block"]\n  B_A --> B_NEW_1`;
    const source = buildSourceWithAddedNodeClasses(getBlockSource(), after);
    assert.equal(findClassOfNode(source, "B_NEW_1"), "information");
    assert.equal(findClassOfNode(source, "B_A"), null);
}
test("test_a_new_static_block_gets_the_information_class", assertNewStaticBlockGetsInformationClass);
