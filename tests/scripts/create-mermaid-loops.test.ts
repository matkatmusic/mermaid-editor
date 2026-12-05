// Loop diamond checks. Run alone: bun test ./tests/scripts/create-mermaid-loops.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateMermaidForFile } from "../../scripts/create-mermaid/mermaid.ts";

function getMermaidHeader() {
    return '%%{init: {"flowchart": {"wrappingWidth": 100000}}}%%\nflowchart TD\n';
}

function getClassDefinitionLines() {
    return [
        'classDef fileRoot fill:#dee2e6,stroke:#495057,color:#000',
        'classDef funcDecl fill:#e5dbff,stroke:#7048e8,color:#000',
        'classDef decision fill:#fff3bf,stroke:#f08c00,color:#000',
        'classDef expression fill:#d0ebff,stroke:#1c7ed6,color:#000',
        'classDef trueBranch fill:#c3e6cb,stroke:#28a745,color:#000',
        'classDef falseBranch fill:#f5c6cb,stroke:#dc3545,color:#000',
    ].join("\n") + "\n";
}

function getForOfBoxLines() {
    return [
        'B_t_ts["t.ts"]',
        'B_return_total["return total"]',
        'B_sum["sum(list: number[])"]',
        'B_total_equals_0["let total = 0"]',
        'B_total_plus_equals_x["total += x"]',
    ].join("\n") + "\n";
}

function getForOfQuestionLines() {
    return [
        'Q_CHOICE_for_x_of_list_N["i >= list.length"]',
        'Q_CHOICE_for_x_of_list_Y["i < list.length; x = list[i];"]',
        'Q_for_x_of_list{"for (const x of list)"}',
    ].join("\n") + "\n";
}

function getForOfEdgeLines() {
    return [
        'B_sum --> B_total_equals_0 --> Q_for_x_of_list',
        'Q_for_x_of_list --> Q_CHOICE_for_x_of_list_Y --> B_total_plus_equals_x --> Q_for_x_of_list',
        'Q_for_x_of_list --> Q_CHOICE_for_x_of_list_N --> B_return_total',
    ].join("\n") + "\n";
}

function getForOfClassLines() {
    return [
        'class B_t_ts fileRoot',
        'class B_sum funcDecl',
        'class Q_for_x_of_list decision',
        'class B_return_total,B_total_equals_0,B_total_plus_equals_x expression',
        'class Q_CHOICE_for_x_of_list_Y trueBranch',
        'class Q_CHOICE_for_x_of_list_N falseBranch',
    ].join("\n") + "\n";
}

function assertForOfLoopBecomesADiamondWithABackEdge() {
    // Scenario: the sum(list) for-loop example from task 190 (without the while).  Step: call it with that function body.
    const source = 'function sum(list: number[]) {\n  let total = 0;\n  for (const x of list) {\n    total += x;\n  }\n  return total;\n}\n';
    const result = generateMermaidForFile("t.ts", source);
    // Verify: diamond id is "for_" plus computeBaseId; Y arm enters body, loops back; N arm exits after the loop.
    const expected = getMermaidHeader() + getForOfBoxLines() + getForOfQuestionLines() + getForOfEdgeLines() + getClassDefinitionLines() + getForOfClassLines();
    assert.equal(result, expected);
}
test("test_generateMermaidForFile_forOfLoopBecomesADiamondWithABackEdge", assertForOfLoopBecomesADiamondWithABackEdge);

function getClassicForBoxLines() {
    return [
        'B_u_ts["u.ts"]',
        'B_count["count()"]',
        'B_log_i["log(i)"]',
    ].join("\n") + "\n";
}

function getClassicForQuestionLines() {
    return [
        'Q_CHOICE_for_i_equals_0_i_less_than_3_i_N["i >= 3"]',
        'Q_CHOICE_for_i_equals_0_i_less_than_3_i_Y["i < 3"]',
        'Q_for_i_equals_0_i_less_than_3_i{"for (let i = 0; i < 3; i++)"}',
    ].join("\n") + "\n";
}

