import { test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, send, waitForEditorAction, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";

const DIAGRAM_NAME = "subgraph-prefix.mmd";
function buildDiagram(id: string) {
    return `flowchart TD
  B_Start["Start"]
  subgraph ${id} [The group]
    B_One["One"]
  end
  B_End["End"]
  B_Start --> ${id}
  ${id} --> B_End
  style ${id} stroke:#ff0000
  classDef Question fill:#79d4fb,stroke:#000000
  class ${id} Question`;
}
const TAKEN_DIAGRAM = `flowchart TD
  subgraph menu
    B_One["One"]
  end
  subgraph SG_menu
    B_Two["Two"]
  end`;

async function loadDiagramText(text: string) {
    await openEditorDrawer();
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${DIAGRAM_NAME}`, { method: "PUT", body: text });
    await executeExpression("window.pageErrors = window.pageErrors ?? []; addEventListener('error', (event) => pageErrors.push(event.message)); addEventListener('unhandledrejection', (event) => pageErrors.push(String(event.reason)))");
    await executeExpression("window.pageErrors.length = 0");
    await executeAndWaitForRender(() => executeExpression(`loadDiagram('${DIAGRAM_NAME}')`));
}

const LINK_FORMS_DIAGRAM = `flowchart TD
  B_Start["Start"]
  B_End["End"]
  subgraph group [The group]
    B_One["One"]
  end
  B_Start --- group
  group -.-> B_End
  B_Start ==> group
  group -- group --- B_End
  B_Start -. group .- group
  B_Start == group ==> group
  group --o B_End
  B_Start x--x group
  B_Start <--> group
  B_Start ---|group| group
  B_Start --> group --> B_End
  B_Start & group --- B_End`;

registerBrowserHooks(import.meta.url);

function listDrawnNodeIds() {
    return executeExpression<string>("[...document.querySelectorAll('#diagram g.node')].map((node) => node.id.replace(/^.*flowchart-/, '').replace(/-\\d+$/, '')).sort().join(',')");
}

// The diagram text without the metadata lines that every save adds.
async function getSavedDiagram() {
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${DIAGRAM_NAME}`)).text();
    return saved.split("%%%%====")[0].trimEnd();
}

// The status text says "Saved" only after the file is written.
async function clickSaveButton() {
    await executeExpression("document.getElementById('status').textContent = ''; document.getElementById('saveBtn').click()");
    await waitForExpression(`document.getElementById('status').textContent === 'Saved ${DIAGRAM_NAME}'`);
}

