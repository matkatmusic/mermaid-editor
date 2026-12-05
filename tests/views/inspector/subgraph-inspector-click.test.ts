import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";
import { dispatchMouseClickOnSubgraph, getInspectorFields, getShownInspectorParts, loadSubgraphDiagram, clearPageErrorsThenLoadSubgraphDiagram } from "./subgraph-inspector-helpers.ts";

function createSubgraphPlaceTestBody(place: "background" | "title") {
    async function assertClickShowsIdAndTitle() {
        await clearPageErrorsThenLoadSubgraphDiagram();
        await dispatchMouseClickOnSubgraph("group", place);
        assert.deepEqual(await getInspectorFields(), { isShown: true, name: "group", text: "The group" });
        assert.deepEqual(await executeExpression("pageErrors"), []);
    }
    return assertClickShowsIdAndTitle;
}

async function assertSubgraphWithNoTitleShowsItsIdAsTheTitle() {
    await clearPageErrorsThenLoadSubgraphDiagram();
    await dispatchMouseClickOnSubgraph("other", "background");
    // assert.deepEqual(await getInspectorFields(), { isShown: true, name: "other", text: "other" });
    assert.deepEqual(await getInspectorFields(), { isShown: true, name: "other", text: "SG_other" });
}

async function assertSelectedSubgraphHasTheSelectedBorder() {
    await clearPageErrorsThenLoadSubgraphDiagram();
    await dispatchMouseClickOnSubgraph("group", "background");
    // assert.equal(await executeExpression("getComputedStyle(document.querySelector('#diagram g.cluster[id$=\"-group\"] rect')).strokeWidth"), "4px");
    // assert.equal(await executeExpression("getComputedStyle(document.querySelector('#diagram g.cluster[id$=\"-other\"] rect')).strokeWidth"), "1px");
    assert.equal(await executeExpression("getComputedStyle(document.querySelector('#diagram g.cluster[id$=\"-SG_group\"] rect')).strokeWidth"), "4px");
    assert.equal(await executeExpression("getComputedStyle(document.querySelector('#diagram g.cluster[id$=\"-SG_other\"] rect')).strokeWidth"), "1px");
}

async function assertSelectedSubgraphMarksItsLineInTheSourceEditor() {
    await clearPageErrorsThenLoadSubgraphDiagram();
    await dispatchMouseClickOnSubgraph("group", "background");
    // assert.equal(await executeExpression("document.querySelector('.cm-selectedNodeLine').textContent.trim()"), "subgraph group [The group]");
    assert.equal(await executeExpression("document.querySelector('.cm-selectedNodeLine').textContent.trim()"), "subgraph SG_group [The group]");
}

// Task 173 shows the Class list for a subgraph, so the class row stays.
async function assertSelectedSubgraphShowsOnlyTheNameFieldTheTextFieldAndTheClassList() {
    await clearPageErrorsThenLoadSubgraphDiagram();
    await dispatchMouseClickOnSubgraph("group", "background");
    // assert.deepEqual(await getShownInspectorParts(), []);
    assert.deepEqual(await getShownInspectorParts(), ["nodeClassRow"]);
}

async function assertClickOnABlockInASubgraphSelectsTheBlockAndShowsAllInspectorParts() {
    await clearPageErrorsThenLoadSubgraphDiagram();
    await dispatchMouseClickOnSubgraph("group", "background");
    await dispatchMouseClickOnNode("B_Two");
    assert.deepEqual(await getInspectorFields(), { isShown: true, name: "Two", text: "Two" });
    // assert.deepEqual(await getShownInspectorParts(), ["nodeKindRow", "nodeNotesRow", "nodeClassRow", "nodeLevelRow", "destinationRow", "walkBackBtn", "nodeInspectorActions"]);
    assert.deepEqual(await getShownInspectorParts(), ["nodeKindRow", "nodeNotesRow", "nodeClassRow", "nodeLevelRow", "destinationRow", "nodeInspectorActions"]);
    assert.equal(await executeExpression("document.querySelectorAll('#diagram g.cluster.editor-selected').length"), 0);
}

async function assertClickOnABlockWithOnlyAnArrowToASubgraphGivesNoPageError() {
    await clearPageErrorsThenLoadSubgraphDiagram();
    await dispatchMouseClickOnNode("B_Start");
    assert.equal(await executeExpression("document.getElementById('nodeTextInput').value"), "Start");
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

function registerSubgraphPlaceTests() {
    for (const place of ["background", "title"] as const) {
        test(`test_a_click_on_the_subgraph_${place}_shows_its_id_and_title_in_the_inspector`, createSubgraphPlaceTestBody(place));
    }
}

function main() {
    registerBrowserHooks(import.meta.url, loadSubgraphDiagram);
    registerSubgraphPlaceTests();
    test("test_a_subgraph_with_no_title_shows_its_id_as_the_title", assertSubgraphWithNoTitleShowsItsIdAsTheTitle);
    test("test_a_selected_subgraph_has_the_selected_border", assertSelectedSubgraphHasTheSelectedBorder);
    test("test_a_selected_subgraph_marks_its_line_in_the_source_editor", assertSelectedSubgraphMarksItsLineInTheSourceEditor);
    test("test_a_selected_subgraph_shows_only_the_name_field_the_text_field_and_the_class_list", assertSelectedSubgraphShowsOnlyTheNameFieldTheTextFieldAndTheClassList);
    test("test_a_click_on_a_block_in_a_subgraph_selects_the_block_and_shows_all_inspector_parts", assertClickOnABlockInASubgraphSelectsTheBlockAndShowsAllInspectorParts);
    test("test_a_click_on_a_block_with_only_an_arrow_to_a_subgraph_gives_no_page_error", assertClickOnABlockWithOnlyAnArrowToASubgraphGivesNoPageError);
}

if (import.meta.main) {
    main();
}
