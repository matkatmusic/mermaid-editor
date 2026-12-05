import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { toggleNoteMark } from "./phone-notes-helpers.ts";

function getLongNote(): string {
    const noteLines: string[] = [];
    for (let line = 0; line < 8; line++) {
        noteLines.push(`note line ${line}`);
    }
    return noteLines.join("<br/>");
}

function getBlockNames(): string[] {
    const blockNames: string[] = [];
    for (let index = 0; index < 20; index++) {
        blockNames.push(`B_${index}`);
    }
    return blockNames;
}

function getMiddleBlockLines(blockNames: string[]): string[] {
    const middleBlockLines: string[] = [];
    for (const name of blockNames.slice(1, -1)) {
        middleBlockLines.push(`  ${name}["${name}"]`);
    }
    return middleBlockLines;
}

// Only blocks, so each row is in the top scroll area.
function getLongRouteDiagram(): string {
    const blockNames = getBlockNames();
    const middleBlockLines = getMiddleBlockLines(blockNames);
    return [
        "flowchart TD",
        `  %% ==props==: {"blockId":"B_0","note":"short"}`,
        '  B_0["B_0"]',
        ...middleBlockLines,
        `  %% ==props==: {"blockId":"B_19","note":"${getLongNote()}"}`,
        '  B_19["B_19"]',
        `  ${blockNames.join(" --> ")}`,
        "",
    ].join("\n");
}

// A tall open decision, so the bottom scroll area is full.
function getTallDecisionDiagram(): string {
    const longNote = getLongNote();
    return [
        "flowchart TD",
        `  Q_TALL{"${longNote}<br/>${longNote}"}`,
        `  %% ==props==: {"blockId":"Q_CHOICE_TALL_YES","note":"${longNote}"}`,
        '  Q_CHOICE_TALL_YES["Yes"]',
        '  Q_CHOICE_TALL_NO["No"]',
        "  Q_TALL --> Q_CHOICE_TALL_YES",
        "  Q_TALL --> Q_CHOICE_TALL_NO",
        "",
    ].join("\n");
}

async function openDiagramAtNode(diagram: string, nodeId: string) {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`renderOpenedFile('/tmp/phone-notes-scroll.mmd', ${JSON.stringify(diagram)})`);
    await waitForExpression(`document.querySelector('#phoneDiagram [data-node-id="${nodeId}"]') !== null`);
}

function isScrollAreaFull(areaId: string) {
    return executeExpression<boolean>(`document.querySelector('#${areaId}').scrollHeight > document.querySelector('#${areaId}').clientHeight`);
}

function isNoteFullyVisible(nodeId: string) {
    return executeExpression<boolean>(`(() => {
        const note = document.querySelector('#phoneDiagram .phone-note[data-note-of="${nodeId}"]');
        const area = note.closest('#phoneHistory, #phoneFooter').getBoundingClientRect();
        const box = note.getBoundingClientRect();
        return box.top >= area.top - 1 && box.bottom <= area.bottom + 1;
    })()`);
}

function isNodeFullyVisible(nodeId: string) {
    return executeExpression<boolean>(`(() => {
        const node = document.querySelector('#phoneDiagram [data-node-id="${nodeId}"]');
        const area = node.closest('#phoneHistory, #phoneFooter').getBoundingClientRect();
        const box = node.getBoundingClientRect();
        return box.top >= area.top - 1 && box.bottom <= area.bottom + 1;
    })()`);
}

function registerBottomEdgeTests(areaId: string, diagram: string, nodeId: string): void {
    async function test_assertNoteOpenedAtBottomEdgeScrollsIntoView(): Promise<void> {
        await openDiagramAtNode(diagram, nodeId);
        assert.equal(await isScrollAreaFull(areaId), true);
        await toggleNoteMark(nodeId, 1);
        assert.equal(await isNoteFullyVisible(nodeId), true);
    }

    // The note opens above its button, so it moves the node down.
    async function test_assertNoteOpenedAtBottomEdgeKeepsItsNodeInView(): Promise<void> {
        await openDiagramAtNode(diagram, nodeId);
        await toggleNoteMark(nodeId, 1);
        assert.equal(await isNodeFullyVisible(nodeId), true);
    }

    test(`test_a_note_opened_at_the_bottom_edge_of_${areaId}_scrolls_into_view`, test_assertNoteOpenedAtBottomEdgeScrollsIntoView);
    test(`test_a_note_opened_at_the_bottom_edge_of_${areaId}_keeps_its_node_in_view`, test_assertNoteOpenedAtBottomEdgeKeepsItsNodeInView);
}

async function test_assertNoteThatOpensFullyVisibleCausesNoScroll(): Promise<void> {
    await openDiagramAtNode(getLongRouteDiagram(), "B_0");
    await executeExpression("document.querySelector('#phoneHistory').scrollTop = 0");
    await toggleNoteMark("B_0", 1);
    assert.equal(await executeExpression("document.querySelector('#phoneHistory').scrollTop"), 0);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    registerBottomEdgeTests("phoneHistory", getLongRouteDiagram(), "B_19");
    registerBottomEdgeTests("phoneFooter", getTallDecisionDiagram(), "Q_CHOICE_TALL_YES");
    test("test_a_note_that_opens_fully_visible_causes_no_scroll", test_assertNoteThatOpensFullyVisibleCausesNoScroll);
}

if (import.meta.main) {
    main();
}
