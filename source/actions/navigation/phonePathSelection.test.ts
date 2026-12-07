import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForRender } from "../../../tests/cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../../tests/editor-helpers.ts";

function buildOneStartNodeSource(): string {
    return [
        "flowchart TD",
        '  B_ONLY_START["Only start"]',
        '  Q_ONLY_ASK{"Ask?"}',
        '  Q_CHOICE_ONLY_ASK_YES["Yes"]',
        '  Q_CHOICE_ONLY_ASK_NO["No"]',
        '  B_ONLY_END["End"]',
        "  B_ONLY_START --> Q_ONLY_ASK",
        "  Q_ONLY_ASK --> Q_CHOICE_ONLY_ASK_YES --> B_ONLY_END",
        "  Q_ONLY_ASK --> Q_CHOICE_ONLY_ASK_NO --> B_ONLY_END",
        "",
    ].join("\n");
}

async function assertSelectPhonePathToNodeEndsThePhonePathWithAClickedChoice() {
    // Scenario: a click on a choice block puts that choice at the end of the phone path.
    await resetEditorFixture();
    await setEditorSource(buildOneStartNodeSource());
    await waitForRender();
    await dispatchNodeClick("Q_CHOICE_ONLY_ASK_YES");
    await waitForRender();
    assert.deepEqual(await executeExpression("phonePath.slice()"), ["Q_CHOICE_ONLY_ASK_YES"]);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_selectPhonePathToNode_ends_the_phone_path_with_a_clicked_choice", assertSelectPhonePathToNodeEndsThePhonePathWithAClickedChoice);
}

if (import.meta.main) {
    main();
}
