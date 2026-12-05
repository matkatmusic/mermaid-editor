// Tests the side paths in the phone views: Next decision and the choice preview.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

function getTwoDecisions(): string[] {
    return [
        'Q_ONE{"One?"}',
        'Q_CHOICE_ONE_GO["Go"]',
        'Q_CHOICE_ONE_STOP["Stop"]',
        'Q_TWO{"Two?"}',
        'Q_CHOICE_TWO_YES["Yes"]',
        'Q_CHOICE_TWO_NO["No"]',
        "Q_ONE --> Q_CHOICE_ONE_GO --> B_X --> Q_TWO",
        "Q_ONE --> Q_CHOICE_ONE_STOP --> B_STOP",
        "B_SIDE --> B_X",
        "Q_TWO --> Q_CHOICE_TWO_YES --> B_YES",
        "Q_TWO --> Q_CHOICE_TWO_NO --> B_NO",
    ];
}

function getMiddleDecisionLines(): string[] {
    return [
        // The preview gives Q_MIDDLE, which has one choice, no row.
        'Q_ONE{"One?"}',
        'Q_CHOICE_ONE_GO["Go"]',
        'Q_CHOICE_ONE_STOP["Stop"]',
        'Q_MIDDLE{"Middle?"}',
        'Q_CHOICE_MIDDLE_ON["On"]',
        "Q_ONE --> Q_CHOICE_ONE_GO --> Q_MIDDLE",
        "Q_ONE --> Q_CHOICE_ONE_STOP --> B_STOP",
        "Q_MIDDLE --> Q_CHOICE_MIDDLE_ON --> B_X",
        "B_SIDE --> B_X",
    ];
}

function getEndDecisionLines(): string[] {
    return [
        // The preview opens the last decision of the chain.
        'Q_END{"End?"}',
        'Q_CHOICE_END_YES["Yes"]',
        'Q_CHOICE_END_NO["No"]',
        "B_X --> Q_END",
        "Q_END --> Q_CHOICE_END_YES --> B_YES",
        "Q_END --> Q_CHOICE_END_NO --> B_NO",
    ];
}

function getOneChoiceDecisionInTheMiddle(): string[] {
    return [...getMiddleDecisionLines(), ...getEndDecisionLines()];
}

function isNodeIdDeclared(id: string, lines: string[]): boolean {
    for (const line of lines) {
        const startsWithSquareBracket = line.startsWith(`${id}[`);
        const startsWithCurlyBrace = line.startsWith(`${id}{`);
        const declaresId = startsWithSquareBracket || startsWithCurlyBrace;
        if (declaresId) {
            return true;
        }
    }
    return false;
}

function listUndeclaredNodeIds(lines: string[]): string[] {
    const mentionedIds = [...new Set(lines.join("\n").match(/\b[BQ]_\w+/g))];
    const undeclaredIds: string[] = [];
    for (const id of mentionedIds) {
        const isDeclared = isNodeIdDeclared(id, lines);
        if (!isDeclared) {
            undeclaredIds.push(id);
        }
    }
    return undeclaredIds;
}

function buildDiagramText(lines: string[]): string {
    // The editor needs one declaration line for each node.
    const undeclaredIds = listUndeclaredNodeIds(lines);
    const declarations: string[] = [];
    for (const id of undeclaredIds) {
        declarations.push(`${id}["${id}"]`);
    }
    const indentedLines: string[] = [];
    for (const line of [...declarations, ...lines]) {
        indentedLines.push(`  ${line}`);
    }
    return ["flowchart TD", ...indentedLines, ""].join("\n");
}

async function openDiagram(lines: string[]) {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    const text = buildDiagramText(lines);
    await executeExpression(`renderOpenedFile('/tmp/phone-side-paths-focus.mmd', ${JSON.stringify(text)})`);
    await waitForExpression("document.querySelector('#diagram [id*=\"flowchart-B_X-\"]') !== null");
}

// Lists the phone items from top to bottom: node names, side button text, and "line" for each long line.
function listPhoneItems() {
    return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id], #phoneDiagram [data-open-toggle], #phoneDiagram .phone-main-arrow')].map(el => el.dataset.nodeId ?? (el.dataset.openToggle ? el.textContent : 'line')))").then(JSON.parse);
}

async function assertNextDecisionViewShowsLongLineAndSideButton() {
    await openDiagram(getTwoDecisions());
    await executeExpression("document.getElementById('nextDecisionBtn').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=Q_TWO]') !== null");
    assert.deepEqual(await listPhoneItems(), ["Q_ONE", "Q_CHOICE_ONE_GO", "Q_CHOICE_ONE_STOP", "line", "(1)", "B_X", "Q_TWO", "Q_CHOICE_TWO_YES", "Q_CHOICE_TWO_NO"]);
}

async function assertSideButtonOpensAndNextDecisionViewStays() {
    await openDiagram(getTwoDecisions());
    await executeExpression("document.getElementById('nextDecisionBtn').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-open-toggle]') !== null");
    await executeExpression("document.querySelector('#phoneDiagram [data-open-toggle]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-side-path') !== null");
    assert.deepEqual(await listPhoneItems(), ["Q_ONE", "Q_CHOICE_ONE_GO", "Q_CHOICE_ONE_STOP", "line", "B_SIDE", "hide", "B_X", "Q_TWO", "Q_CHOICE_TWO_YES", "Q_CHOICE_TWO_NO"]);
}

async function assertPreviewShowsLongLineWhenDecisionAboveBlockHasNoRow() {
    await openDiagram(getOneChoiceDecisionInTheMiddle());
    await executeExpression("phonePreviewChoiceId = 'Q_CHOICE_ONE_GO'; render()");
    assert.deepEqual(await listPhoneItems(), ["Q_ONE", "Q_CHOICE_ONE_GO", "Q_CHOICE_ONE_STOP", "line", "(1)", "B_X", "Q_END", "Q_CHOICE_END_YES", "Q_CHOICE_END_NO"]);
}

function registerPhoneSidePathsFocusTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_next_decision_view_shows_the_long_line_and_the_side_button", assertNextDecisionViewShowsLongLineAndSideButton);
    test("test_a_side_button_opens_and_the_next_decision_view_stays", assertSideButtonOpensAndNextDecisionViewStays);
    test("test_the_preview_shows_the_long_line_when_a_decision_above_the_block_has_no_row", assertPreviewShowsLongLineWhenDecisionAboveBlockHasNoRow);
}

describe("phone side paths focus", registerPhoneSidePathsFocusTests);
