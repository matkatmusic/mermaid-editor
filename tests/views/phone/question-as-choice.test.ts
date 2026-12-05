import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../browser-harness.ts";
// import { executeExpression, waitForRender, waitMilliseconds } from "../../cdp.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";

function getQuestionAsChoiceNodeLines(): string[] {
    return [
        'flowchart TD',
        '  Q_ABOUT{"What is the reply about, broadly?"}',
        '  Q_CHOICE_ABOUT_OTHER["other"]',
        '  Q_BROAD_INFORMATION{"\'information\'"}',
        '  Q_CHOICE_BROAD_INFORMATION_PASS["> threshold"]',
        '  Q_CHOICE_BROAD_INFORMATION_FAIL["≤ threshold"]',
        '  B_DO_NOT_BLOCK["Do not block"]',
        '  B_END["End"]',
    ];
}

function getQuestionAsChoiceEdgeLines(): string[] {
    return [
        '  Q_ABOUT --> Q_BROAD_INFORMATION',
        '  Q_ABOUT --> Q_CHOICE_ABOUT_OTHER --> B_END',
        '  Q_BROAD_INFORMATION --> Q_CHOICE_BROAD_INFORMATION_PASS',
        '  Q_BROAD_INFORMATION --> Q_CHOICE_BROAD_INFORMATION_FAIL --> B_DO_NOT_BLOCK',
    ];
}

function getQuestionAsChoiceFixture(): string {
    return [...getQuestionAsChoiceNodeLines(), ...getQuestionAsChoiceEdgeLines()].join('\n');
}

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

function getSingleChoiceToBlockFixture(): string {
    return [
        'flowchart TD',
        '  Q_A{"First?"}',
        '  Q_CHOICE_A_GO["go"]',
        '  Q_CHOICE_A_STOP["stop"]',
        '  Q_ONE{"Only one way?"}',
        '  B_BLOCK_ASK["Ask it"]',
        '  B_END["End"]',
        '  Q_A --> Q_CHOICE_A_GO --> Q_ONE',
        '  Q_A --> Q_CHOICE_A_STOP --> B_END',
        '  Q_ONE --> B_BLOCK_ASK --> B_END',
    ].join('\n');
}

async function getChooseButtonLabels() {
    // const json = await executeExpression("JSON.stringify(Array.from(document.querySelectorAll('#phoneDiagram [data-choose]')).map(el => el.dataset.choose + '=' + el.textContent))");
    const json = await executeExpression<string>("JSON.stringify(Array.from(document.querySelectorAll('#phoneDiagram [data-choose]')).map(el => el.dataset.choose + '=' + el.textContent))");
    // return JSON.parse(json);
    return JSON.parse(json) as string[];
}

async function test_assertQuestionThatFollowsQuestionIsChoiceButton(): Promise<void> {
    await resetEditorFixture();
    await setEditorSource(getQuestionAsChoiceFixture());
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
    // Step: the first question shows the second question as one of its choice buttons.
    assert.deepEqual(await getChooseButtonLabels(), ["Q_BROAD_INFORMATION='information'", 'Q_CHOICE_ABOUT_OTHER=other']);
    // Step: picking it shows its own two choices.
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=\"Q_BROAD_INFORMATION\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await waitForRender();
    assert.deepEqual(await executeExpression("phonePath.slice()"), ['Q_BROAD_INFORMATION']);
    assert.deepEqual(await getChooseButtonLabels(), ['Q_CHOICE_BROAD_INFORMATION_PASS=> threshold', 'Q_CHOICE_BROAD_INFORMATION_FAIL=≤ threshold']);
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram [data-active-question]').dataset.nodeId"), 'Q_BROAD_INFORMATION');
}

async function test_assertSingleChoiceQuestionPicksItselfAndUndoSkipsIt(): Promise<void> {
    await resetEditorFixture();
    await setEditorSource(getSingleChoiceFixture());
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_A_GO\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await waitForRender();
    // Step: one tap lands on the final question; the single-choice box shows with no choice button.
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram [data-active-question]').dataset.nodeId"), 'Q_FINAL');
    assert.equal(await executeExpression("!!document.querySelector('#phoneDiagram [data-node-id=\"Q_SINGLE\"]')"), true);
    assert.equal(await executeExpression("!!document.querySelector('#phoneDiagram [data-node-id=\"Q_SINGLE\"]').closest('.phone-decision').querySelector('.phone-choice')"), false);
    assert.deepEqual(await executeExpression("phonePath.slice()"), ['Q_CHOICE_A_GO']);
    // Step: undo goes back to the last real tap.
    await executeExpression("document.querySelector('#phoneDiagram [data-undo]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await waitForRender();
    assert.equal(await executeExpression("document.querySelector('#phoneDiagram [data-active-question]').dataset.nodeId"), 'Q_A');
}

async function test_assertSingleChoiceQuestionWithBlockChildShowsBlock(): Promise<void> {
    await resetEditorFixture();
    await setEditorSource(getSingleChoiceToBlockFixture());
    await executeExpression("document.getElementById('resetBtn').click()");
    await waitForRender();
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=\"Q_CHOICE_A_GO\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await waitForRender();
    assert.equal(await executeExpression("!!document.querySelector('#phoneDiagram .phone-block[data-node-id=\"B_BLOCK_ASK\"]')"), true);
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
    test('test_a_question_that_follows_a_question_is_a_choice_button_that_opens_its_own_choices', test_assertQuestionThatFollowsQuestionIsChoiceButton);
    test('test_a_single_choice_question_picks_its_choice_itself_and_undo_skips_it', test_assertSingleChoiceQuestionPicksItselfAndUndoSkipsIt);
    test('test_a_single_choice_question_whose_child_is_a_block_shows_that_block', test_assertSingleChoiceQuestionWithBlockChildShowsBlock);
    test('test_write_path_keeps_the_auto_picked_single_choice_step', test_assertWritePathKeepsAutoPickedSingleChoiceStep);
}

if (import.meta.main) {
    main();
}
