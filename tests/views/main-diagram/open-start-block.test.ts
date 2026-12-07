import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";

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

async function openDiagram(body: string, viewState: object) {
    const trailer = `\n%%%%====\n%% DO NOT MODIFY - AUTOMATICALLY GENERATED DURING EVERY SAVE\n%% ${JSON.stringify(viewState)}\n%%%%====`;
    await executeExpression("window.confirm = () => true");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: 'PUT', body: body + trailer });
    await executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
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

function registerOpenStartBlockTests() {
    registerBrowserHooks(import.meta.url);
    describe("selection of the opened diagram", registerSelectionOfDiagramTests);
    describe("selection of the opened file", registerSelectionOfFileTests);
}

describe("open start block", registerOpenStartBlockTests);
