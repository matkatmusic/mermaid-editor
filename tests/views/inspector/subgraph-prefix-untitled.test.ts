import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { saveDiagramByClickingSaveButton, getSavedDiagram, loadDiagramText } from "./subgraph-prefix-helpers.ts";

function getUntitledDiagram() {
    return `flowchart TD
  subgraph other
    B_One["One"]
  end`;
}

function getTitledUntitledDiagram() {
    return getUntitledDiagram().replace("subgraph other", "subgraph SG_other [other]");
}

function getDrawnSubgraphTitle() {
    return executeExpression<string>("document.querySelector('#diagram g.cluster .cluster-label').textContent.trim()");
}

async function assertASaveWritesTheOldIdAsTheTitleOfAnUntitledSubgraph() {
    await loadDiagramText(getUntitledDiagram());
    await saveDiagramByClickingSaveButton();
    assert.equal(await getSavedDiagram(), getTitledUntitledDiagram());
}

async function assertTheBoxTitleOfAnUntitledSubgraphIsTheSameAfterASave() {
    await loadDiagramText(getUntitledDiagram());
    assert.equal(await getDrawnSubgraphTitle(), "other");
    await saveDiagramByClickingSaveButton();
    await waitForExpression(`!!document.querySelector('#diagram g.cluster[id$="-SG_other"]')`);
    assert.equal(await getDrawnSubgraphTitle(), "other");
}

async function assertASecondSaveOfAnUntitledSubgraphChangesNothing() {
    await loadDiagramText(getUntitledDiagram());
    await saveDiagramByClickingSaveButton();
    await saveDiagramByClickingSaveButton();
    assert.equal(await getSavedDiagram(), getTitledUntitledDiagram());
}

async function assertASaveKeepsAnUntitledSubgraphThatAlreadyHasThePrefix() {
    const prefixed = getUntitledDiagram().replace("subgraph other", "subgraph SG_other");
    await loadDiagramText(prefixed);
    await saveDiagramByClickingSaveButton();
    assert.equal(await getSavedDiagram(), prefixed);
}

// The user asked for the title on a save only, not on an unchanged name in the inspector.
// test("test_an_unchanged_name_of_an_untitled_subgraph_keeps_the_old_id_as_the_title", async () => {
//     await loadDiagramText(getUntitledDiagram());
//     await clickSubgraphWithMouse("other");
//     await fillNameInputAndPressEnter("other");
//     assert.equal(await getSavedDiagram(), getTitledUntitledDiagram());
// });

function registerSubgraphPrefixUntitledTests() {
    registerBrowserHooks(import.meta.url);
    test("test_a_save_writes_the_old_id_as_the_title_of_an_untitled_subgraph", assertASaveWritesTheOldIdAsTheTitleOfAnUntitledSubgraph);
    test("test_the_box_title_of_an_untitled_subgraph_is_the_same_after_a_save", assertTheBoxTitleOfAnUntitledSubgraphIsTheSameAfterASave);
    test("test_a_second_save_of_an_untitled_subgraph_changes_nothing", assertASecondSaveOfAnUntitledSubgraphChangesNothing);
    test("test_a_save_keeps_an_untitled_subgraph_that_already_has_the_prefix", assertASaveKeepsAnUntitledSubgraphThatAlreadyHasThePrefix);
}

describe("subgraph prefix untitled", registerSubgraphPrefixUntitledTests);
