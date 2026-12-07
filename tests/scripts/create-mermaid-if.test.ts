// If/else diamond checks. Run alone: bun test ./tests/scripts/create-mermaid-if.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateMermaidForFile } from "../../scripts/create-mermaid/mermaid.ts";

function getExpectedHeader(): string {
    return '%%{init: {"flowchart": {"wrappingWidth": 100000}}}%%\nflowchart TD\n';
}

function getExpectedClassDefinitions(): string {
    return 'classDef fileRoot fill:#dee2e6,stroke:#495057,color:#000\n' +
        'classDef funcDecl fill:#e5dbff,stroke:#7048e8,color:#000\n' +
        'classDef decision fill:#fff3bf,stroke:#f08c00,color:#000\n' +
        'classDef expression fill:#d0ebff,stroke:#1c7ed6,color:#000\n' +
        'classDef trueBranch fill:#c3e6cb,stroke:#28a745,color:#000\n' +
        'classDef falseBranch fill:#f5c6cb,stroke:#dc3545,color:#000\n';
}

function getEarlyReturnExpectedDeclarations(): string {
    return 'B_p_ts["p.ts"]\n' +
        'B_load["load(path: string)"]\n' +
        'B_raw_equals_read_path["const raw = read(path)"]\n' +
        'B_return["return null"]\n' +
        'B_return_parse_raw["return parse(raw)"]\n' +
        'Q_CHOICE_not_exists_path_N["FALSE"]\n' +
        'Q_CHOICE_not_exists_path_Y["TRUE"]\n' +
        'Q_not_exists_path{"if( !exists(path) )"}\n';
}

function getEarlyReturnExpectedEdges(): string {
    return 'B_load --> Q_not_exists_path\n' +
        'Q_not_exists_path --> Q_CHOICE_not_exists_path_Y --> B_return\n' +
        'Q_not_exists_path --> Q_CHOICE_not_exists_path_N --> B_raw_equals_read_path --> B_return_parse_raw\n';
}

function getEarlyReturnExpectedClassAssignments(): string {
    return 'class B_p_ts fileRoot\n' +
        'class B_load funcDecl\n' +
        'class Q_not_exists_path decision\n' +
        'class B_raw_equals_read_path,B_return,B_return_parse_raw expression\n' +
        'class Q_CHOICE_not_exists_path_Y trueBranch\n' +
        'class Q_CHOICE_not_exists_path_N falseBranch\n';
}

function getIfElseExpectedDeclarations(): string {
    return 'B_r_ts["r.ts"]\n' +
        'B_doA["doA()"]\n' +
        'B_doB["doB()"]\n' +
        'B_doNext["doNext()"]\n' +
        'B_g["g(flag)"]\n' +
        'Q_CHOICE_flag_N["FALSE"]\n' +
        'Q_CHOICE_flag_Y["TRUE"]\n' +
        'Q_flag{"if( flag )"}\n';
}

function getIfElseExpectedEdges(): string {
    return 'B_g --> Q_flag\n' +
        'Q_flag --> Q_CHOICE_flag_Y --> B_doA --> B_doNext\n' +
        'Q_flag --> Q_CHOICE_flag_N --> B_doB --> B_doNext\n';
}

function getIfElseExpectedClassAssignments(): string {
    return 'class B_r_ts fileRoot\n' +
        'class B_g funcDecl\n' +
        'class Q_flag decision\n' +
        'class B_doA,B_doB,B_doNext expression\n' +
        'class Q_CHOICE_flag_Y trueBranch\n' +
        'class Q_CHOICE_flag_N falseBranch\n';
}

function assertEarlyReturnIfBecomesDiamondWithTwoChoices(): void {
    // Scenario: the load(path) example — an if with only a then-arm that returns, followed by two more statements.
    const source = 'function load(path: string) {\n  if (!exists(path)) {\n    return null;\n  }\n  const raw = read(path);\n  return parse(raw);\n}\n';
    const result = generateMermaidForFile("p.ts", source);
    // Verify: diamond and choice ids come from computeBaseId; the Y arm returns; the N arm (no else) falls through.
    assert.equal(
        result,
        getExpectedHeader() + getEarlyReturnExpectedDeclarations() + getEarlyReturnExpectedEdges() +
        getExpectedClassDefinitions() + getEarlyReturnExpectedClassAssignments()
    );
}

function assertIfElseArmsRejoinAtStatementAfterIf(): void {
    // Scenario: an if/else where neither arm returns; both rejoin at one next-statement box, declared once, referenced twice.
    const source = 'function g(flag) {\n  if (flag) {\n    doA();\n  } else {\n    doB();\n  }\n  doNext();\n}\n';
    const result = generateMermaidForFile("r.ts", source);
    // Verify: doNext() is declared once; both Y-arm and N-arm chains end with "--> B_doNext"; bare identifier's opposite is "!(text)".
    assert.equal(
        result,
        getExpectedHeader() + getIfElseExpectedDeclarations() + getIfElseExpectedEdges() +
        getExpectedClassDefinitions() + getIfElseExpectedClassAssignments()
    );
}

test("test_generateMermaidForFile_parsesAnIfWithEarlyReturnIntoADiamondWithTwoChoices", assertEarlyReturnIfBecomesDiamondWithTwoChoices);
test("test_generateMermaidForFile_bothIfElseArmsRejoinAtTheStatementAfterTheIf", assertIfElseArmsRejoinAtStatementAfterIf);
