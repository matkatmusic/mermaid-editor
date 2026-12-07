import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression } from "../../../tests/cdp.ts";
import { buildDiagram, selectSubgraphWithMouse, countSelectedSubgraphs, getInspectorFields, getSavedDiagram, loadDiagramText, fillNameInputAndPressEnter } from "../../../tests/views/inspector/subgraph-prefix-helpers.ts";

async function assertCommitSubgraphIdRenamesTheSubgraphAndEveryUseOfIt() {
    // Scenario: a valid new name changes the subgraph id in the text.
    await loadDiagramText(buildDiagram("SG_group"));
    await selectSubgraphWithMouse("SG_group");
    // type a new name and press Enter.
    await fillNameInputAndPressEnter("box");
    // the saved text uses the new id everywhere and the new box stays selected.
    assert.equal(await getSavedDiagram(), buildDiagram("SG_box"));
    assert.equal(await countSelectedSubgraphs("SG_box"), 1);
}

async function assertCommitSubgraphIdRestoresTheOldNameWhenTheNewNameIsInvalid() {
    // Scenario: a name with a space is refused and the old name comes back.
    await loadDiagramText(buildDiagram("SG_group"));
    await selectSubgraphWithMouse("SG_group");
    // type a name with a space and press Enter.
    await fillNameInputAndPressEnter("two words");
    // the text does not change, the name box shows the old name, and the error stays.
    assert.equal(await getSavedDiagram(), buildDiagram("SG_group"));
    const fields = await getInspectorFields() as { name: string; result: string };
    assert.equal(fields.name, "group");
    assert.ok(fields.result.startsWith("error:"));
}

async function assertCommitSubgraphIdLeavesTheTextUnchangedWhenTheNameIsTheSame() {
    // Scenario: typing the current name again changes nothing.
    await loadDiagramText(buildDiagram("SG_group"));
    await selectSubgraphWithMouse("SG_group");
    // type the same name and press Enter.
    await fillNameInputAndPressEnter("group");
    // the text is the same and no page error happens.
    assert.equal(await getSavedDiagram(), buildDiagram("SG_group"));
    assert.deepEqual(await executeExpression("pageErrors"), []);
}

function main() {
    registerBrowserHooks(import.meta.url);
    test("test_commit_subgraph_id_renames_the_subgraph_and_every_use_of_it", assertCommitSubgraphIdRenamesTheSubgraphAndEveryUseOfIt);
    test("test_commit_subgraph_id_restores_the_old_name_when_the_new_name_is_invalid", assertCommitSubgraphIdRestoresTheOldNameWhenTheNewNameIsInvalid);
    test("test_commit_subgraph_id_leaves_the_text_unchanged_when_the_name_is_the_same", assertCommitSubgraphIdLeavesTheTextUnchangedWhenTheNameIsTheSame);
}

if (import.meta.main) {
    main();
}
