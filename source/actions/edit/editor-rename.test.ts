import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { openEditorDrawer } from "../../../tests/editor-helpers.ts";
import { KeyName } from "../../../tests/real-input.ts";
import { MOOD_SOURCE, openSourceAndSelect, readCheck, readSource, dispatchNodeNameKeystrokes, dispatchNodeNameThenKeyPress } from "../../../tests/actions/edit/node-rename-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

test("test_commit_node_name_renames_the_node_in_the_source", async () => {
    // Scenario: typing a new name and pressing Enter renames the block in the source.
    await openSourceAndSelect(MOOD_SOURCE, "B_END");
    // type a new name and press Enter.
    await dispatchNodeNameThenKeyPress("FINISH", KeyName.Enter);
    // the source holds the new id and no longer holds the old id.
    const source = await readSource();
    assert.ok(source.includes("B_FINISH"));
    assert.ok(!source.includes("B_END"));
});

test("test_check_typed_node_name_shows_an_error_for_an_illegal_character", async () => {
    // Scenario: typing a name with an illegal character shows an error under the name box.
    await openSourceAndSelect(MOOD_SOURCE, "Q_MOOD");
    // type a name with a dash, without pressing a key to commit.
    await dispatchNodeNameKeystrokes("MO-O");
    // the check line holds an error.
    assert.equal(await readCheck(), "error: node names cannot contain -");
});
