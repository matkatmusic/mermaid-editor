import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { executeCheckDiagramOnSource, getCheckDiagramScriptPath } from "./check-diagram-test-helpers.ts";

function verifyCliPointsAtExistingCheckDiagramScript(): void {
    const cli = getCheckDiagramScriptPath();
    assert.equal(basename(cli), "check-diagram.ts");
    assert.ok(existsSync(cli));
}

function verifyExecuteCheckDiagramOnSourceWritesSourceIntoReturnedFile(): void {
    const source = 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B\n';
    const { file } = executeCheckDiagramOnSource(source);
    assert.equal(basename(file), "test.mmd");
    assert.equal(readFileSync(file, "utf8"), source);
}

function verifyExecuteCheckDiagramOnSourceReturnsStatusAndStdout(): void {
    const { file, status, stdout } = executeCheckDiagramOnSource('flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_A --> B_B\n');
    assert.equal(status, 0);
    assert.equal(stdout.trim(), `OK ${file}`);
}

test("test_cli_points_at_an_existing_check_diagram_script", verifyCliPointsAtExistingCheckDiagramScript);

test("test_executeCheckDiagramOnSource_writes_the_source_into_the_returned_file", verifyExecuteCheckDiagramOnSourceWritesSourceIntoReturnedFile);

test("test_executeCheckDiagramOnSource_returns_the_status_and_stdout_of_the_check_diagram_script", verifyExecuteCheckDiagramOnSourceReturnsStatusAndStdout);
