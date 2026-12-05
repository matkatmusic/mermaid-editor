import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { getDiagramAndWalkExpression, countNoteMarks, countOpenNotes, openNotesDiagram, toggleNoteMark } from "./phone-notes-helpers.ts";

interface NoteEdges {
    gap: number;
    rowGap: number;
    left: number;
    right: number;
}

async function test_assertBlockWithNoteShowsNoteMark(): Promise<void> {
    await openNotesDiagram();
    assert.equal(await countNoteMarks("B_A"), 1);
    assert.equal(await countOpenNotes("B_A"), 0);
}

async function test_assertBlockWithoutNoteShowsNoNoteMark(): Promise<void> {
    await openNotesDiagram();
    assert.equal(await countNoteMarks("B_B"), 0);
}

async function getNoteEdges(nodeId: string): Promise<NoteEdges> {
    const edgesJson = await executeExpression<string>(`JSON.stringify((() => {
        const block = document.querySelector('#phoneDiagram [data-node-id="${nodeId}"]').getBoundingClientRect();
        const row = document.querySelector('#phoneDiagram .phone-note-mark[data-note-of="${nodeId}"]').parentElement.getBoundingClientRect();
        const note = document.querySelector('#phoneDiagram .phone-note[data-note-of="${nodeId}"]').getBoundingClientRect();
        return { gap: row.top - note.bottom, rowGap: block.top - row.bottom, left: note.left - block.left, right: note.right - block.right };
    })())`);
    return JSON.parse(edgesJson) as NoteEdges;
}

function assertNoteEdgesTouchRowAndMatchNodeWidth(edges: NoteEdges): void {
    const isGapAtLeastZero = edges.gap >= 0;
    const isGapAtMostOne = edges.gap <= 1;
    const isGapInRange = isGapAtLeastZero && isGapAtMostOne;
    assert.ok(isGapInRange, JSON.stringify(edges));
    const isRowGapAtLeastZero = edges.rowGap >= 0;
    const isRowGapAtMostOne = edges.rowGap <= 1;
    const isRowGapInRange = isRowGapAtLeastZero && isRowGapAtMostOne;
    assert.ok(isRowGapInRange, JSON.stringify(edges));
    const isLeftEdgeAligned = Math.abs(edges.left) <= 1;
    const isRightEdgeAligned = Math.abs(edges.right) <= 1;
    const areBothEdgesAligned = isLeftEdgeAligned && isRightEdgeAligned;
    assert.ok(areBothEdgesAligned, JSON.stringify(edges));
}

// The note opens above its button row, and the row stands directly above the node.
async function test_assertTapShowsNoteAboveButtonInNodeWidth(nodeId: string): Promise<void> {
    await openNotesDiagram();
    await toggleNoteMark(nodeId, 1);
    assertNoteEdgesTouchRowAndMatchNodeWidth(await getNoteEdges(nodeId));
}

async function test_assertAnsweredDecisionKeepsChosenChoiceFirstAndShowsNote(): Promise<void> {
    await openNotesDiagram();
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=Q_CHOICE_ASK_YES]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-choice-chosen') !== null");
    await toggleNoteMark("Q_CHOICE_ASK_YES", 1);
    const isChosenFirst = await executeExpression<boolean>(`(() => {
        const chosen = document.querySelector('#phoneDiagram .phone-choice-chosen').getBoundingClientRect();
        const declined = document.querySelector('#phoneDiagram .phone-choice-declined').getBoundingClientRect();
        return chosen.left < declined.left;
    })()`);
    assert.equal(isChosenFirst, true);
}

async function test_assertSidePathNodeShowsNote(): Promise<void> {
    await openNotesDiagram();
    await executeExpression("[...document.querySelectorAll('#phoneDiagram [data-open-toggle]')].find(el => el.textContent === '(1)').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-side-path') !== null");
    await toggleNoteMark("B_SIDE", 1);
    assert.equal(await executeExpression(`document.querySelector('#phoneDiagram .phone-side-path .phone-note[data-note-of="B_SIDE"]').textContent`), "side note");
}

async function test_assertNoteShowsLineBreaksAndCodeText(): Promise<void> {
    await openNotesDiagram();
    await toggleNoteMark("B_A", 1);
    const noteHtml = await executeExpression<string>(`document.querySelector('#phoneDiagram .phone-note[data-note-of="B_A"]').innerHTML`);
    assert.equal(noteHtml, "first line<br>use <code>bytes</code> here");
}

async function test_assertSecondTapOnMarkHidesNote(): Promise<void> {
    await openNotesDiagram();
    await toggleNoteMark("B_A", 1);
    await toggleNoteMark("B_A", 0);
}

async function test_assertTapsOnMarkChangeNeitherDiagramTextNorWalk(): Promise<void> {
    await openNotesDiagram();
    const before = await executeExpression(getDiagramAndWalkExpression());
    await toggleNoteMark("B_A", 1);
    await toggleNoteMark("B_A", 0);
    assert.equal(await executeExpression(getDiagramAndWalkExpression()), before);
}

async function test_assertTapOnChoiceMarkShowsNoteAndPicksNoChoice(): Promise<void> {
    await openNotesDiagram();
    const before = await executeExpression(getDiagramAndWalkExpression());
    await toggleNoteMark("Q_CHOICE_ASK_YES", 1);
    assert.equal(await executeExpression(getDiagramAndWalkExpression()), before);
    assert.equal(await executeExpression("document.querySelectorAll('#phoneDiagram .phone-choice-chosen').length"), 0);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_block_with_a_note_shows_a_note_mark", test_assertBlockWithNoteShowsNoteMark);
    test("test_a_block_without_a_note_shows_no_note_mark", test_assertBlockWithoutNoteShowsNoNoteMark);
    for (const [kindName, nodeId] of [["block", "B_A"], ["decision", "Q_ASK"]]) {
        test(`test_a_tap_on_the_mark_shows_the_note_above_the_button_of_the_${kindName}_in_its_width`, test_assertTapShowsNoteAboveButtonInNodeWidth.bind(null, nodeId));
    }
    test("test_an_answered_decision_keeps_the_chosen_choice_first_and_shows_its_note", test_assertAnsweredDecisionKeepsChosenChoiceFirstAndShowsNote);
    test("test_a_node_of_a_side_path_shows_its_note", test_assertSidePathNodeShowsNote);
    test("test_the_note_shows_line_breaks_and_code_text", test_assertNoteShowsLineBreaksAndCodeText);
    test("test_a_second_tap_on_the_mark_hides_the_note", test_assertSecondTapOnMarkHidesNote);
    test("test_taps_on_a_mark_change_neither_the_diagram_text_nor_the_walk", test_assertTapsOnMarkChangeNeitherDiagramTextNorWalk);
    test("test_a_tap_on_the_mark_of_a_choice_shows_its_note_and_picks_no_choice", test_assertTapOnChoiceMarkShowsNoteAndPicksNoChoice);
}

if (import.meta.main) {
    main();
}