function getClassicForEdgeLines() {
    return [
        'B_count --> Q_for_i_equals_0_i_less_than_3_i',
        'Q_for_i_equals_0_i_less_than_3_i --> Q_CHOICE_for_i_equals_0_i_less_than_3_i_Y --> B_log_i --> Q_for_i_equals_0_i_less_than_3_i',
        'Q_for_i_equals_0_i_less_than_3_i --> Q_CHOICE_for_i_equals_0_i_less_than_3_i_N',
    ].join("\n") + "\n";
}

function getClassicForClassLines() {
    return [
        'class B_u_ts fileRoot',
        'class B_count funcDecl',
        'class Q_for_i_equals_0_i_less_than_3_i decision',
        'class B_log_i expression',
        'class Q_CHOICE_for_i_equals_0_i_less_than_3_i_Y trueBranch',
        'class Q_CHOICE_for_i_equals_0_i_less_than_3_i_N falseBranch',
    ].join("\n") + "\n";
}

function assertClassicForConditionAndItsFlippedOppositeBecomeTheChoiceLabels() {
    // Scenario: classic `for (let i = 0; i < 3; i++)` with a one-statement body and nothing after it.
    const source = 'function count() {\n  for (let i = 0; i < 3; i++) {\n    log(i);\n  }\n}\n';
    const result = generateMermaidForFile("u.ts", source);
    // Verify: _Y labels the condition, _N its flipped opposite; the loop's only open path (_N) flushes at the end.
    const expected = getMermaidHeader() + getClassicForBoxLines() + getClassicForQuestionLines() + getClassicForEdgeLines() + getClassDefinitionLines() + getClassicForClassLines();
    assert.equal(result, expected);
}
test("test_generateMermaidForFile_classicForConditionAndItsFlippedOppositeBecomeTheChoiceLabels", assertClassicForConditionAndItsFlippedOppositeBecomeTheChoiceLabels);

function getWhileBoxLines() {
    return [
        'B_v_ts["v.ts"]',
        'B_return_total["return total"]',
        'B_sum["sum(list: number[])"]',
        'B_total_equals_0["let total = 0"]',
        'B_total_equals_halve_total["total = halve(total)"]',
        'B_total_plus_equals_x["total += x"]',
    ].join("\n") + "\n";
}

function getWhileQuestionLines() {
    return [
        'Q_CHOICE_for_x_of_list_N["i >= list.length"]',
        'Q_CHOICE_for_x_of_list_Y["i < list.length; x = list[i];"]',
        'Q_CHOICE_while_total_greater_than_100_N["total <= 100"]',
        'Q_CHOICE_while_total_greater_than_100_Y["total > 100"]',
        'Q_for_x_of_list{"for (const x of list)"}',
        'Q_while_total_greater_than_100{"while (total > 100)"}',
    ].join("\n") + "\n";
}

function getWhileEdgeLines() {
    return [
        'B_sum --> B_total_equals_0 --> Q_for_x_of_list',
        'Q_for_x_of_list --> Q_CHOICE_for_x_of_list_Y --> B_total_plus_equals_x --> Q_for_x_of_list',
        'Q_for_x_of_list --> Q_CHOICE_for_x_of_list_N --> Q_while_total_greater_than_100',
        'Q_while_total_greater_than_100 --> Q_CHOICE_while_total_greater_than_100_Y --> B_total_equals_halve_total --> Q_while_total_greater_than_100',
        'Q_while_total_greater_than_100 --> Q_CHOICE_while_total_greater_than_100_N --> B_return_total',
    ].join("\n") + "\n";
}

