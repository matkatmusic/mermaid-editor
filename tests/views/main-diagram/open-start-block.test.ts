import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { EDITOR_FIXTURE_NAME } from "../../fixtures.ts";

registerBrowserHooks(import.meta.url);

const CHAIN_LENGTH = 20;
const CHAIN_DECLARATIONS = Array.from({ length: CHAIN_LENGTH }, (_, index) => `  B_DEEP_${index + 1}["Deep ${index + 1}"]`);
const CHAIN_ARROWS = Array.from({ length: CHAIN_LENGTH - 1 }, (_, index) => `  B_DEEP_${index + 1} --> B_DEEP_${index + 2}`);
// The first declared block has an arrow into it, so it is not a starting block.
const ONE_START_BODY = [
    'flowchart TD',
    `  B_END["End"]`,
    `  B_START["Start"]`,
    ...CHAIN_DECLARATIONS,
    '  B_START --> B_DEEP_1',
    ...CHAIN_ARROWS,
    `  B_DEEP_${CHAIN_LENGTH} --> B_END`,
].join('\n');
// B_LOW is declared first and drawn low; the arrows name B_DEEP_1 before B_LOW.
const TWO_STARTS_BODY = [
    'flowchart TD',
    `  B_LOW["Low start"]`,
    ...CHAIN_DECLARATIONS,
    ...CHAIN_ARROWS,
    `  B_LOW --> B_DEEP_${CHAIN_LENGTH}`,
].join('\n');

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

const NO_SELECTION_AT_ZERO = { lastSelectedNodeId: null, outputScrollLeft: 0, outputScrollTop: 0, mainZoomPercent: 100 };
const NO_SELECTION_SCROLLED_AWAY = { lastSelectedNodeId: null, outputScrollLeft: 100000, outputScrollTop: 100000, mainZoomPercent: 100 };

test('test_open_with_no_saved_block_shows_the_starting_block', async () => {
    await openDiagram(ONE_START_BODY, NO_SELECTION_SCROLLED_AWAY);
    assert.equal(await isBlockInView('B_START'), true);
});

test('test_open_with_no_saved_block_selects_no_block', async () => {
    await openDiagram(ONE_START_BODY, NO_SELECTION_SCROLLED_AWAY);
    assert.equal(await executeExpression('state.selectedEditorNodeId'), null);
});

test('test_open_with_no_saved_state_shows_the_starting_block', async () => {
    await executeExpression("window.confirm = () => true");
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${EDITOR_FIXTURE_NAME}`, { method: 'PUT', body: ONE_START_BODY });
    await executeExpression(`loadDiagram(${JSON.stringify(EDITOR_FIXTURE_NAME)})`);
    assert.equal(await isBlockInView('B_START'), true);
});

test('test_open_with_two_starting_blocks_shows_the_first_one_in_the_file', async () => {
    await openDiagram(TWO_STARTS_BODY, NO_SELECTION_AT_ZERO);
    assert.equal(await isBlockInView('B_LOW'), true);
    assert.equal(await isBlockInView('B_DEEP_1'), false);
});

test('test_open_with_a_saved_block_keeps_the_saved_scroll_position', async () => {
    await openDiagram(ONE_START_BODY, { lastSelectedNodeId: 'B_DEEP_2', outputScrollLeft: 0, outputScrollTop: 150, mainZoomPercent: 100 });
    assert.equal(await executeExpression("document.getElementById('output').scrollTop"), 150);
});
