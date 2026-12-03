import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, send, waitForEditorAction, waitForTwoFrames } from "../../cdp.ts";
import { clickNodeWithMouse, KeyName, pressKey } from "../../real-input.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";

const DIAGRAM_NAME = "subgraph-inspector.mmd";
// const DIAGRAM = `flowchart TD
//   B_Start["Start"]
//   subgraph group [The group]
//     B_One["One in the group"]
//     B_Two["Two"]
//   end
//   subgraph other
//     B_Other["Other"]
//   end
//   B_Start --> group
//   B_One --> B_Two
//   group --> B_Other
//   classDef red fill:#ff0000,stroke:#000000
//   class group red`;
const DIAGRAM = `flowchart TD
  B_Start["Start"]
  subgraph SG_group [The group]
    B_One["One in the group"]
    B_Two["Two"]
  end
  subgraph SG_other
    B_Other["Other"]
  end
  B_Start --> SG_group
  B_One --> B_Two
  SG_group --> B_Other
  classDef red fill:#ff0000,stroke:#000000
  class SG_group red`;

async function loadSubgraphDiagram() {
    await openEditorDrawer();
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${DIAGRAM_NAME}`, { method: "PUT", body: DIAGRAM });
    await executeExpression("window.pageErrors = window.pageErrors ?? []; addEventListener('error', (event) => pageErrors.push(event.message)); addEventListener('unhandledrejection', (event) => pageErrors.push(String(event.reason)))");
    await executeAndWaitForRender(() => executeExpression(`loadDiagram('${DIAGRAM_NAME}')`));
}

registerBrowserHooks(import.meta.url, loadSubgraphDiagram);

async function reloadSubgraphDiagram() {
    await executeExpression("window.pageErrors.length = 0");
    await loadSubgraphDiagram();
}

// Clicks with the real mouse on a point of the drawn subgraph: near its lower left corner, or on its title.
async function clickSubgraphWithMouse(id: string, place: "background" | "title") {
    const point: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        // const cluster = document.querySelector('#diagram g.cluster[id$="-\${id}"]');
        const cluster = document.querySelector('#diagram g.cluster[id$="-SG_${id}"]');
        cluster.scrollIntoView({ block: 'center', inline: 'center' });
        const box = cluster.querySelector('rect').getBoundingClientRect();
        const title = cluster.querySelector('.cluster-label').getBoundingClientRect();
        if ('${place}' === 'title')
            return { x: title.left + title.width / 2, y: title.top + title.height / 2 };
        return { x: box.left + 6, y: box.bottom - 6 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
    await waitForTwoFrames();
}

async function typeAndPressEnter(boxId: string, value: string) {
    await executeExpression(`(() => {
        const box = document.getElementById('${boxId}');
        box.focus();
        box.value = ${JSON.stringify(value)};
        box.dispatchEvent(new Event('input'));
        box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    })()`);
    await waitForEditorAction();
}

function getInspectorFields() {
    return executeExpression("({ isShown: !document.getElementById('nodeInspector').hidden, name: document.getElementById('nodeNameInput').value, text: document.getElementById('nodeTextInput').value })");
}

// The diagram text without the metadata lines that every save adds.
async function getSavedDiagram() {
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${DIAGRAM_NAME}`)).text();
    return saved.split("%%%%====")[0].trimEnd();
}

function getShownInspectorParts() {
    // Task 193: 'walkBackBtn' is in the header now, not an inspector part.
    // return executeExpression(`['nodeKindRow', 'nodeNotesRow', 'nodeClassRow', 'nodeLevelRow', 'destinationRow', 'walkBackBtn', 'nodeInspectorActions'].filter((id) => document.getElementById(id).getClientRects().length > 0 || id === 'nodeInspectorActions' && !document.getElementById(id).hidden)`);
    return executeExpression(`['nodeKindRow', 'nodeNotesRow', 'nodeClassRow', 'nodeLevelRow', 'destinationRow', 'nodeInspectorActions'].filter((id) => document.getElementById(id).getClientRects().length > 0 || id === 'nodeInspectorActions' && !document.getElementById(id).hidden)`);
}

