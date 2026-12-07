/* eslint-disable check-file/filename-naming-convention -- the filename matches the node-name.ts it tests */
import { test } from "node:test";
import assert from "node:assert/strict";

import { parseEditorGraph } from "./editorGraphParse.ts";
import { validateNodeName, getNodeNamePart, getParentQuestionId, getSubgraphNamePart } from "./node-name.ts";

function buildGraph() {
    const source = `flowchart TD
  Q_Ask["Ask"]
  Q_CHOICE_Ask_Yes["Yes"]
  Q_CHOICE_Lonely["Lonely"]
  B_Done["Done"]
  B_Other["Other"]
  Q_Ask --> Q_CHOICE_Ask_Yes
  Q_CHOICE_Ask_Yes --> B_Done`;
    return parseEditorGraph(source).graph;
}

function getNode(id: string) {
    return buildGraph().nodes.get(id)!;
}

function assert_parentQuestionOfAChoiceIsTheQuestionThatPointsToIt() {
    assert.equal(getParentQuestionId(buildGraph(), "Q_CHOICE_Ask_Yes"), "Q_Ask");
}

function assert_parentQuestionOfAChoiceWithNoQuestionIsUndefined() {
    assert.equal(getParentQuestionId(buildGraph(), "Q_CHOICE_Lonely"), undefined);
}

function assert_namePartOfABlockHasNoBlockPrefix() {
    assert.equal(getNodeNamePart(buildGraph(), getNode("B_Done")), "Done");
}

function assert_namePartOfAChoiceHasNoParentName() {
    assert.equal(getNodeNamePart(buildGraph(), getNode("Q_CHOICE_Ask_Yes")), "Yes");
}

function assert_namePartOfAChoiceWithNoParentHasNoChoicePrefix() {
    assert.equal(getNodeNamePart(buildGraph(), getNode("Q_CHOICE_Lonely")), "Lonely");
}

function assert_subgraphNamePartHasNoSubgraphPrefix() {
    assert.equal(getSubgraphNamePart("SG_group"), "group");
}

function assert_subgraphNamePartKeepsAnIdWithNoPrefix() {
    assert.equal(getSubgraphNamePart("group"), "group");
}

function assert_emptyNodeNameIsRefused() {
    assert.deepEqual(validateNodeName(buildGraph(), getNode("B_Done"), ""), { error: "error: node name cannot be empty" });
}

function assert_nodeNameWithASpaceIsRefused() {
    assert.deepEqual(validateNodeName(buildGraph(), getNode("B_Done"), "a b"), { error: "error: node names cannot contain space" });
}

function assert_nodeNameWithARepeatedIllegalCharacterNamesItOnce() {
    assert.deepEqual(validateNodeName(buildGraph(), getNode("B_Done"), "a-b-c!"), { error: "error: node names cannot contain -, !" });
}

function assert_unchangedNodeNameGivesTheSameId() {
    assert.deepEqual(validateNodeName(buildGraph(), getNode("B_Done"), "Done"), { fullId: "B_Done" });
}

function assert_newNodeNameGivesTheNewBlockId() {
    assert.deepEqual(validateNodeName(buildGraph(), getNode("B_Done"), "Done2"), { fullId: "B_Done2" });
}

function assert_nodeNameUsedByAnotherNodeIsRefused() {
    assert.deepEqual(validateNodeName(buildGraph(), getNode("B_Done"), "Other"), { error: "error: B_Other is already used" });
}

function assert_choiceNameGetsTheParentNameInItsId() {
    assert.deepEqual(validateNodeName(buildGraph(), getNode("Q_CHOICE_Ask_Yes"), "No"), { fullId: "Q_CHOICE_Ask_No" });
}

test("test_parent_question_of_a_choice_is_the_question_that_points_to_it", assert_parentQuestionOfAChoiceIsTheQuestionThatPointsToIt);
test("test_parent_question_of_a_choice_with_no_question_is_undefined", assert_parentQuestionOfAChoiceWithNoQuestionIsUndefined);
test("test_name_part_of_a_block_has_no_block_prefix", assert_namePartOfABlockHasNoBlockPrefix);
test("test_name_part_of_a_choice_has_no_parent_name", assert_namePartOfAChoiceHasNoParentName);
test("test_name_part_of_a_choice_with_no_parent_has_no_choice_prefix", assert_namePartOfAChoiceWithNoParentHasNoChoicePrefix);
test("test_subgraph_name_part_has_no_subgraph_prefix", assert_subgraphNamePartHasNoSubgraphPrefix);
test("test_subgraph_name_part_keeps_an_id_with_no_prefix", assert_subgraphNamePartKeepsAnIdWithNoPrefix);
test("test_empty_node_name_is_refused", assert_emptyNodeNameIsRefused);
test("test_node_name_with_a_space_is_refused", assert_nodeNameWithASpaceIsRefused);
test("test_node_name_with_a_repeated_illegal_character_names_it_once", assert_nodeNameWithARepeatedIllegalCharacterNamesItOnce);
test("test_unchanged_node_name_gives_the_same_id", assert_unchangedNodeNameGivesTheSameId);
test("test_new_node_name_gives_the_new_block_id", assert_newNodeNameGivesTheNewBlockId);
test("test_node_name_used_by_another_node_is_refused", assert_nodeNameUsedByAnotherNodeIsRefused);
test("test_choice_name_gets_the_parent_name_in_its_id", assert_choiceNameGetsTheParentNameInItsId);
