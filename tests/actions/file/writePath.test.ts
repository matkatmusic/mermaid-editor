import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
// import { executeExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../cdp.ts";

function getDiagramsUrl(): string {
    return `http://localhost:${SERVER_PORT}/api/diagrams`;
}

async function readDiagramNames(): Promise<string[]> {
    const response = await fetch(getDiagramsUrl());
    const names: string[] = await response.json();
    return names;
}

async function readDiagramSource(fileName: string): Promise<string> {
    const response = await fetch(`${getDiagramsUrl()}/${fileName}`);
    return await response.text();
}

async function executeWritePathClick() {
    await executeExpression("document.querySelector('#phoneTopBar [data-write-path]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
}

async function executeResetClick() {
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
}

async function assertWriteChosenPathWritesNumberedFiles() {
    // Scenario: the test server saves into its temp DIAGRAMS_DIR copy, so the real diagrams stay untouched.
    await executeResetClick();
    await executeExpression(
        "document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_THEM_DONE_SPEAKING_Y\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))"
    );
    await waitForRender();
    // Step: the first Write chosen path click writes accountability-path-0.mmd.
    await executeWritePathClick();
    await waitForExpression(`document.getElementById('status').textContent === 'Wrote accountability-path-0.mmd'`);
    const names = await readDiagramNames();
    assert.ok(names.includes("accountability-path-0.mmd"), JSON.stringify(names));
    await assertPathFileHoldsOnlyTheChosenPath();
    await assertSecondClickWritesTheNextNumber();
    await executeResetClick();
}

async function assertSecondClickWritesTheNextNumber() {
    // Step: a second click writes the next number instead of overwriting.
    await executeWritePathClick();
    await waitForExpression(`document.getElementById('status').textContent === 'Wrote accountability-path-1.mmd'`);
    const namesAfterSecond = await readDiagramNames();
    assert.ok(namesAfterSecond.includes("accountability-path-1.mmd"), JSON.stringify(namesAfterSecond));
}

async function assertPathFileHoldsOnlyTheChosenPath() {
    // Step: the file holds only the chosen path, without the untaken choice.
    const pathSource = await readDiagramSource("accountability-path-0.mmd");
    // Step: a top comment lists each decision and its chosen answer.
    assert.ok(pathSource.startsWith("%% Decisions made:\n%%   in my head: are they done speaking? -> Yes\nflowchart TD\n"), pathSource);
    // Step: the source classDef and class lines keep the path's colors.
    assert.ok(pathSource.includes("\n  classDef decision fill:#fff3b0,stroke:#b8860b\n"), pathSource);
    assert.match(pathSource, /^  class \S*\bQ_THEM_DONE_SPEAKING\b\S* decision$/m);
    assert.ok(pathSource.includes("  B_RAISE_ISSUE --> B_SELF_LISTEN"), pathSource);
    assert.ok(pathSource.includes("  Q_THEM_DONE_SPEAKING --> Q_CHOICE_THEM_DONE_SPEAKING_Y"), pathSource);
    assert.ok(!pathSource.includes("Q_CHOICE_THEM_DONE_SPEAKING_N"), pathSource);
}

async function assertWritePathWithNoAnswerWritesTheShownBlocks() {
    // Scenario: Write path is enabled with no answered decision, so the tap must write a file.
    await executeResetClick();
    assert.equal(await executeExpression("document.querySelector('#phoneTopBar [data-write-path]').disabled"), false);
    await executeExpression("document.querySelector('#phoneTopBar [data-write-path]').click()");
    // await waitMilliseconds(500);
    await waitForExpression(`document.getElementById('status').textContent === 'Wrote accountability-path-2.mmd'`);
    // Step: the third write in this file's server folder is path 2, with no decisions.
    const pathSource = await readDiagramSource("accountability-path-2.mmd");
    assert.ok(pathSource.startsWith("%% Decisions made:\n%%   none\nflowchart TD\n"), pathSource);
    assert.equal(await executeExpression("document.getElementById('errorLog').textContent"), "");
}

function registerWritePathTests() {
    registerBrowserHooks(import.meta.url);
    test("test_write_chosen_path_writes_numbered_path_files_next_to_the_diagram", assertWriteChosenPathWritesNumberedFiles);
    test("test_write_path_with_no_answer_writes_the_shown_blocks", assertWritePathWithNoAnswerWritesTheShownBlocks);
}

describe("write path", registerWritePathTests);
