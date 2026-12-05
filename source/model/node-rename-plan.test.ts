import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEditorGraph } from "./editor-graph-parse.ts";
import { buildRenamePlan, buildRenamedSource } from "./node-rename-plan.ts";

function getSource(): string {
    return [
        "flowchart TD",
        '  B_Start["Start"]',
        '  B_Other["Other"]',
        '  Q_Q1{"Ready?"}',
        '  Q_CHOICE_Q1_YES["Yes"]',
        "  B_Start --> Q_Q1",
        "  Q_Q1 --> Q_CHOICE_Q1_YES",
    ].join("\n");
}

function assertBuildRenamePlanRefusesAnEmptyIdentifier() {
    const { graph } = parseEditorGraph(getSource());
    assert.deepEqual(buildRenamePlan(graph, "B_Start", ""), { error: "The identifier can not be empty." });
}

function assertBuildRenamePlanRefusesAnIdentifierWithoutTheKindPrefix() {
    const { graph } = parseEditorGraph(getSource());
    assert.deepEqual(buildRenamePlan(graph, "B_Start", "X_Start"), { error: "The identifier must start with B_" });
}

function assertBuildRenamePlanRefusesAnIdentifierThatIsAlreadyUsed() {
    const { graph } = parseEditorGraph(getSource());
    assert.deepEqual(buildRenamePlan(graph, "B_Start", "B_Other"), { error: "The identifier B_Other is already used." });
}

function assertBuildRenamePlanRenamesTheChoicesOfARenamedQuestion() {
    const { graph } = parseEditorGraph(getSource());
    const plan = buildRenamePlan(graph, "Q_Q1", "Q_Ready");
    assert.deepEqual(plan, { renames: new Map([["Q_Q1", "Q_Ready"], ["Q_CHOICE_Q1_YES", "Q_CHOICE_Ready_YES"]]) });
}

function assertBuildRenamedSourceRenamesWholeWordsOnly() {
    const renamed = buildRenamedSource("B_Start --> B_StartMore", new Map([["B_Start", "B_Begin"]]));
    assert.equal(renamed, "B_Begin --> B_StartMore");
}

test("test_build_rename_plan_refuses_an_empty_identifier", assertBuildRenamePlanRefusesAnEmptyIdentifier);
test("test_build_rename_plan_refuses_an_identifier_without_the_kind_prefix", assertBuildRenamePlanRefusesAnIdentifierWithoutTheKindPrefix);
test("test_build_rename_plan_refuses_an_identifier_that_is_already_used", assertBuildRenamePlanRefusesAnIdentifierThatIsAlreadyUsed);
test("test_build_rename_plan_renames_the_choices_of_a_renamed_question", assertBuildRenamePlanRenamesTheChoicesOfARenamedQuestion);
test("test_build_renamed_source_renames_whole_words_only", assertBuildRenamedSourceRenamesWholeWordsOnly);
