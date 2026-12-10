// Import-path label checks. Run alone: bun test ./tests/scripts/create-mermaid-imports.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateMermaidForFile } from "../../scripts/create-mermaid/mermaid.ts";

function getDiagramHeader(): string {
    return '%%{init: {"flowchart": {"wrappingWidth": 100000}}}%%\nflowchart TD\n';
}

function getClassDefinitions(): string {
    return 'classDef fileRoot fill:#dee2e6,stroke:#495057,color:#000\n' +
        'classDef funcDecl fill:#e5dbff,stroke:#7048e8,color:#000\n' +
        'classDef decision fill:#fff3bf,stroke:#f08c00,color:#000\n' +
        'classDef expression fill:#d0ebff,stroke:#1c7ed6,color:#000\n' +
        'classDef trueBranch fill:#c3e6cb,stroke:#28a745,color:#000\n' +
        'classDef falseBranch fill:#f5c6cb,stroke:#dc3545,color:#000\n';
}

function assertConstAssignmentCallGetsImportPathLabel(): void {
    // Scenario: a const-assignment call to a relative import gets a second label line; a property-access call to global doesn't.
    const source = 'import { readTask } from "../shared/tasks.ts";\nfunction main() { const t = readTask(1); console.log(t); }\n';
    const result = generateMermaidForFile("j.ts", source);
    // Verify: readTask call box gains <br/>../shared/tasks.ts; console.log box gains no second line; import declaration produces no box.
    const diagramBoxes =
        'B_j_ts["j.ts"]\n' +
        'B_console_log_t["console.log(t)"]\n' +
        'B_main["main()"]\n' +
        'B_t_equals_readTask_1["const t = readTask(1)<br/>../shared/tasks.ts"]\n' +
        'B_main --> B_t_equals_readTask_1 --> B_console_log_t\n';
    const classAssignments = 'class B_j_ts fileRoot\nclass B_main funcDecl\nclass B_console_log_t,B_t_equals_readTask_1 expression\n';
    assert.equal(result, getDiagramHeader() + diagramBoxes + getClassDefinitions() + classAssignments);
}

function assertBareCallStatementGetsImportPathLabel(): void {
    // Scenario: a bare call statement to a relative-imported function gets the import path as a second label line.
    const source = 'import { setup } from "./setup.ts";\nfunction g() { setup(); }\n';
    const result = generateMermaidForFile("k.ts", source);
    // Verify: the setup() call box gains <br/>./setup.ts.
    const diagramBoxes =
        'B_k_ts["k.ts"]\n' +
        'B_g["g()"]\n' +
        'B_setup["setup()<br/>./setup.ts"]\n' +
        'B_g --> B_setup\n';
    const classAssignments = 'class B_k_ts fileRoot\nclass B_g funcDecl\nclass B_setup expression\n';
    assert.equal(result, getDiagramHeader() + diagramBoxes + getClassDefinitions() + classAssignments);
}

function assertReturnCallGetsImportPathLabel(): void {
    // Scenario: a return statement whose expression is a relative-imported call gets the import path as a second label line.
    const source = 'import { pick } from "./pick.ts";\nfunction m() { return pick(); }\n';
    const result = generateMermaidForFile("l.ts", source);
    // Verify: the return pick() box gains <br/>./pick.ts.
    const diagramBoxes =
        'B_l_ts["l.ts"]\n' +
        'B_m["m()"]\n' +
        'B_return_pick["return pick()<br/>./pick.ts"]\n' +
        'B_m --> B_return_pick\n';
    const classAssignments = 'class B_l_ts fileRoot\nclass B_m funcDecl\nclass B_return_pick expression\n';
    assert.equal(result, getDiagramHeader() + diagramBoxes + getClassDefinitions() + classAssignments);
}

function assertAwaitCallGetsImportPathLabel(): void {
    // Scenario: an await expression statement wrapping a relative-imported call gets the import path as a second label line.
    const source = 'import { flush } from "../io.ts";\nasync function n() { await flush(); }\n';
    const result = generateMermaidForFile("m.ts", source);
    // Verify: the await flush() box gains <br/>../io.ts.
    const diagramBoxes =
        'B_m_ts["m.ts"]\n' +
        'B_flush["await flush()<br/>../io.ts"]\n' +
        'B_n["n()"]\n' +
        'B_n --> B_flush\n';
    const classAssignments = 'class B_m_ts fileRoot\nclass B_n funcDecl\nclass B_flush expression\n';
    assert.equal(result, getDiagramHeader() + diagramBoxes + getClassDefinitions() + classAssignments);
}

function assertDefaultImportCallGetsImportPathLabel(): void {
    // Scenario: a call to a default-imported function from relative specifier gets the import path as a second label line.
    const source = 'import run from "./run.ts";\nfunction q() { run(); }\n';
    const result = generateMermaidForFile("o.ts", source);
    // Verify: the run() call box gains <br/>./run.ts.
    const diagramBoxes =
        'B_o_ts["o.ts"]\n' +
        'B_q["q()"]\n' +
        'B_run["run()<br/>./run.ts"]\n' +
        'B_q --> B_run\n';
    const classAssignments = 'class B_o_ts fileRoot\nclass B_q funcDecl\nclass B_run expression\n';
    assert.equal(result, getDiagramHeader() + diagramBoxes + getClassDefinitions() + classAssignments);
}

function assertNodeModuleImportCallGetsNoSecondLabelLine(): void {
    // Scenario: a call to a function imported from a non-relative (node module) specifier gets no second label line.
    const source = 'import { execFileSync } from "node:child_process";\nfunction p() { execFileSync(); }\n';
    const result = generateMermaidForFile("n.ts", source);
    // Verify: the execFileSync() call box has no <br/> second line.
    const diagramBoxes =
        'B_n_ts["n.ts"]\n' +
        'B_execFileSync["execFileSync()"]\n' +
        'B_p["p()"]\n' +
        'B_p --> B_execFileSync\n';
    const classAssignments = 'class B_n_ts fileRoot\nclass B_p funcDecl\nclass B_execFileSync expression\n';
    assert.equal(result, getDiagramHeader() + diagramBoxes + getClassDefinitions() + classAssignments);
}

test("test_generateMermaidForFile_addsRelativeImportPathAsSecondLabelLineForAConstAssignmentCall", assertConstAssignmentCallGetsImportPathLabel);
test("test_generateMermaidForFile_addsRelativeImportPathForABareCallStatement", assertBareCallStatementGetsImportPathLabel);
test("test_generateMermaidForFile_addsRelativeImportPathForAReturnCall", assertReturnCallGetsImportPathLabel);
test("test_generateMermaidForFile_addsRelativeImportPathForAnAwaitCall", assertAwaitCallGetsImportPathLabel);
test("test_generateMermaidForFile_addsRelativeImportPathForADefaultImportCall", assertDefaultImportCallGetsImportPathLabel);
test("test_generateMermaidForFile_addsNoSecondLabelLineForANodeModuleImportCall", assertNodeModuleImportCallGetsNoSecondLabelLine);
