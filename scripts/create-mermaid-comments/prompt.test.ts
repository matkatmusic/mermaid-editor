import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

function executePromptScript(fileName: string): string {
    const promptScriptPath = join(import.meta.dirname, "prompt.ts");
    const mermaidEditorDirectory = join(import.meta.dirname, "..", "..");
    return execFileSync("node", [promptScriptPath, fileName], {
        cwd: mermaidEditorDirectory,
        encoding: "utf8",
    });
}

function test_assert_prompt_lists_the_file_named_in_the_arguments() {
    const output = executePromptScript("zoom.ts");
    assert.ok(output.includes("## Files\n\n- zoom.ts\n"));
}

function test_assert_prompt_check_step_diffs_the_file_named_in_the_arguments() {
    const output = executePromptScript("zoom.ts");
    assert.ok(output.includes("git diff -U0 -- zoom.ts"));
}

test("test_prompt_lists_the_file_named_in_the_arguments", test_assert_prompt_lists_the_file_named_in_the_arguments);
test("test_prompt_check_step_diffs_the_file_named_in_the_arguments", test_assert_prompt_check_step_diffs_the_file_named_in_the_arguments);