async function clickSubgraphWithMouse(id: string) {
    const point: { x: number; y: number } = JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const cluster = document.querySelector('#diagram g.cluster[id$="-${id}"]');
        cluster.scrollIntoView({ block: 'center', inline: 'center' });
        const box = cluster.querySelector('rect').getBoundingClientRect();
        return { x: box.left + 6, y: box.bottom - 6 };
    })())`));
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: point.x, y: point.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: point.x, y: point.y, button: "left", clickCount: 1 });
    await waitForTwoFrames();
    await waitForEditorAction();
}

async function typeNameAndPressEnter(value: string) {
    await executeExpression(`(() => {
        const box = document.getElementById('nodeNameInput');
        box.focus();
        box.value = ${JSON.stringify(value)};
        box.dispatchEvent(new Event('input'));
        box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    })()`);
    await waitForEditorAction();
}

function getInspectorFields() {
    return executeExpression("({ name: document.getElementById('nodeNameInput').value, result: document.getElementById('nodeNameCheck').textContent, text: document.getElementById('nodeTextInput').value })");
}

function countSelectedSubgraphs(id: string) {
    return executeExpression(`document.querySelectorAll('#diagram g.cluster.editor-selected[id$="-${id}"]').length`);
}

test("test_a_save_puts_SG_in_front_of_a_subgraph_id_in_every_place", async () => {
    await loadDiagramText(buildDiagram("group"));
    await clickSaveButton();
    assert.equal(await getSavedDiagram(), buildDiagram("SG_group"));
});

test("test_a_save_draws_no_new_block_for_any_link_form", async () => {
    await loadDiagramText(LINK_FORMS_DIAGRAM);
    assert.equal(await listDrawnNodeIds(), "B_End,B_One,B_Start");
    await clickSaveButton();
    await waitForExpression(`!!document.querySelector('#diagram g.cluster[id$="-SG_group"]')`);
    assert.equal(await listDrawnNodeIds(), "B_End,B_One,B_Start");
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
});

test("test_the_diagram_draws_the_prefixed_subgraph_with_no_error", async () => {
    await loadDiagramText(buildDiagram("group"));
    await clickSaveButton();
    await waitForExpression(`!!document.querySelector('#diagram g.cluster[id$="-SG_group"]')`);
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    assert.deepEqual(await executeExpression("pageErrors"), []);
});

test("test_a_second_save_changes_nothing", async () => {
    await loadDiagramText(buildDiagram("group"));
    await clickSaveButton();
    const firstSave = await executeExpression("codeBox.value");
    await clickSaveButton();
    assert.equal(await executeExpression("codeBox.value"), firstSave);
    assert.equal(await getSavedDiagram(), buildDiagram("SG_group"));
});

test("test_a_save_keeps_the_selected_subgraph_selected", async () => {
    await loadDiagramText(buildDiagram("group"));
    await clickSubgraphWithMouse("group");
    await clickSaveButton();
    await waitForExpression(`document.querySelectorAll('#diagram g.cluster.editor-selected[id$="-SG_group"]').length === 1`);
    assert.deepEqual(await getInspectorFields(), { name: "group", result: "result: SG_group", text: "The group" });
});

test("test_a_click_selects_a_prefixed_subgraph_and_shows_its_name_without_the_prefix", async () => {
    await loadDiagramText(buildDiagram("SG_group"));
    await clickSubgraphWithMouse("SG_group");
    assert.equal(await countSelectedSubgraphs("SG_group"), 1);
    assert.deepEqual(await getInspectorFields(), { name: "group", result: "result: SG_group", text: "The group" });
});

test("test_a_rename_to_end_gives_SG_end_with_no_page_error", async () => {
    await loadDiagramText(buildDiagram("group"));
    await clickSubgraphWithMouse("group");
    await typeNameAndPressEnter("end");
    assert.equal(await getSavedDiagram(), buildDiagram("SG_end"));
    assert.deepEqual(await getInspectorFields(), { name: "end", result: "result: SG_end", text: "The group" });
    assert.equal(await countSelectedSubgraphs("SG_end"), 1);
    assert.deepEqual(await executeExpression("pageErrors"), []);
});

test("test_undo_after_a_rename_restores_the_old_id", async () => {
    await loadDiagramText(buildDiagram("group"));
    await clickSubgraphWithMouse("group");
    await typeNameAndPressEnter("box");
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.equal(await getSavedDiagram(), buildDiagram("SG_group"));
    assert.deepEqual(await executeExpression("pageErrors"), []);
});

test("test_a_save_adds_a_number_when_the_prefixed_id_is_already_used", async () => {
    await loadDiagramText(TAKEN_DIAGRAM);
    await clickSaveButton();
    // assert.equal(await getSavedDiagram(), TAKEN_DIAGRAM.replace("subgraph menu", "subgraph SG_menu_2"));
    assert.equal(await getSavedDiagram(), TAKEN_DIAGRAM.replace("subgraph menu", "subgraph SG_menu_2 [menu]"));
});

const UNTITLED_DIAGRAM = `flowchart TD
  subgraph other
    B_One["One"]
  end`;
const TITLED_UNTITLED_DIAGRAM = UNTITLED_DIAGRAM.replace("subgraph other", "subgraph SG_other [other]");

function getDrawnSubgraphTitle() {
    return executeExpression<string>("document.querySelector('#diagram g.cluster .cluster-label').textContent.trim()");
}

test("test_a_save_writes_the_old_id_as_the_title_of_an_untitled_subgraph", async () => {
    await loadDiagramText(UNTITLED_DIAGRAM);
    await clickSaveButton();
    assert.equal(await getSavedDiagram(), TITLED_UNTITLED_DIAGRAM);
});

test("test_the_box_title_of_an_untitled_subgraph_is_the_same_after_a_save", async () => {
    await loadDiagramText(UNTITLED_DIAGRAM);
    assert.equal(await getDrawnSubgraphTitle(), "other");
    await clickSaveButton();
    await waitForExpression(`!!document.querySelector('#diagram g.cluster[id$="-SG_other"]')`);
    assert.equal(await getDrawnSubgraphTitle(), "other");
});

test("test_a_second_save_of_an_untitled_subgraph_changes_nothing", async () => {
    await loadDiagramText(UNTITLED_DIAGRAM);
    await clickSaveButton();
    await clickSaveButton();
    assert.equal(await getSavedDiagram(), TITLED_UNTITLED_DIAGRAM);
});

test("test_a_save_keeps_an_untitled_subgraph_that_already_has_the_prefix", async () => {
    const prefixed = UNTITLED_DIAGRAM.replace("subgraph other", "subgraph SG_other");
    await loadDiagramText(prefixed);
    await clickSaveButton();
    assert.equal(await getSavedDiagram(), prefixed);
});

function buildLineFormDiagram(subgraphLine: string, arrowEnd: string) {
    return `flowchart TD
  B_Start["Start"]
  ${subgraphLine}
    B_One["One"]
  end
