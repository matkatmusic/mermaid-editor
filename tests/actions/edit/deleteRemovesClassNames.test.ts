import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";

function getFourBlocksWithClasses(): string {
    return [
        "flowchart TD",
        '  B_A["A"]',
        '  B_B["B"]',
        '  B_C["C"]',
        '  B_D["D"]',
        "  B_A --> B_B",
        "  B_B --> B_C",
        "  B_C --> B_D",
        "  classDef Action fill:#fc00ff,stroke:#000000",
        "  class B_A,B_B,B_C,B_D Action",
    ].join("\n");
}

async function readEditorSource(): Promise<string> {
    return executeExpression("codeBox.value");
}

async function assertDeleteKeyTakesTheDeletedNodeOutOfTheClassLine() {
    // Step: a diagram where one class line names four blocks.
    await resetEditorFixture();
    await setEditorSource(getFourBlocksWithClasses());
    // Step: select B_B and press Delete.
    await dispatchMouseClickOnNode("B_B");
    await dispatchKeyPress(KeyName.Delete);
    // Step: the class line no longer names B_B and keeps the other three.
    const source = await readEditorSource();
    assert.ok(source.includes("\n  class B_A,B_C,B_D Action"), source);
    assert.ok(!source.includes("B_B"), source);
}

async function assertDeleteOfTwoNodesCleansBothClassNamesAndUndoRestoresTheClassLine() {
    // Step: select B_B and B_C, then press Delete.
    await resetEditorFixture();
    await setEditorSource(getFourBlocksWithClasses());
    const sourceBefore = await readEditorSource();
    await dispatchMouseClickOnNode("B_B");
    await dispatchMouseClickOnNode("B_C", Modifier.Meta);
    await dispatchKeyPress(KeyName.Delete);
    // Step: both names are gone from the class line.
    const sourceAfterDelete = await readEditorSource();
    assert.ok(sourceAfterDelete.includes("\n  class B_A,B_D Action"), sourceAfterDelete);
    // Step: Cmd-Z restores the source from before the delete, minus the saved scroll trailer.
    await dispatchKeyPress(KeyName.Z, Modifier.Meta);
    assert.equal((await readEditorSource()).split("\n%%%%====")[0], sourceBefore);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_delete_key_takes_the_deleted_node_out_of_the_class_line", assertDeleteKeyTakesTheDeletedNodeOutOfTheClassLine);
    test("test_delete_of_two_nodes_cleans_both_class_names_and_undo_restores_the_class_line", assertDeleteOfTwoNodesCleansBothClassNamesAndUndoRestoresTheClassLine);
}

if (import.meta.main) {
    main();
}