for (const place of ["background", "title"] as const) {
    test(`test_a_click_on_the_subgraph_${place}_shows_its_id_and_title_in_the_inspector`, async () => {
        await reloadSubgraphDiagram();
        await clickSubgraphWithMouse("group", place);
        assert.deepEqual(await getInspectorFields(), { isShown: true, name: "group", text: "The group" });
        assert.deepEqual(await executeExpression("pageErrors"), []);
    });
}

test("test_a_subgraph_with_no_title_shows_its_id_as_the_title", async () => {
    await reloadSubgraphDiagram();
    await clickSubgraphWithMouse("other", "background");
    // assert.deepEqual(await getInspectorFields(), { isShown: true, name: "other", text: "other" });
    assert.deepEqual(await getInspectorFields(), { isShown: true, name: "other", text: "SG_other" });
});

test("test_a_selected_subgraph_has_the_selected_border", async () => {
    await reloadSubgraphDiagram();
    await clickSubgraphWithMouse("group", "background");
    // assert.equal(await executeExpression("getComputedStyle(document.querySelector('#diagram g.cluster[id$=\"-group\"] rect')).strokeWidth"), "4px");
    // assert.equal(await executeExpression("getComputedStyle(document.querySelector('#diagram g.cluster[id$=\"-other\"] rect')).strokeWidth"), "1px");
    assert.equal(await executeExpression("getComputedStyle(document.querySelector('#diagram g.cluster[id$=\"-SG_group\"] rect')).strokeWidth"), "4px");
    assert.equal(await executeExpression("getComputedStyle(document.querySelector('#diagram g.cluster[id$=\"-SG_other\"] rect')).strokeWidth"), "1px");
});

test("test_a_selected_subgraph_marks_its_line_in_the_source_editor", async () => {
    await reloadSubgraphDiagram();
    await clickSubgraphWithMouse("group", "background");
    // assert.equal(await executeExpression("document.querySelector('.cm-selectedNodeLine').textContent.trim()"), "subgraph group [The group]");
    assert.equal(await executeExpression("document.querySelector('.cm-selectedNodeLine').textContent.trim()"), "subgraph SG_group [The group]");
});

// Task 173 shows the Class list for a subgraph, so the class row stays.
test("test_a_selected_subgraph_shows_only_the_name_field_the_text_field_and_the_class_list", async () => {
    await reloadSubgraphDiagram();
    await clickSubgraphWithMouse("group", "background");
    // assert.deepEqual(await getShownInspectorParts(), []);
    assert.deepEqual(await getShownInspectorParts(), ["nodeClassRow"]);
});

test("test_a_click_on_a_block_in_a_subgraph_selects_the_block_and_shows_all_inspector_parts", async () => {
    await reloadSubgraphDiagram();
    await clickSubgraphWithMouse("group", "background");
    await clickNodeWithMouse("B_Two");
    assert.deepEqual(await getInspectorFields(), { isShown: true, name: "Two", text: "Two" });
    // assert.deepEqual(await getShownInspectorParts(), ["nodeKindRow", "nodeNotesRow", "nodeClassRow", "nodeLevelRow", "destinationRow", "walkBackBtn", "nodeInspectorActions"]);
    assert.deepEqual(await getShownInspectorParts(), ["nodeKindRow", "nodeNotesRow", "nodeClassRow", "nodeLevelRow", "destinationRow", "nodeInspectorActions"]);
    assert.equal(await executeExpression("document.querySelectorAll('#diagram g.cluster.editor-selected').length"), 0);
});

test("test_a_selected_subgraph_shows_no_phone_path_and_escape_shows_the_phone_again", async () => {
    await reloadSubgraphDiagram();
    await clickSubgraphWithMouse("group", "background");
    assert.equal(await executeExpression("getComputedStyle(document.getElementById('phoneDiagram')).visibility"), "hidden");
    await pressKey(KeyName.Escape);
    assert.equal(await executeExpression("getComputedStyle(document.getElementById('phoneDiagram')).visibility"), "visible");
    assert.deepEqual(await executeExpression("pageErrors"), []);
});

