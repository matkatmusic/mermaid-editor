import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForEditorAction } from "../../cdp.ts";
import { dispatchMouseClickOnSubgraph, getDiagram, getInspectorFields, getSavedDiagram, loadSubgraphDiagram, clearPageErrorsThenLoadSubgraphDiagram, setBoxValueAndPressEnter } from "./subgraphInspectorHelpers.ts";

async function assertSubgraphIdEditRewritesLineArrowsAndClassLineAndOneUndoRestoresThem() {
    await clearPageErrorsThenLoadSubgraphDiagram();
    await dispatchMouseClickOnSubgraph("group", "background");
    await setBoxValueAndPressEnter("nodeNameInput", "my_box");
    // assert.equal(await getSavedDiagram(), DIAGRAM.replace("subgraph group", "subgraph my_box").replace("--> group", "--> my_box").replace("  group -->", "  my_box -->").replace("class group red", "class my_box red"));
    assert.equal(await getSavedDiagram(), getDiagram().replaceAll("SG_group", "SG_my_box"));
    assert.deepEqual(await getInspectorFields(), { isShown: true, name: "my_box", text: "The group" });
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.equal(await getSavedDiagram(), getDiagram());
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

function createSubgraphIdEditRefusalAssertion(badName: string) {
    return async function assertSubgraphIdEditIsRefused() {
        await clearPageErrorsThenLoadSubgraphDiagram();
        await dispatchMouseClickOnSubgraph("group", "background");
        const sourceBefore = await executeExpression("codeBox.value");
        await setBoxValueAndPressEnter("nodeNameInput", badName);
        assert.equal(await executeExpression("codeBox.value"), sourceBefore);
        assert.equal(await executeExpression("document.getElementById('nodeNameCheck').classList.contains('error')"), true);
        assert.deepEqual(await executeExpression("pageErrors"), []);
    };
}

function createSubgraphTitleEditAssertion(title: string, writtenLine: string) {
    return async function assertSubgraphTitleEditIsSavedAndOneUndoRestoresIt() {
        await clearPageErrorsThenLoadSubgraphDiagram();
        await dispatchMouseClickOnSubgraph("group", "background");
        await setBoxValueAndPressEnter("nodeTextInput", title);
        // assert.equal(await getSavedDiagram(), DIAGRAM.replace("subgraph group [The group]", writtenLine));
        // assert.equal(await executeExpression("document.querySelector('#diagram g.cluster[id$=\"-group\"] .cluster-label').textContent.trim()"), title);
        assert.equal(await getSavedDiagram(), getDiagram().replace("subgraph SG_group [The group]", writtenLine));
        assert.equal(await executeExpression("document.querySelector('#diagram g.cluster[id$=\"-SG_group\"] .cluster-label').textContent.trim()"), title);
        await executeExpression("window.applyEditorUndo()");
        await waitForEditorAction();
        assert.equal(await getSavedDiagram(), getDiagram());
        assert.deepEqual(await executeExpression("pageErrors"), []);
    };
}

function main() {
    registerBrowserHooks(import.meta.url, loadSubgraphDiagram);
    test("test_a_subgraph_id_edit_rewrites_the_line_the_arrows_and_the_class_line_and_one_undo_restores_them", assertSubgraphIdEditRewritesLineArrowsAndClassLineAndOneUndoRestoresThem);
    // for (const badName of ["", "my box", "B_Two", "other"]) {
    for (const badName of ["", "my box", "other"]) {
        test(`test_a_subgraph_id_edit_is_refused_for_the_name_${badName}`, createSubgraphIdEditRefusalAssertion(badName));
    }
    // for (const [title, writtenLine] of [["New title", "subgraph group [New title]"], ["Two (b)", 'subgraph group ["Two (b)"]']]) {
    for (const [title, writtenLine] of [["New title", "subgraph SG_group [New title]"], ["Two (b)", 'subgraph SG_group ["Two (b)"]']]) {
        test(`test_a_subgraph_title_edit_to_${title}_is_saved_and_one_undo_restores_it`, createSubgraphTitleEditAssertion(title, writtenLine));
    }
}

if (import.meta.main) {
    main();
}
