import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../tests/browser-harness.ts";
import { executeExpression } from "../../tests/cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../tests/editor-helpers.ts";

function getValidSource() {
    return 'flowchart TD\n  B_Start["Start"]\n  Q_Q1{"Ready?"}\n  Q_CHOICE_1["Yes"]\n  B_Start --> Q_Q1\n  Q_Q1 --> Q_CHOICE_1';
}

function getInvalidSource() {
    return 'flowchart TD\n  X_Bad["Bad"]';
}

async function assertGetEditorGraphReturnsNodesAndEdgesOfCodeBoxText() {
    // Scenario: the code box holds a valid diagram.
    await resetEditorFixture();
    await executeExpression(`codeBox.value = ${JSON.stringify(getValidSource())}`);
    // Steps: read the graph from the page.
    const nodeIds = await executeExpression<string[]>("[...getEditorGraph().nodes.keys()]");
    const edgeCount = await executeExpression<number>("getEditorGraph().edges.length");
    // The graph holds the three declared nodes and the two edges.
    assert.deepEqual(nodeIds, ["B_Start", "Q_Q1", "Q_CHOICE_1"]);
    assert.equal(edgeCount, 2);
}

async function assertGetEditorGraphThrowsAndShowsProblemWhenCodeBoxTextIsInvalid() {
    // Scenario: the code box holds a diagram with a node that has a wrong prefix.
    await resetEditorFixture();
    await executeExpression(`codeBox.value = ${JSON.stringify(getInvalidSource())}`);
    // Steps: ask for the graph and catch the rejection in the page.
    const errorName = await executeExpression<string>("Promise.resolve().then(() => getEditorGraph()).then(() => 'no error', (error) => error.name)");
    const errorBoxText = await executeExpression<string>("document.getElementById('error').textContent");
    // The call throws an editor validation error, and the error box names the bad id.
    assert.equal(errorName, "EditorValidationError");
    assert.ok(errorBoxText.includes("X_Bad"));
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_getEditorGraph_returns_nodes_and_edges_of_the_code_box_text", assertGetEditorGraphReturnsNodesAndEdgesOfCodeBoxText);
    test("test_getEditorGraph_throws_and_shows_the_problem_when_the_code_box_text_is_invalid", assertGetEditorGraphThrowsAndShowsProblemWhenCodeBoxTextIsInvalid);
}

if (import.meta.main) {
    main();
}
