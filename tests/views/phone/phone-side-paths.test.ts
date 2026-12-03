import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { clickNodeWithMouse } from "../../real-input.ts";
import type { Edge } from "../../../source/model/editor-types.ts";
import { listSideParentIds } from "../../../source/model/phone-side-paths.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const ONE_SIDE_PATH = ["B_A --> B_B --> B_C", "B_SIDE1 --> B_SIDE2 --> B_B"];
const THREE_PARENTS = ["B_A --> B_B", "B_ONE --> B_B", "B_T1 --> B_T2 --> B_T3 --> B_B"];
const NESTED_SIDE_PATH = [...ONE_SIDE_PATH, "B_DEEP --> B_SIDE2"];
const DECISION_SIDE_PATH = [
    "B_A --> B_B",
    'Q_SIDE{"Ask?"}',
    'Q_CHOICE_SIDE_YES["Yes"]',
    'Q_CHOICE_SIDE_NO["No"]',
    "B_START --> Q_SIDE",
    "Q_SIDE --> Q_CHOICE_SIDE_YES --> B_B",
    "Q_SIDE --> Q_CHOICE_SIDE_NO --> B_X",
];
const DIAMOND = [
    "B_A --> Q_ASK",
    'Q_ASK{"Ask?"}',
    'Q_CHOICE_ASK_YES["Yes"]',
    'Q_CHOICE_ASK_NO["No"]',
    "Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
    "Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
];
const LOOPING_SIDE_PATH = [
    "B_A --> B_B",
    'Q_LOOP{"Again?"}',
    'Q_CHOICE_LOOP_AGAIN["Again"]',
    'Q_CHOICE_LOOP_DONE["Done"]',
    "B_LOOP --> Q_LOOP",
    "Q_LOOP --> Q_CHOICE_LOOP_AGAIN --> B_LOOP",
    "Q_LOOP --> Q_CHOICE_LOOP_DONE --> B_B",
];
// Reads what a view change must not touch.
const READ_DIAGRAM_STATE = "JSON.stringify([codeBox.value, editorHistory.length])";
const LONG_WALK = [
    // "B_A --> B_1 --> B_2 --> B_3 --> B_4 --> B_5 --> B_6 --> B_7 --> B_8 --> B_9 --> B_10 --> B_11 --> B_12",
    "B_A --> B_1 --> B_2 --> B_3 --> B_4 --> B_5 --> B_6 --> B_7 --> B_8 --> B_9 --> B_10 --> B_11 --> B_12 --> B_13 --> B_14 --> B_15 --> B_16",
    "B_SIDE --> B_1",
];
// The lowest contrast that is easy to read, for normal text.
const READABLE_CONTRAST = 4.5;

// Opens the diagram and starts the phone walk at B_A.
async function openWalk(lines: string[]) {
    await resetEditorFixture();
    // await executeExpression("phoneOpenSidePaths.clear()");
    await executeExpression("phoneOpenKeys.clear()");
    // The editor needs one declaration line for each node.
    const undeclaredIds = [...new Set(lines.join("\n").match(/\b[BQ]_\w+/g))].filter((id) => !lines.some((line) => line.startsWith(`${id}[`) || line.startsWith(`${id}{`)));
    const declarations = undeclaredIds.map((id) => `${id}["${id}"]`);
    const text = ["flowchart TD", ...[...declarations, ...lines].map((line) => `  ${line}`), ""].join("\n");
    await executeExpression(`showOpenedFile('/tmp/phone-side-paths.mmd', ${JSON.stringify(text)})`);
    await waitForExpression("document.querySelector('#diagram [id*=\"flowchart-B_A-\"]') !== null");
    await clickNodeWithMouse("B_A");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]')?.dataset.nodeId === 'B_A'");
}

// The phone from top to bottom: each node name, and each side button as its text.
function listPhoneItems() {
    // return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id], #phoneDiagram [data-side-toggle]')].map(el => el.dataset.nodeId ?? el.textContent))").then(JSON.parse);
    return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id], #phoneDiagram [data-open-toggle]')].map(el => el.dataset.nodeId ?? el.textContent))").then(JSON.parse);
}

