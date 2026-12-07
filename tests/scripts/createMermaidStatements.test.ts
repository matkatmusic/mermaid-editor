// Behavioral checks for scripts/create-mermaid/mermaid.ts. Run alone: bun test ./tests/scripts/create-mermaid-statements.test.ts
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

function assertTopLevelStatementsChainFromFileBox() {
    // Scenario: a script with two top-level statements and no functions chains both from file box. Step: two const declarations.
    const source = 'const a = 1;\nconst b = 2;\n';
    const result = generateMermaidForFile("h.ts", source);
    // Verify: no function boxes exist; both statements chain in source order starting at the file box.
    assert.equal(
        result,
        getExpectedHeader() +
        'B_h_ts["h.ts"]\n' +
        'B_a_equals_1["const a = 1"]\n' +
        'B_b_equals_2["const b = 2"]\n' +
        'B_h_ts --> B_a_equals_1 --> B_b_equals_2\n' +
        getExpectedClassDefinitions() +
        'class B_h_ts fileRoot\n' +
        'class B_a_equals_1,B_b_equals_2 expression\n'
    );
}

function assertExpressionBodiedArrowConstChainsFromItsTopBox() {
    // Scenario: an expression-bodied arrow const gets a top box named for it, plus one chained expression box.
    const result = generateMermaidForFile("i.ts", 'const double = (x) => x * 2;\n');
    assert.equal(
        result,
        getExpectedHeader() +
        'B_i_ts["i.ts"]\n' +
        'B_double["double(x)"]\n' +
        'B_x_2["x * 2"]\n' +
        'B_double --> B_x_2\n' +
        getExpectedClassDefinitions() +
        'class B_i_ts fileRoot\n' +
        'class B_double funcDecl\n' +
        'class B_x_2 expression\n'
    );
}

function assertOperatorWordsKeywordNamesAndStringQuotesInIds() {
    // Reported bug: entry.type !== "user" produced Q_entry_"user" (type dropped, !== dropped, quotes kept).
    const source = 'function f(entry) {\n  if (entry.type !== "user") {\n    return null;\n  }\n}\n';
    const result = generateMermaidForFile("p.ts", source);
    assert.ok(result.includes("Q_entry_type_not_equals_user{"));
    // Labels escape embedded double-quotes so the renderer accepts them.
    assert.ok(result.includes('Q_entry_type_not_equals_user{"if( entry.type !== #quot;user#quot; )"}'));
}

function assertProcessExitIsTerminal() {
    const source = 'function f() {\n  process.exit(0);\n  doNext();\n}\n';
    const result = generateMermaidForFile("q.ts", source);
    assert.ok(result.includes("B_f --> B_process_exit_0\n"));
    assert.ok(!result.includes("B_process_exit_0 -->"));
}

function assertBackslashEncodedAsEntity() {
    const source = 'function f(s) {\n  for (const line of s.split("\\n")) {\n    use(line);\n  }\n}\n';
    const result = generateMermaidForFile("r.ts", source);
    assert.ok(result.includes('s.split(#quot;#92;n#quot;)'));
}

test("test_generateMermaidForFile_chainsTopLevelStatementsFromTheFileBox", assertTopLevelStatementsChainFromFileBox);
test("test_generateMermaidForFile_chainsAnExpressionBodiedArrowConstFromItsTopBox", assertExpressionBodiedArrowConstChainsFromItsTopBox);
test("test_generateMermaidForFile_mapsOperatorWordsKeepsKeywordNamesAndStripsStringQuotesInIds", assertOperatorWordsKeywordNamesAndStringQuotesInIds);
test("test_generateMermaidForFile_processExitIsTerminalAndDoesNotLinkToTheNextStatement", assertProcessExitIsTerminal);
test("test_generateMermaidForFile_encodesBackslashAsEntitySoALiteralNewlineInAStringDoesNotBreakTheLabel", assertBackslashEncodedAsEntity);
