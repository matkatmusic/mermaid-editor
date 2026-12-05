import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { buildDiagram, saveDiagramByClickingSaveButton, selectSubgraphWithMouse, getInspectorFields, getSavedDiagram, listDrawnNodeIds, loadDiagramText } from "./subgraph-prefix-helpers.ts";

function getLinkFormsLines() {
    return `  B_Start --- group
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
}

function getLinkFormsDiagram() {
    return `flowchart TD
  B_Start["Start"]
  B_End["End"]
  subgraph group [The group]
    B_One["One"]
  end
${getLinkFormsLines()}`;
}

function getTakenDiagram() {
    return `flowchart TD
  subgraph menu
    B_One["One"]
  end
  subgraph SG_menu
    B_Two["Two"]
  end`;
}

async function assertSaveAddsSgInFrontOfSubgraphIdInEveryPlace() {
    await loadDiagramText(buildDiagram("group"));
    await saveDiagramByClickingSaveButton();
    assert.equal(await getSavedDiagram(), buildDiagram("SG_group"));
}

async function assertSaveDrawsNoNewBlockForAnyLinkForm() {
    await loadDiagramText(getLinkFormsDiagram());
    assert.equal(await listDrawnNodeIds(), "B_End,B_One,B_Start");
    await saveDiagramByClickingSaveButton();
    await waitForExpression(`!!document.querySelector('#diagram g.cluster[id$="-SG_group"]')`);
    assert.equal(await listDrawnNodeIds(), "B_End,B_One,B_Start");
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
}

async function assertDiagramDrawsPrefixedSubgraphWithNoError() {
    await loadDiagramText(buildDiagram("group"));
    await saveDiagramByClickingSaveButton();
    await waitForExpression(`!!document.querySelector('#diagram g.cluster[id$="-SG_group"]')`);
    assert.equal(await executeExpression("document.getElementById('error').textContent"), "");
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

async function assertSecondSaveChangesNothing() {
    await loadDiagramText(buildDiagram("group"));
    await saveDiagramByClickingSaveButton();
    const firstSave = await executeExpression("codeBox.value");
    await saveDiagramByClickingSaveButton();
    assert.equal(await executeExpression("codeBox.value"), firstSave);
    assert.equal(await getSavedDiagram(), buildDiagram("SG_group"));
}

async function assertSaveKeepsSelectedSubgraphSelected() {
    await loadDiagramText(buildDiagram("group"));
    await selectSubgraphWithMouse("group");
    await saveDiagramByClickingSaveButton();
    await waitForExpression(`document.querySelectorAll('#diagram g.cluster.editor-selected[id$="-SG_group"]').length === 1`);
    assert.deepEqual(await getInspectorFields(), { name: "group", result: "result: SG_group", text: "The group" });
}

async function assertSaveAddsNumberWhenPrefixedIdIsAlreadyUsed() {
    const takenDiagram = getTakenDiagram();
    await loadDiagramText(takenDiagram);
    await saveDiagramByClickingSaveButton();
    // assert.equal(await getSavedDiagram(), takenDiagram.replace("subgraph menu", "subgraph SG_menu_2"));
    assert.equal(await getSavedDiagram(), takenDiagram.replace("subgraph menu", "subgraph SG_menu_2 [menu]"));
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_a_save_puts_SG_in_front_of_a_subgraph_id_in_every_place", assertSaveAddsSgInFrontOfSubgraphIdInEveryPlace);
    test("test_a_save_draws_no_new_block_for_any_link_form", assertSaveDrawsNoNewBlockForAnyLinkForm);
    test("test_the_diagram_draws_the_prefixed_subgraph_with_no_error", assertDiagramDrawsPrefixedSubgraphWithNoError);
    test("test_a_second_save_changes_nothing", assertSecondSaveChangesNothing);
    test("test_a_save_keeps_the_selected_subgraph_selected", assertSaveKeepsSelectedSubgraphSelected);
    test("test_a_save_adds_a_number_when_the_prefixed_id_is_already_used", assertSaveAddsNumberWhenPrefixedIdIsAlreadyUsed);
}

if (import.meta.main) {
    main();
}