async function tapSideButton(text: string) {
    // await executeExpression(`[...document.querySelectorAll('#phoneDiagram [data-side-toggle]')].find(el => el.textContent === ${JSON.stringify(text)}).click()`);
    // await waitForExpression(`![...document.querySelectorAll('#phoneDiagram [data-side-toggle]')].some(el => el.textContent === ${JSON.stringify(text)})`);
    await executeExpression(`[...document.querySelectorAll('#phoneDiagram [data-open-toggle]')].find(el => el.textContent === ${JSON.stringify(text)}).click()`);
    await waitForExpression(`![...document.querySelectorAll('#phoneDiagram [data-open-toggle]')].some(el => el.textContent === ${JSON.stringify(text)})`);
}

test("test_phone_shows_a_badge_with_the_side_node_count_above_the_merge_block", async () => {
    await openWalk(ONE_SIDE_PATH);
    assert.deepEqual(await listPhoneItems(), ["B_A", "(2)", "B_B", "B_C"]);
});

test("test_a_badge_tap_shows_the_side_path_and_a_hide_button", async () => {
    await openWalk(ONE_SIDE_PATH);
    await tapSideButton("(2)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_SIDE1", "B_SIDE2", "hide", "B_B", "B_C"]);
});

test("test_hide_closes_the_side_path", async () => {
    await openWalk(ONE_SIDE_PATH);
    await tapSideButton("(2)");
    await tapSideButton("hide");
    assert.deepEqual(await listPhoneItems(), ["B_A", "(2)", "B_B", "B_C"]);
});

test("test_open_and_hide_leave_the_diagram_text_and_the_undo_steps_alone", async () => {
    await openWalk(ONE_SIDE_PATH);
    const stateBefore = await executeExpression(READ_DIAGRAM_STATE);
    await tapSideButton("(2)");
    await tapSideButton("hide");
    assert.equal(await executeExpression(READ_DIAGRAM_STATE), stateBefore);
});

test("test_three_parents_give_two_badges_with_their_own_counts", async () => {
    await openWalk(THREE_PARENTS);
    assert.deepEqual(await listPhoneItems(), ["B_A", "(1)", "(3)", "B_B"]);
});

test("test_an_open_badge_leaves_the_other_badge_closed", async () => {
    await openWalk(THREE_PARENTS);
    await tapSideButton("(3)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_T1", "B_T2", "B_T3", "(1)", "hide", "B_B"]);
});

test("test_a_side_node_with_its_own_side_path_gets_its_own_badge", async () => {
    await openWalk(NESTED_SIDE_PATH);
    await tapSideButton("(2)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_SIDE1", "(1)", "B_SIDE2", "hide", "B_B", "B_C"]);
    await tapSideButton("(1)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_SIDE1", "B_DEEP", "hide", "B_SIDE2", "hide", "B_B", "B_C"]);
});

test("test_a_side_path_with_a_decision_shows_only_the_choice_that_leads_here", async () => {
    await openWalk(DECISION_SIDE_PATH);
    await tapSideButton("(3)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "B_START", "Q_SIDE", "Q_CHOICE_SIDE_YES", "hide", "B_B"]);
});

test("test_a_choice_that_is_already_on_the_phone_gives_no_badge", async () => {
    await openWalk(DIAMOND);
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=Q_CHOICE_ASK_YES]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=B_END]') !== null");
    // assert.equal(await executeExpression("document.querySelectorAll('#phoneDiagram [data-side-toggle]').length"), 0);
    assert.equal(await executeExpression("document.querySelectorAll('#phoneDiagram [data-open-toggle]').length"), 0);
});

const LONG_BRANCHES = [
    "B_A --> Q_ASK",
    'Q_ASK{"Ask?"}',
    'Q_CHOICE_ASK_YES["Yes"]',
    'Q_CHOICE_ASK_NO["No"]',
    "Q_ASK --> Q_CHOICE_ASK_YES --> B_Y1 --> B_Y2 --> B_END",
    "Q_ASK --> Q_CHOICE_ASK_NO --> B_N1 --> B_N2 --> B_END",
];

