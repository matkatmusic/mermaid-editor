import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { KeyName } from "../../../tests/real-input.ts";
import { getMoodSource, openSourceAndSelect, readCheck, readSource, dispatchNodeNameKeystrokes, dispatchNodeNameThenKeyPress } from "../../../tests/actions/edit/nodeRenameHelpers.ts";

async function assertCommitNodeNameRenamesTheNodeInTheSource() {
    // Scenario: typing a new name and pressing Enter renames the block in the source.
    await openSourceAndSelect(getMoodSource(), "B_END");
    // type a new name and press Enter.
    await dispatchNodeNameThenKeyPress("FINISH", KeyName.Enter);
    // the source holds the new id and no longer holds the old id.
    const source = await readSource();
    assert.ok(source.includes("B_FINISH"));
    assert.ok(!source.includes("B_END"));
}

async function assertCheckTypedNodeNameShowsAnErrorForAnIllegalCharacter() {
    // Scenario: typing a name with an illegal character shows an error under the name box.
    await openSourceAndSelect(getMoodSource(), "Q_MOOD");
    // type a name with a dash, without pressing a key to commit.
    await dispatchNodeNameKeystrokes("MO-O");
    // the check line holds an error.
    assert.equal(await readCheck(), "error: node names cannot contain -");
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_commit_node_name_renames_the_node_in_the_source", assertCommitNodeNameRenamesTheNodeInTheSource);
    test("test_check_typed_node_name_shows_an_error_for_an_illegal_character", assertCheckTypedNodeNameShowsAnErrorForAnIllegalCharacter);
}

if (import.meta.main) {
    main();
}
