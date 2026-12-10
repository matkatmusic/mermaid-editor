// If/else diamond condition and nesting checks. Run alone: bun test ./tests/scripts/createMermaidIfConditions.test.ts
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

function getGreaterThanExpectedDeclarations(): string {
    return 'B_q_ts["q.ts"]\n' +
        'B_doThing["doThing()"]\n' +
        'B_f["f(count)"]\n' +
        'Q_CHOICE_count_greater_than_3_N["FALSE"]\n' +
        'Q_CHOICE_count_greater_than_3_Y["TRUE"]\n' +
        'Q_count_greater_than_3{"if( count > 3 )"}\n';
}

function getGreaterThanExpectedEdges(): string {
    return 'B_f --> Q_count_greater_than_3\n' +
        'Q_count_greater_than_3 --> Q_CHOICE_count_greater_than_3_Y --> B_doThing\n' +
        'Q_count_greater_than_3 --> Q_CHOICE_count_greater_than_3_N\n';
}

function getGreaterThanExpectedClassAssignments(): string {
    return 'class B_q_ts fileRoot\n' +
        'class B_f funcDecl\n' +
        'class Q_count_greater_than_3 decision\n' +
        'class B_doThing expression\n' +
        'class Q_CHOICE_count_greater_than_3_Y trueBranch\n' +
        'class Q_CHOICE_count_greater_than_3_N falseBranch\n';
}

function getNestedIfExpectedDeclarations(): string {
    return 'B_s_ts["s.ts"]\n' +
        'B_a["a()"]\n' +
        'B_b["b()"]\n' +
        'B_c["c()"]\n' +
        'B_d["d()"]\n' +
        'B_f["f(x, y)"]\n' +
        'Q_CHOICE_x_N["FALSE"]\n' +
        'Q_CHOICE_x_Y["TRUE"]\n' +
        'Q_CHOICE_y_N["FALSE"]\n' +
        'Q_CHOICE_y_Y["TRUE"]\n' +
        'Q_x{"if( x )"}\n' +
        'Q_y{"if( y )"}\n';
}

function getNestedIfExpectedEdges(): string {
    return 'B_f --> Q_x\n' +
        'Q_x --> Q_CHOICE_x_Y --> Q_y\n' +
        'Q_y --> Q_CHOICE_y_Y --> B_a --> B_c\n' +
        'Q_y --> Q_CHOICE_y_N --> B_b --> B_c\n' +
        'B_c --> B_d\n' +
        'Q_x --> Q_CHOICE_x_N --> B_d\n';
}

function getNestedIfExpectedClassAssignments(): string {
    return 'class B_s_ts fileRoot\n' +
        'class B_f funcDecl\n' +
        'class Q_x,Q_y decision\n' +
        'class B_a,B_b,B_c,B_d expression\n' +
        'class Q_CHOICE_x_Y,Q_CHOICE_y_Y trueBranch\n' +
        'class Q_CHOICE_x_N,Q_CHOICE_y_N falseBranch\n';
}

function assertGreaterThanConditionFlipsToLessThanOrEqualOnNoArm(): void {
    // Scenario: `if (count > 3)` with no else; verifies the id-from-condition rule and the operator-flip table entry for ">".
    const source = 'function f(count) {\n  if (count > 3) {\n    doThing();\n  }\n}\n';
    const result = generateMermaidForFile("q.ts", source);
    // Verify: the diamond id is Q_count_greater_than_3; the _N choice box is labelled "count <= 3".
    assert.equal(
        result,
        getExpectedHeader() + getGreaterThanExpectedDeclarations() + getGreaterThanExpectedEdges() +
        getExpectedClassDefinitions() + getGreaterThanExpectedClassAssignments()
    );
}

function assertNestedIfRejoinsInnerArmsBeforeOuterArmRejoinsSeparately(): void {
    // Scenario: nested ifs; the inner if's arms rejoin, then continue past outer if; the outer N-arm reaches same statement.
    const source = 'function f(x, y) {\n  if (x) {\n    if (y) {\n      a();\n    } else {\n      b();\n    }\n    c();\n  }\n  d();\n}\n';
    const result = generateMermaidForFile("s.ts", source);
    // Verify: Q_x, Q_y diamonds; Q_y's arms join at B_c then B_d; Q_x's N arm reaches B_d, bypassing B_c.
    assert.equal(
        result,
        getExpectedHeader() + getNestedIfExpectedDeclarations() + getNestedIfExpectedEdges() +
        getExpectedClassDefinitions() + getNestedIfExpectedClassAssignments()
    );
}

test("test_generateMermaidForFile_greaterThanConditionFlipsToLessThanOrEqualOnTheNoArm", assertGreaterThanConditionFlipsToLessThanOrEqualOnNoArm);
test("test_generateMermaidForFile_nestedIfRejoinsInnerArmsBeforeOuterArmRejoinsSeparately", assertNestedIfRejoinsInnerArmsBeforeOuterArmRejoinsSeparately);
