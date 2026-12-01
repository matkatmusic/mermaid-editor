import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const DIAGRAM_WITH_NOTES = [
    "flowchart TD",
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
    "  B_SIDE --> B_B",
    "  B_A --> B_B --> Q_ASK",
    "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
    "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
    "",
].join("\n");

// The lowest contrast that is easy to read, for normal text.
const READABLE_CONTRAST = 4.5;
// Reads what a view change must not touch.
const READ_DIAGRAM_AND_WALK = "JSON.stringify([codeBox.value, editorHistory.length, phonePath])";

// A load starts the phone walk at B_A.
async function openNotesDiagram() {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`showOpenedFile('/tmp/phone-notes.mmd', ${JSON.stringify(DIAGRAM_WITH_NOTES)})`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]')?.dataset.nodeId === 'B_A'");
}

function countNoteMarks(nodeId: string) {
    return executeExpression<number>(`document.querySelectorAll('#phoneDiagram .phone-note-mark[data-note-of="${nodeId}"]').length`);
}

function countOpenNotes(nodeId: string) {
    return executeExpression<number>(`document.querySelectorAll('#phoneDiagram .phone-note[data-note-of="${nodeId}"]').length`);
}

async function tapNoteMark(nodeId: string, expectedOpenNotes: number) {
    await executeExpression(`document.querySelector('#phoneDiagram .phone-note-mark[data-note-of="${nodeId}"]').click()`);
    await waitForExpression(`document.querySelectorAll('#phoneDiagram .phone-note[data-note-of="${nodeId}"]').length === ${expectedOpenNotes}`);
}

test("test_a_block_with_a_note_shows_a_note_mark", async () => {
    await openNotesDiagram();
    assert.equal(await countNoteMarks("B_A"), 1);
    assert.equal(await countOpenNotes("B_A"), 0);
});

test("test_a_block_without_a_note_shows_no_note_mark", async () => {
    await openNotesDiagram();
    assert.equal(await countNoteMarks("B_B"), 0);
});

for (const [kindName, nodeId] of [["block", "B_A"], ["decision", "Q_ASK"]]) {
    test(`test_a_tap_on_the_mark_shows_the_note_directly_under_the_${kindName}_in_its_width`, async () => {
        await openNotesDiagram();
        await tapNoteMark(nodeId, 1);
        const edges = await executeExpression<string>(`JSON.stringify((() => {
            const block = document.querySelector('#phoneDiagram [data-node-id="${nodeId}"]').getBoundingClientRect();
            const area = document.querySelector('#phoneDiagram .phone-note[data-note-of="${nodeId}"]').closest('.phone-note-area').getBoundingClientRect();
            const note = document.querySelector('#phoneDiagram .phone-note[data-note-of="${nodeId}"]').getBoundingClientRect();
            return { gap: area.top - block.bottom, left: note.left - block.left, right: note.right - block.right };
        })())`).then((json) => JSON.parse(json) as { gap: number; left: number; right: number });
        assert.ok(edges.gap >= 0 && edges.gap <= 10, JSON.stringify(edges));
        assert.ok(Math.abs(edges.left) <= 1 && Math.abs(edges.right) <= 1, JSON.stringify(edges));
    });
}

test("test_an_answered_decision_keeps_the_chosen_choice_first_and_shows_its_note", async () => {
    await openNotesDiagram();
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=Q_CHOICE_ASK_YES]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-choice-chosen') !== null");
    await tapNoteMark("Q_CHOICE_ASK_YES", 1);
    const isChosenFirst = await executeExpression<boolean>(`(() => {
        const chosen = document.querySelector('#phoneDiagram .phone-choice-chosen').getBoundingClientRect();
        const declined = document.querySelector('#phoneDiagram .phone-choice-declined').getBoundingClientRect();
        return chosen.left < declined.left;
    })()`);
    assert.equal(isChosenFirst, true);
});

test("test_a_node_of_a_side_path_shows_its_note", async () => {
    await openNotesDiagram();
    await executeExpression("[...document.querySelectorAll('#phoneDiagram [data-open-toggle]')].find(el => el.textContent === '(1)').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-side-path') !== null");
    await tapNoteMark("B_SIDE", 1);
    assert.equal(await executeExpression(`document.querySelector('#phoneDiagram .phone-side-path .phone-note[data-note-of="B_SIDE"]').textContent`), "side note");
});

test("test_the_note_shows_line_breaks_and_code_text", async () => {
    await openNotesDiagram();
    await tapNoteMark("B_A", 1);
    const noteHtml = await executeExpression<string>(`document.querySelector('#phoneDiagram .phone-note[data-note-of="B_A"]').innerHTML`);
    assert.equal(noteHtml, "first line<br>use <code>bytes</code> here");
});

test("test_a_second_tap_on_the_mark_hides_the_note", async () => {
    await openNotesDiagram();
    await tapNoteMark("B_A", 1);
    await tapNoteMark("B_A", 0);
});

test("test_taps_on_a_mark_change_neither_the_diagram_text_nor_the_walk", async () => {
    await openNotesDiagram();
    const before = await executeExpression(READ_DIAGRAM_AND_WALK);
    await tapNoteMark("B_A", 1);
    await tapNoteMark("B_A", 0);
    assert.equal(await executeExpression(READ_DIAGRAM_AND_WALK), before);
});

test("test_a_tap_on_the_mark_of_a_choice_shows_its_note_and_picks_no_choice", async () => {
    await openNotesDiagram();
    const before = await executeExpression(READ_DIAGRAM_AND_WALK);
    await tapNoteMark("Q_CHOICE_ASK_YES", 1);
    assert.equal(await executeExpression(READ_DIAGRAM_AND_WALK), before);
    assert.equal(await executeExpression("document.querySelectorAll('#phoneDiagram .phone-choice-chosen').length"), 0);
});

for (const [settingName, isDark] of [["dark", true], ["light", false]] as const) {
    test(`test_the_note_text_is_easy_to_read_in_the_${settingName}_setting`, async () => {
        await openNotesDiagram();
        await tapNoteMark("B_A", 1);
        const contrast = await executeExpression<number>(`(() => {
            document.body.classList.toggle('dark', ${isDark});
            const note = document.querySelector('#phoneDiagram .phone-note[data-note-of="B_A"]');
            const luminance = (color) => {
                const [red, green, blue] = color.match(/[\\d.]+/g).slice(0, 3).map(Number).map((part) => part / 255)
                    .map((part) => part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
                return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
            };
            let element = note;
            while (getComputedStyle(element).backgroundColor === 'rgba(0, 0, 0, 0)')
                element = element.parentElement;
            const levels = [luminance(getComputedStyle(note).color), luminance(getComputedStyle(element).backgroundColor)].sort((a, b) => b - a);
            return (levels[0] + 0.05) / (levels[1] + 0.05);
        })()`);
        assert.ok(contrast >= READABLE_CONTRAST, `contrast ${contrast}`);
    });
}
