import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";

function getChainLength() {
    return 20;
}

function getChainDeclarations() {
    const declarations: string[] = [];
    for (let index = 0; index < getChainLength(); index++) {
        declarations.push(`  B_DEEP_${index + 1}["Deep ${index + 1}"]`);
    }
    return declarations;
}

function getChainArrows() {
    const arrows: string[] = [];
    for (let index = 0; index < getChainLength() - 1; index++) {
        arrows.push(`  B_DEEP_${index + 1} --> B_DEEP_${index + 2}`);
    }
    return arrows;
}

// The first declared block has an arrow into it, so it is not a starting block.
function buildOneStartBody() {
    const wideDeclarations: string[] = [];
    const wideArrows: string[] = [];
    // The wide row puts the centred starting block out of view at scroll 0,0.
    for (let number = 1; number <= 20; number++) {
        wideDeclarations.push(`  B_WIDE_${number}["Wide ${number}"]`);
        wideArrows.push(`  Q_PICK --> B_WIDE_${number}`);
    }
    const lines = ['flowchart TD', `  B_END["End"]`, `  B_START["Start"]`, `  Q_PICK{"Pick"}`, ...wideDeclarations, ...getChainDeclarations()];
    lines.push('  B_START --> Q_PICK', ...wideArrows, '  B_WIDE_1 --> B_DEEP_1', ...getChainArrows(), `  B_DEEP_${getChainLength()} --> B_END`);
    return lines.join('\n');
}

// B_LOW is declared first and drawn low; the arrows name B_DEEP_1 before B_LOW.
function buildTwoStartsBody() {
    const lines = ['flowchart TD', `  B_LOW["Low start"]`, ...getChainDeclarations(), ...getChainArrows()];
    lines.push(`  B_LOW --> B_DEEP_${getChainLength()}`);
    return lines.join('\n');
}

async function openDiagram(body: string, viewState: object) {
    const trailer = `\n%%%%====\n%% DO NOT MODIFY - AUTOMATICALLY GENERATED DURING EVERY SAVE\n%% ${JSON.stringify(viewState)}\n%%%%====`;
    await executeExpression("window.confirm = () => true");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: 'PUT', body: body + trailer });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
}

function isBlockInView(blockId: string) {
    return executeExpression<boolean>(`(() => {
        const pane = document.getElementById('output').getBoundingClientRect();
        const block = document.querySelector('#diagram [id*="flowchart-${blockId}-"]').getBoundingClientRect();
        return block.left >= pane.left && block.right <= pane.right && block.top >= pane.top && block.bottom <= pane.bottom;
    })()`);
}

function getNoSelectionAtZero() {
    return { lastSelectedNodeId: null, outputScrollLeft: 0, outputScrollTop: 0, mainZoomPercent: 100 };
}

function getNoSelectionScrolled() {
    return { lastSelectedNodeId: null, outputScrollLeft: 300, outputScrollTop: 200, mainZoomPercent: 100 };
}

// The user's file.
function readPuzzleRules() {
    return readFileSync(join(import.meta.dirname, '..', '..', 'puzzle-solver-rules-v2.1.fixture.mmd'), 'utf8');
}

// The user's file, with the saved selected block taken out.
function readPuzzleRulesWithoutSavedBlock() {
    return readPuzzleRules().replace('"lastSelectedNodeId":"B_INCLUDE_EXCLUDE_SORT_LOOP_START"', '"lastSelectedNodeId":null');
}

async function openFileText(text: string) {
    await executeExpression("window.confirm = () => true");
    await executeExpression(`renderOpenedFile('/tmp/puzzle-solver-rules-v2.1.mmd', ${JSON.stringify(text)})`);
}

async function assertOpenWithNoSavedBlockAndScrollZeroShowsStartingBlock() {
    await openDiagram(buildOneStartBody(), getNoSelectionAtZero());
    assert.equal(await isBlockInView('B_START'), true);
    // The saved position 0,0 does not show the block, so the open moved the view.
    await executeExpression("document.getElementById('output').scrollTo({ left: 0, top: 0, behavior: 'instant' })");
    assert.equal(await isBlockInView('B_START'), false);
}

async function assertOpenWithNoSavedBlockSelectsFirstStartingBlock() {
    await openDiagram(buildOneStartBody(), getNoSelectionAtZero());
    assert.equal(await executeExpression('state.selectedEditorNodeId'), 'B_START');
}

async function assertOpenWithGoneSavedBlockSelectsFirstStartingBlock() {
    await openDiagram(buildOneStartBody(), { ...getNoSelectionAtZero(), lastSelectedNodeId: 'B_GONE' });
    assert.equal(await executeExpression('state.selectedEditorNodeId'), 'B_START');
}

async function assertOpenFileOfPuzzleRulesWithNoSavedBlockSelectsFirstStartingBlock() {
    await openFileText(readPuzzleRulesWithoutSavedBlock());
    assert.equal(await executeExpression('state.selectedEditorNodeId'), 'B_START');
}

