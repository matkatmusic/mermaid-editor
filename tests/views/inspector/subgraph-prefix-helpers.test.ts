import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { buildDiagram, buildLineFormDiagram, selectSubgraphWithMouse, countSelectedSubgraphs, getInspectorFields, getSavedDiagram, listDrawnNodeIds, loadDiagramText } from "./subgraph-prefix-helpers.ts";

async function assertLoadedDiagramIsSavedWithoutMetadata() {
    // Step: load the diagram text.
    await loadDiagramText(buildDiagram("group"));
    // Step: the saved text equals the diagram text.
    assert.equal(await getSavedDiagram(), buildDiagram("group"));
}

async function assertLoadedDiagramDrawsEveryNode() {
    // Step: load the line-form diagram.
    await loadDiagramText(buildLineFormDiagram("subgraph group [The group]", "  B_Start --> group"));
    // Step: the drawn node ids include the start node and the inner node.
    assert.equal(await listDrawnNodeIds(), "B_One,B_Start");
}

async function assertClickingSubgraphSelectsItAndShowsItsNameInTheInspector() {
    // Step: load the diagram, then click the group subgraph.
    await loadDiagramText(buildDiagram("group"));
    await selectSubgraphWithMouse("group");
    // Step: one subgraph is selected, now with the "SG_" prefix, and the inspector shows its name without it.
    assert.equal(await countSelectedSubgraphs("SG_group"), 1);
    assert.equal((await getInspectorFields() as { name: string }).name, "group");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_subgraph_prefix_helpers_loaded_diagram_is_saved_without_metadata", assertLoadedDiagramIsSavedWithoutMetadata);
    test("test_subgraph_prefix_helpers_loaded_diagram_draws_every_node", assertLoadedDiagramDrawsEveryNode);
    test("test_subgraph_prefix_helpers_clicking_subgraph_selects_it_and_shows_its_name_in_the_inspector", assertClickingSubgraphSelectsItAndShowsItsNameInTheInspector);
}

if (import.meta.main) {
    main();
}