${arrowEnd}`;
}

for (const [oldLine, savedLine, oldArrow, savedArrow] of [
    ["subgraph my-group", "subgraph SG_my-group [my-group]", "  B_Start --> my-group", "  B_Start --> SG_my-group"],
    ["subgraph my-group [T]", "subgraph SG_my-group [T]", "  B_Start --> my-group", "  B_Start --> SG_my-group"],
    ["subgraph My Title", "subgraph My Title", "  B_Start --> B_One", "  B_Start --> B_One"],
    ['subgraph "Title"', 'subgraph "Title"', "  B_Start --> B_One", "  B_Start --> B_One"],
]) {
    test(`test_a_save_writes_the_line_${oldLine}`, async () => {
        await loadDiagramText(buildLineFormDiagram(oldLine, oldArrow));
        await clickSaveButton();
        assert.equal(await getSavedDiagram(), buildLineFormDiagram(savedLine, savedArrow));
        assert.deepEqual(await executeExpression("pageErrors"), []);
    });

    test(`test_the_diagram_draws_the_same_blocks_after_a_save_of_the_line_${oldLine}`, async () => {
        await loadDiagramText(buildLineFormDiagram(oldLine, oldArrow));
        assert.equal(await listDrawnNodeIds(), "B_One,B_Start");
        await executeAndWaitForRender(() => executeExpression("render()"));
        await clickSaveButton();
        await waitForTwoFrames();
        assert.equal(await listDrawnNodeIds(), "B_One,B_Start");
        assert.equal(await executeExpression("document.querySelectorAll('#diagram g.cluster').length"), 1);
        assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
        assert.deepEqual(await executeExpression("pageErrors"), []);
    });
}

test("test_a_click_selects_the_box_of_a_subgraph_id_with_a_hyphen", async () => {
    await loadDiagramText(buildLineFormDiagram("subgraph my-group [T]", "  B_Start --> my-group"));
    await clickSaveButton();
    await waitForExpression(`!!document.querySelector('#diagram g.cluster[id$="-SG_my-group"]')`);
    await clickSubgraphWithMouse("SG_my-group");
    assert.equal(await countSelectedSubgraphs("SG_my-group"), 1);
    assert.deepEqual(await executeExpression("pageErrors"), []);
});

test("test_a_click_on_a_block_leaves_the_box_of_a_subgraph_id_with_a_hyphen", async () => {
    await loadDiagramText(buildLineFormDiagram("subgraph SG_my-group [T]", "  B_Start --> B_One"));
    await clickSubgraphWithMouse("SG_my-group");
    await executeExpression("document.querySelector('#diagram g.node[id*=\"flowchart-B_Start-\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
    await waitForEditorAction();
    assert.equal(await countSelectedSubgraphs("SG_my-group"), 0);
    assert.equal(await executeExpression("document.getElementById('nodeNameInput').value"), "Start");
});

// The user asked for the title on a save only, not on an unchanged name in the inspector.
// test("test_an_unchanged_name_of_an_untitled_subgraph_keeps_the_old_id_as_the_title", async () => {
//     await loadDiagramText(UNTITLED_DIAGRAM);
//     await clickSubgraphWithMouse("other");
//     await typeNameAndPressEnter("other");
//     assert.equal(await getSavedDiagram(), TITLED_UNTITLED_DIAGRAM);
// });
