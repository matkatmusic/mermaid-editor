import { executeExpression, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture } from "../../editor-helpers.ts";

function getNotesDiagramBlockLines() {
    return [
        '  %% ==props==: {"blockId":"B_A","note":"first line<br/>use `bytes` here"}',
        '  B_A["A"]',
        '  B_B["B"]',
        '  %% ==props==: {"blockId":"Q_ASK","note":"about the question"}',
        '  Q_ASK{"Ask?"}',
        '  %% ==props==: {"blockId":"Q_CHOICE_ASK_YES","note":"why yes"}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  Q_CHOICE_ASK_NO["No"]',
        '  B_END["End"]',
        '  %% ==props==: {"blockId":"B_SIDE","note":"side note"}',
        '  B_SIDE["Side"]',
    ];
}

function getNotesDiagramEdgeLines() {
    return [
        "  B_SIDE --> B_B",
        "  B_A --> B_B --> Q_ASK",
        "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
        "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
    ];
}

export function getNotesDiagramText() {
    return ["flowchart TD", ...getNotesDiagramBlockLines(), ...getNotesDiagramEdgeLines(), ""].join("\n");
}

// Reads what a view change must not touch.
export function getDiagramAndWalkExpression() {
    return "JSON.stringify([codeBox.value, editorHistory.length, phonePath])";
}

// A load starts the phone walk at B_A.
export async function openNotesDiagram() {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`renderOpenedFile('/tmp/phone-notes.mmd', ${JSON.stringify(getNotesDiagramText())})`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]')?.dataset.nodeId === 'B_A'");
}

export function countNoteMarks(nodeId: string) {
    return executeExpression<number>(`document.querySelectorAll('#phoneDiagram .phone-note-mark[data-note-of="${nodeId}"]').length`);
}

export function countOpenNotes(nodeId: string) {
    return executeExpression<number>(`document.querySelectorAll('#phoneDiagram .phone-note[data-note-of="${nodeId}"]').length`);
}

export async function toggleNoteMark(nodeId: string, expectedOpenNotes: number) {
    await executeExpression(`document.querySelector('#phoneDiagram .phone-note-mark[data-note-of="${nodeId}"]').click()`);
    await waitForExpression(`document.querySelectorAll('#phoneDiagram .phone-note[data-note-of="${nodeId}"]').length === ${expectedOpenNotes}`);
}
