// While and do-while loop diamond checks. Run alone: bun test ./tests/scripts/createMermaidLoopsWhile.test.ts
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
