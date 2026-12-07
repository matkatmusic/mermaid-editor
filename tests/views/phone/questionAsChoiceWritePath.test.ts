import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

function getSingleChoiceNodeLines(): string[] {
    return [
        'flowchart TD',
        '  Q_A{"First?"}',
        '  Q_CHOICE_A_GO["go"]',
        '  Q_CHOICE_A_STOP["stop"]',
        '  Q_SINGLE{"Only one way?"}',
        '  Q_CHOICE_SINGLE_ONLY["only"]',
        '  Q_FINAL{"Final?"}',
        '  Q_CHOICE_FINAL_YES["yes"]',
        '  Q_CHOICE_FINAL_NO["no"]',
        '  B_END["End"]',
    ];
}

function getSingleChoiceEdgeLines(): string[] {
    return [
        '  Q_A --> Q_CHOICE_A_GO --> Q_SINGLE',
        '  Q_A --> Q_CHOICE_A_STOP --> B_END',
        '  Q_SINGLE --> Q_CHOICE_SINGLE_ONLY --> Q_FINAL',
        '  Q_FINAL --> Q_CHOICE_FINAL_YES --> B_END',
        '  Q_FINAL --> Q_CHOICE_FINAL_NO --> B_END',
    ];
}

function getSingleChoiceFixture(): string {
    return [...getSingleChoiceNodeLines(), ...getSingleChoiceEdgeLines()].join('\n');
}

async function fetchWrittenPathSource(): Promise<string> {
    // Step: the status line names the file just written.
    const status: string = await executeExpression("document.getElementById('status').textContent");
    const writtenName = status.replace('Wrote ', '');
    const response = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${writtenName}`);
    return await response.text();
}

async function test_assertWritePathKeepsAutoPickedSingleChoiceStep(): Promise<void> {
    await resetEditorFixture();
    await setEditorSource(getSingleChoiceFixture());
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_A_GO\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await waitForRender();
    await executeExpression("document.querySelector('#phoneTopBar [data-write-path]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    // await waitMilliseconds(500);
    await waitForExpression(`document.getElementById('status').textContent.startsWith('Wrote ')`);
    const pathSource = await fetchWrittenPathSource();
    assert.ok(pathSource.includes('%%   Only one way? -> only\n'), pathSource);
    assert.ok(pathSource.includes('  Q_SINGLE{"Only one way?"}\n'), pathSource);
    assert.ok(pathSource.includes('  Q_SINGLE --> Q_CHOICE_SINGLE_ONLY\n'), pathSource);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_write_path_keeps_the_auto_picked_single_choice_step', test_assertWritePathKeepsAutoPickedSingleChoiceStep);
}

if (import.meta.main) {
    main();
}
