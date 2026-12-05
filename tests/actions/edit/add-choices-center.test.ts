import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
// import { triggerInspectorAction, readInspectorFocus } from "../../inspector-helpers.ts";
import { selectDestination, triggerInspectorAction, readInspectorFocus } from "../../inspector-helpers.ts";

function readPuzzleSolverRules(): string {
    return readFileSync(join(import.meta.dirname, "..", "..", "puzzle-solver-rules.fixture.mmd"), "utf8");
}

async function measureOffsetFromPaneCenter(id: string): Promise<{ x: number; y: number }> {
    const value = await executeExpression(`(() => {
    const output = document.getElementById('output');
    const pane = output.getBoundingClientRect();
    const node = document.querySelector('#diagram [id*="flowchart-${id}-"]').getBoundingClientRect();
    return {
      x: Math.abs(node.left + node.width / 2 - (pane.left + output.clientWidth / 2)),
      y: Math.abs(node.top + node.height / 2 - (pane.top + output.clientHeight / 2)),
    };
  })()`);
    return value as { x: number; y: number };
}

async function addSixChoicesAndMeasureOffsets(decisionId: string): Promise<{ id: string; x: number; y: number }[]> {
    const offsets: { id: string; x: number; y: number }[] = [];
    for (let choiceNumber = 1; choiceNumber <= 6; choiceNumber++) {
        await dispatchNodeClick(decisionId);
        await triggerInspectorAction('add-choice');
        // await waitMilliseconds(500);
        const choiceId = (await readInspectorFocus()).selectedId;
        offsets.push({ id: choiceId, ...(await measureOffsetFromPaneCenter(choiceId)) });
    }
    return offsets;
}

async function assertEachAddedChoiceIsCentered() {
    // Scenario: add a decision after a static block, add six choices; each is centered in #output.
    await resetEditorFixture();
    await setEditorSource(readPuzzleSolverRules());
    await dispatchNodeClick('B_HISTORY_COMPLETE_IN_GIT');
    // await triggerInspectorAction('add-decision-after');
    await selectDestination('new-decision');
    // await waitMilliseconds(500);
    const decisionId = (await readInspectorFocus()).selectedId;
    const offsets = await addSixChoicesAndMeasureOffsets(decisionId);
    console.log(JSON.stringify(offsets));
    for (const offset of offsets) {
        assert.ok(offset.x < 5, `${offset.id} x offset ${offset.x}`);
        assert.ok(offset.y < 5, `${offset.id} y offset ${offset.y}`);
    }
}

function registerAddChoicesCenterTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_each_added_choice_is_centered_in_the_viewport', assertEachAddedChoiceIsCentered);
}

describe("add choices center", registerAddChoicesCenterTests);
