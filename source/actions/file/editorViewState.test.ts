import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks, SERVER_PORT } from "../../../tests/browser-harness.ts";
import { executeExpression, waitForExpression, waitForRender } from "../../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture, dispatchNodeClick, stopTypingBurst } from "../../../tests/editor-helpers.ts";
import { getEditorFixtureName, getSearchFixtureSource } from "../../../tests/fixtures.ts";

async function assertSavingTheEditorViewStateWritesEveryViewFieldIntoTheSavedFile() {
    // Scenario: a node click saves the view state; the trailer on disk holds each view field.
    await resetEditorFixture();
    // Step: load a search fixture, then clear the selected node so the next click changes the trailer.
    await executeExpression(`codeBox.value = ${JSON.stringify(getSearchFixtureSource())}; codeBox.dispatchEvent(new Event('input'))`);
    await waitForRender();
    await executeExpression("window.selectEditorNode('B_START'); window.selectEditorNode(null)");
    // Step: click the node Q_SECOND, which saves the view state.
    await dispatchNodeClick("Q_SECOND");
    await waitForExpression(`fetch('/api/diagrams/${getEditorFixtureName()}').then((response) => response.text()).then((text) => text.includes('"lastSelectedNodeId":"Q_SECOND"'))`);
    // Step: the file on disk holds the trailer with all of the view fields.
    const diskResponse = await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getEditorFixtureName()}`);
    const trailerMatch = (await diskResponse.text()).match(/^%% (\{.*\})$/m);
    const trailer = JSON.parse(trailerMatch![1]);
    for (const fieldName of ["outputScrollLeft", "outputScrollTop", "mainZoomPercent", "phoneViewShown", "drawerFontSizePx", "inspectorFontSizePx"]) {
        assert.ok(fieldName in trailer, `the trailer lacks ${fieldName}`);
    }
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test.afterEach(stopTypingBurst);
    test("test_saving_the_editor_view_state_writes_every_view_field_into_the_saved_file", assertSavingTheEditorViewStateWritesEveryViewFieldIntoTheSavedFile);
}

if (import.meta.main) {
    main();
}
