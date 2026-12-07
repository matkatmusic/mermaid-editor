/* eslint-disable check-file/filename-naming-convention -- the filename matches the editor-types.ts it tests */
import { test } from "node:test";
import assert from "node:assert/strict";

import { EditorValidationError, INSPECTOR_TITLES, PROPS_PREFIX } from "./editor-types.ts";

function assertEditorValidationErrorHoldsTheGivenProblems() {
    // Build the error from two problems.
    const error = new EditorValidationError(["first problem", "second problem"]);
    // The problems stay readable on the error.
    assert.deepEqual(error.problems, ["first problem", "second problem"]);
    // The message lists each problem on its own line.
    assert.equal(error.message, "Invalid diagram:\nfirst problem\nsecond problem");
    // The name tells the error kind.
    assert.equal(error.name, "EditorValidationError");
    assert.ok(error instanceof Error);
}

function assertInspectorTitlesCoverEveryNodeKind() {
    // Every node kind has a title.
    assert.deepEqual(Object.keys(INSPECTOR_TITLES).sort(), ["block", "choice", "question"]);
}

function assertPropsPrefixIsTheMermaidCommentMarker() {
    // The prefix starts a Mermaid comment line.
    assert.equal(PROPS_PREFIX, "%% ==props==:");
}

test("editor validation error holds the given problems", assertEditorValidationErrorHoldsTheGivenProblems);
test("inspector titles cover every node kind", assertInspectorTitlesCoverEveryNodeKind);
test("props prefix is the mermaid comment marker", assertPropsPrefixIsTheMermaidCommentMarker);
