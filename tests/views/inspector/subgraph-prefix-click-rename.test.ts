import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForEditorAction } from "../../cdp.ts";
import { buildDiagram, selectSubgraphWithMouse, countSelectedSubgraphs, getInspectorFields, getSavedDiagram, loadDiagramText, fillNameInputAndPressEnter } from "./subgraph-prefix-helpers.ts";

async function assertClickSelectsPrefixedSubgraphAndShowsNameWithoutPrefix() {
    await loadDiagramText(buildDiagram("SG_group"));
    await selectSubgraphWithMouse("SG_group");
    assert.equal(await countSelectedSubgraphs("SG_group"), 1);
    assert.deepEqual(await getInspectorFields(), { name: "group", result: "result: SG_group", text: "The group" });
}

async function assertRenameToEndGivesSgEndWithNoPageError() {
    await loadDiagramText(buildDiagram("group"));
    await selectSubgraphWithMouse("group");
    await fillNameInputAndPressEnter("end");
    assert.equal(await getSavedDiagram(), buildDiagram("SG_end"));
    assert.deepEqual(await getInspectorFields(), { name: "end", result: "result: SG_end", text: "The group" });
    assert.equal(await countSelectedSubgraphs("SG_end"), 1);
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

async function assertUndoAfterRenameRestoresOldId() {
    await loadDiagramText(buildDiagram("group"));
    await selectSubgraphWithMouse("group");
    await fillNameInputAndPressEnter("box");
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.equal(await getSavedDiagram(), buildDiagram("SG_group"));
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_a_click_selects_a_prefixed_subgraph_and_shows_its_name_without_the_prefix", assertClickSelectsPrefixedSubgraphAndShowsNameWithoutPrefix);
    test("test_a_rename_to_end_gives_SG_end_with_no_page_error", assertRenameToEndGivesSgEndWithNoPageError);
    test("test_undo_after_a_rename_restores_the_old_id", assertUndoAfterRenameRestoresOldId);
}

if (import.meta.main) {
    main();
}