async function assertOpenFileOfPuzzleRulesSelectsSavedBlock() {
    await openFileText(readPuzzleRules());
    assert.equal(await executeExpression('state.selectedEditorNodeId'), 'B_INCLUDE_EXCLUDE_SORT_LOOP_START');
}

async function assertOpenWithNoSavedBlockAndSavedScrollShowsStartingBlock() {
    await openDiagram(buildOneStartBody(), getNoSelectionScrolled());
    assert.equal(await isBlockInView('B_START'), true);
}

async function assertOpenWithGoneSavedBlockAndSavedScrollShowsStartingBlock() {
    await openDiagram(buildOneStartBody(), { ...getNoSelectionScrolled(), lastSelectedNodeId: 'B_GONE' });
    assert.equal(await isBlockInView('B_START'), true);
}

async function assertOpenFileOfPuzzleRulesWithNoSavedBlockShowsFirstStartingBlock() {
    await openFileText(readPuzzleRulesWithoutSavedBlock());
    assert.equal(await isBlockInView('B_START'), true);
}

async function assertOpenWithNoSavedStateShowsStartingBlock() {
    await executeExpression("window.confirm = () => true");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: 'PUT', body: buildOneStartBody() });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    assert.equal(await isBlockInView('B_START'), true);
}

async function assertOpenWithTwoStartingBlocksShowsFirstOneInFile() {
    await openDiagram(buildTwoStartsBody(), getNoSelectionAtZero());
    assert.equal(await isBlockInView('B_LOW'), true);
    assert.equal(await isBlockInView('B_DEEP_1'), false);
}

async function assertOpenWithSavedBlockKeepsSavedScrollPosition() {
    await openDiagram(buildOneStartBody(), { lastSelectedNodeId: 'B_DEEP_2', outputScrollLeft: 0, outputScrollTop: 150, mainZoomPercent: 100 });
    assert.equal(await executeExpression("document.getElementById('output').scrollTop"), 150);
}

function registerSelectionOfDiagramTests() {
    test('test_open_with_no_saved_block_and_scroll_zero_shows_the_starting_block', assertOpenWithNoSavedBlockAndScrollZeroShowsStartingBlock);
    // test('test_open_with_no_saved_block_selects_no_block', async () => {
    //     await openDiagram(ONE_START_BODY, NO_SELECTION_AT_ZERO);
    //     assert.equal(await executeExpression('state.selectedEditorNodeId'), null);
    // });
    test('test_open_with_no_saved_block_selects_the_first_starting_block', assertOpenWithNoSavedBlockSelectsFirstStartingBlock);
    test('test_open_with_a_saved_block_that_is_gone_selects_the_first_starting_block', assertOpenWithGoneSavedBlockSelectsFirstStartingBlock);
}

function registerSelectionOfFileTests() {
    test('test_open_file_of_the_puzzle_rules_with_no_saved_block_selects_its_first_starting_block', assertOpenFileOfPuzzleRulesWithNoSavedBlockSelectsFirstStartingBlock);
    test('test_open_file_of_the_puzzle_rules_selects_its_saved_block', assertOpenFileOfPuzzleRulesSelectsSavedBlock);
}

function registerSavedScrollTests() {
    // test('test_open_with_no_saved_block_restores_a_saved_scroll_that_is_not_zero', async () => {
    //     await openDiagram(ONE_START_BODY, NO_SELECTION_SCROLLED);
    //     assert.equal(await executeExpression("document.getElementById('output').scrollLeft"), 300);
    //     assert.equal(await executeExpression("document.getElementById('output').scrollTop"), 200);
    // });
    test('test_open_with_no_saved_block_and_a_saved_scroll_shows_the_starting_block', assertOpenWithNoSavedBlockAndSavedScrollShowsStartingBlock);
    test('test_open_with_a_saved_block_that_is_gone_and_a_saved_scroll_shows_the_starting_block', assertOpenWithGoneSavedBlockAndSavedScrollShowsStartingBlock);
    test('test_open_file_of_the_puzzle_rules_with_no_saved_block_shows_its_first_starting_block', assertOpenFileOfPuzzleRulesWithNoSavedBlockShowsFirstStartingBlock);
}

function registerStartingBlockViewTests() {
    test('test_open_with_no_saved_state_shows_the_starting_block', assertOpenWithNoSavedStateShowsStartingBlock);
    test('test_open_with_two_starting_blocks_shows_the_first_one_in_the_file', assertOpenWithTwoStartingBlocksShowsFirstOneInFile);
    test('test_open_with_a_saved_block_keeps_the_saved_scroll_position', assertOpenWithSavedBlockKeepsSavedScrollPosition);
}

function registerOpenStartBlockTests() {
    registerBrowserHooks(import.meta.url);
    describe("selection of the opened diagram", registerSelectionOfDiagramTests);
    describe("selection of the opened file", registerSelectionOfFileTests);
    describe("saved scroll of the opened diagram", registerSavedScrollTests);
    describe("starting block view", registerStartingBlockViewTests);
}

describe("open start block", registerOpenStartBlockTests);
