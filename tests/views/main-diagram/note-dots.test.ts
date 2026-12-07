import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { getEditorFixtureName } from "../../fixtures.ts";

function getDiagramBody() {
    return [
        'flowchart TD',
        '  %% ==props==: {"blockId":"B_NOTED","note":"a note"}',
        '  B_NOTED["Noted"]',
        '  B_PLAIN["Plain"]',
        '  B_NOTED --> B_PLAIN',
    ].join('\n');
}

function loadFixtureDiagram() {
    return executeExpression(`loadDiagram(${JSON.stringify(getEditorFixtureName())})`);
}

async function assertBlockWithNoteGetsOneDotAndBlockWithoutNoteGetsNone() {
    // Scenario: applyNoteDots draws one dot on the block that has a note and no dot on the other block.
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`, { method: 'PUT', body: getDiagramBody() });
    await executeAndWaitForRender(loadFixtureDiagram);
    assert.equal(await executeExpression("document.querySelectorAll('#diagram .note-dot').length"), 1);
    assert.equal(await executeExpression(`document.querySelectorAll('#diagram [id*="flowchart-B_NOTED-"] .note-dot').length`), 1);
    assert.equal(await executeExpression(`document.querySelectorAll('#diagram [id*="flowchart-B_PLAIN-"] .note-dot').length`), 0);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_a_block_with_a_note_gets_one_dot_and_a_block_without_a_note_gets_none", assertBlockWithNoteGetsOneDotAndBlockWithoutNoteGetsNone);
}

if (import.meta.main) {
    main();
}