// Answers YES and waits for the block where the branches join.
async function walkYesToTheEnd(lines: string[]) {
    await openWalk(lines);
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=Q_CHOICE_ASK_YES]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=B_END]') !== null");
}

function listSideButtonTexts() {
    // return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-side-toggle]')].map(el => el.textContent))").then(JSON.parse);
    return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-open-toggle]')].map(el => el.textContent))").then(JSON.parse);
}

test("test_long_branches_that_join_again_give_no_badge", async () => {
    await walkYesToTheEnd(LONG_BRANCHES);
    assert.deepEqual(await listSideButtonTexts(), []);
});

test("test_only_the_parent_with_no_common_ancestor_with_the_main_path_gets_a_badge", async () => {
    await walkYesToTheEnd([...LONG_BRANCHES, "B_OTHER --> B_END"]);
    assert.deepEqual(await listSideButtonTexts(), ["(1)"]);
});

test("test_with_no_main_path_parents_with_a_common_ancestor_get_no_badge", () => {
    const edges: Edge[] = [["Q", "YES"], ["Q", "NO"], ["YES", "X"], ["NO", "X"], ["SIDE", "X"]];
    assert.deepEqual(listSideParentIds("X", undefined, edges), ["SIDE"]);
});

test("test_a_loop_from_below_the_node_to_the_main_path_keeps_the_side_badge", () => {
    const edges: Edge[] = [["A", "X"], ["SIDE", "X"], ["X", "A"]];
    assert.deepEqual(listSideParentIds("X", "A", edges), ["SIDE"]);
});

test("test_a_parent_that_comes_from_the_node_itself_gets_no_badge", () => {
    const edges: Edge[] = [["A", "X"], ["X", "BACK"], ["BACK", "X"]];
    assert.deepEqual(listSideParentIds("X", "A", edges), []);
});

test("test_a_tap_on_a_side_node_selects_it_and_starts_the_phone_walk_there", async () => {
    await openWalk(ONE_SIDE_PATH);
    await tapSideButton("(2)");
    const undoStepsBefore = await executeExpression("editorHistory.length");
    await executeExpression("document.querySelector('#phoneDiagram [data-node-id=B_SIDE1]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]').dataset.nodeId === 'B_SIDE1'");
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_SIDE1");
    assert.equal(await executeExpression("editorHistory.length"), undoStepsBefore);
});

test("test_a_loop_in_a_side_path_shows_each_node_one_time", async () => {
    await openWalk(LOOPING_SIDE_PATH);
    await tapSideButton("(4)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "Q_CHOICE_LOOP_AGAIN", "B_LOOP", "Q_LOOP", "Q_CHOICE_LOOP_DONE", "hide", "B_B"]);
});

test("test_a_badge_tap_keeps_the_phone_scroll_place", async () => {
    await openWalk(LONG_WALK);
    assert.ok(await executeExpression("document.getElementById('phoneHistory').scrollHeight > document.getElementById('phoneHistory').clientHeight"));
    await executeExpression("document.getElementById('phoneHistory').scrollTop = 0");
    await tapSideButton("(1)");
    assert.equal(await executeExpression("document.getElementById('phoneHistory').scrollTop"), 0);
});

for (const [settingName, isDark] of [["dark", true], ["light", false]] as const) {
    test(`test_the_side_path_badge_is_easy_to_read_in_the_${settingName}_setting`, async () => {
        await openWalk(ONE_SIDE_PATH);
        const contrast = await executeExpression<number>(`(() => {
            document.body.classList.toggle('dark', ${isDark});
            // const style = getComputedStyle(document.querySelector('#phoneDiagram [data-side-toggle]'));
            const style = getComputedStyle(document.querySelector('#phoneDiagram [data-open-toggle]'));
            const luminance = (color) => {
                const [red, green, blue] = color.match(/[\\d.]+/g).slice(0, 3).map(Number).map((part) => part / 255)
                    .map((part) => part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
                return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
            };
            const levels = [luminance(style.color), luminance(style.backgroundColor)].sort((a, b) => b - a);
            return (levels[0] + 0.05) / (levels[1] + 0.05);
        })()`);
        assert.ok(contrast >= READABLE_CONTRAST, `contrast ${contrast}`);
    });
}