function getWhileClassLines() {
    return [
        'class B_v_ts fileRoot',
        'class B_sum funcDecl',
        'class Q_for_x_of_list,Q_while_total_greater_than_100 decision',
        'class B_return_total,B_total_equals_0,B_total_equals_halve_total,B_total_plus_equals_x expression',
        'class Q_CHOICE_for_x_of_list_Y,Q_CHOICE_while_total_greater_than_100_Y trueBranch',
        'class Q_CHOICE_for_x_of_list_N,Q_CHOICE_while_total_greater_than_100_N falseBranch',
    ].join("\n") + "\n";
}

function assertWhileLoopBecomesADiamondWithABackEdge() {
    // Scenario: the full sum(list) example from task 190 - a for loop, then a while loop, then a return.
    const source = 'function sum(list: number[]) {\n  let total = 0;\n  for (const x of list) {\n    total += x;\n  }\n  while (total > 100) {\n    total = halve(total);\n  }\n  return total;\n}\n';
    const result = generateMermaidForFile("v.ts", source);
    // Verify: while id = "while_"+computeBaseId; _Y/_N = condition/flip; for's _N feeds while; body loops; while's _N exits to return.
    const expected = getMermaidHeader() + getWhileBoxLines() + getWhileQuestionLines() + getWhileEdgeLines() + getClassDefinitionLines() + getWhileClassLines();
    assert.equal(result, expected);
}
test("test_generateMermaidForFile_whileLoopBecomesADiamondWithABackEdge", assertWhileLoopBecomesADiamondWithABackEdge);

function getDoWhileBoxLines() {
    return [
        'B_w_ts["w.ts"]',
        'B_return_total["return total"]',
        'B_sum["sum(list: number[])"]',
        'B_total_equals_0["let total = 0"]',
        'B_total_equals_halve_total["total = halve(total)"]',
    ].join("\n") + "\n";
}

function getDoWhileQuestionLines() {
    return [
        'Q_CHOICE_while_total_greater_than_100_N["total <= 100"]',
        'Q_CHOICE_while_total_greater_than_100_Y["total > 100"]',
        'Q_while_total_greater_than_100{"while (total > 100)"}',
    ].join("\n") + "\n";
}

function getDoWhileEdgeLines() {
    return [
        'B_sum --> B_total_equals_0 --> B_total_equals_halve_total --> Q_while_total_greater_than_100',
        'Q_while_total_greater_than_100 --> Q_CHOICE_while_total_greater_than_100_Y --> B_total_equals_halve_total',
        'Q_while_total_greater_than_100 --> Q_CHOICE_while_total_greater_than_100_N --> B_return_total',
    ].join("\n") + "\n";
}

function getDoWhileClassLines() {
    return [
        'class B_w_ts fileRoot',
        'class B_sum funcDecl',
        'class Q_while_total_greater_than_100 decision',
        'class B_return_total,B_total_equals_0,B_total_equals_halve_total expression',
        'class Q_CHOICE_while_total_greater_than_100_Y trueBranch',
        'class Q_CHOICE_while_total_greater_than_100_N falseBranch',
    ].join("\n") + "\n";
}

function assertDoWhileLoopWalksTheBodyFirstThenLoopsBackOnTheCondition() {
    // Scenario: a do-while loop runs the body once, then loops back while the condition holds.
    const source = 'function sum(list: number[]) {\n  let total = 0;\n  do {\n    total = halve(total);\n  } while (total > 100);\n  return total;\n}\n';
    const result = generateMermaidForFile("w.ts", source);
    // Verify: the body chains before the diamond; Y loops back to the body; N falls through to the return.
    const expected = getMermaidHeader() + getDoWhileBoxLines() + getDoWhileQuestionLines() + getDoWhileEdgeLines() + getClassDefinitionLines() + getDoWhileClassLines();
    assert.equal(result, expected);
}
test("test_generateMermaidForFile_doWhileLoopWalksTheBodyFirstThenLoopsBackOnTheCondition", assertDoWhileLoopWalksTheBodyFirstThenLoopsBackOnTheCondition);