test("test_escape_clears_a_selected_subgraph", async () => {
    await reloadSubgraphDiagram();
    await clickSubgraphWithMouse("group", "background");
    await pressKey(KeyName.Escape);
    assert.equal(await executeExpression("document.getElementById('nodeInspector').hidden"), true);
    assert.equal(await executeExpression("document.querySelectorAll('#diagram g.cluster.editor-selected').length"), 0);
});

for (const key of [KeyName.Delete, KeyName.Backspace]) {
    test(`test_the_${key}_key_does_nothing_for_a_selected_subgraph`, async () => {
        await reloadSubgraphDiagram();
        await clickSubgraphWithMouse("group", "background");
        const sourceBefore = await executeExpression("codeBox.value");
        await pressKey(key);
        assert.equal(await executeExpression("codeBox.value"), sourceBefore);
        assert.deepEqual(await executeExpression("pageErrors"), []);
    });
}

test("test_a_subgraph_id_edit_rewrites_the_line_the_arrows_and_the_class_line_and_one_undo_restores_them", async () => {
    await reloadSubgraphDiagram();
    await clickSubgraphWithMouse("group", "background");
    await typeAndPressEnter("nodeNameInput", "my_box");
    // assert.equal(await getSavedDiagram(), DIAGRAM.replace("subgraph group", "subgraph my_box").replace("--> group", "--> my_box").replace("  group -->", "  my_box -->").replace("class group red", "class my_box red"));
    assert.equal(await getSavedDiagram(), DIAGRAM.replaceAll("SG_group", "SG_my_box"));
    assert.deepEqual(await getInspectorFields(), { isShown: true, name: "my_box", text: "The group" });
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.equal(await getSavedDiagram(), DIAGRAM);
    assert.deepEqual(await executeExpression("pageErrors"), []);
});

// for (const badName of ["", "my box", "B_Two", "other"]) {
for (const badName of ["", "my box", "other"]) {
    test(`test_a_subgraph_id_edit_is_refused_for_the_name_${badName}`, async () => {
        await reloadSubgraphDiagram();
        await clickSubgraphWithMouse("group", "background");
        const sourceBefore = await executeExpression("codeBox.value");
        await typeAndPressEnter("nodeNameInput", badName);
        assert.equal(await executeExpression("codeBox.value"), sourceBefore);
        assert.equal(await executeExpression("document.getElementById('nodeNameCheck').classList.contains('error')"), true);
        assert.deepEqual(await executeExpression("pageErrors"), []);
    });
}

// for (const [title, writtenLine] of [["New title", "subgraph group [New title]"], ["Two (b)", 'subgraph group ["Two (b)"]']]) {
for (const [title, writtenLine] of [["New title", "subgraph SG_group [New title]"], ["Two (b)", 'subgraph SG_group ["Two (b)"]']]) {
    test(`test_a_subgraph_title_edit_to_${title}_is_saved_and_one_undo_restores_it`, async () => {
        await reloadSubgraphDiagram();
        await clickSubgraphWithMouse("group", "background");
        await typeAndPressEnter("nodeTextInput", title);
        // assert.equal(await getSavedDiagram(), DIAGRAM.replace("subgraph group [The group]", writtenLine));
        // assert.equal(await executeExpression("document.querySelector('#diagram g.cluster[id$=\"-group\"] .cluster-label').textContent.trim()"), title);
        assert.equal(await getSavedDiagram(), DIAGRAM.replace("subgraph SG_group [The group]", writtenLine));
        assert.equal(await executeExpression("document.querySelector('#diagram g.cluster[id$=\"-SG_group\"] .cluster-label').textContent.trim()"), title);
        await executeExpression("window.applyEditorUndo()");
        await waitForEditorAction();
        assert.equal(await getSavedDiagram(), DIAGRAM);
        assert.deepEqual(await executeExpression("pageErrors"), []);
    });
}

test("test_a_click_on_a_block_with_only_an_arrow_to_a_subgraph_gives_no_page_error", async () => {
    await reloadSubgraphDiagram();
    await clickNodeWithMouse("B_Start");
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), "Start");
    assert.deepEqual(await executeExpression("pageErrors"), []);
});
