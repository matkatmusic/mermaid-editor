import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnSubgraph, DIAGRAM, getInspectorFields, getSavedDiagram, loadSubgraphDiagram } from "./subgraph-inspector-helpers.ts";

async function assertLoadedDiagramIsSavedWithoutMetadata() {
    // Step: load the subgraph diagram.
    await loadSubgraphDiagram();
    // Step: the saved text equals the diagram text.
    assert.equal(await getSavedDiagram(), DIAGRAM);
}

async function assertClickingSubgraphShowsItsNameInTheInspector() {
    // Step: load the subgraph diagram, then click the group subgraph.
    await loadSubgraphDiagram();
    await dispatchMouseClickOnSubgraph("group", "background");
    // Step: the inspector is shown with the group name.
    const fields = await getInspectorFields();
    assert.equal((fields as { name: string }).name, "group");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_subgraph_inspector_helpers_loaded_diagram_is_saved_without_metadata", assertLoadedDiagramIsSavedWithoutMetadata);
    test("test_subgraph_inspector_helpers_clicking_subgraph_shows_its_name_in_the_inspector", assertClickingSubgraphShowsItsNameInTheInspector);
}

if (import.meta.main) {
    main();
}
