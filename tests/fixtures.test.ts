import { test } from "node:test";
import assert from "node:assert/strict";
import { editorFixtureSource, loadEditorFixtureSource, scrollFixtureSource, SEARCH_FIXTURE } from "./fixtures.ts";

function assertEditorFixtureSourceIsCleaned(): void {
    // Step 1: load the editor fixture.
    const source = loadEditorFixtureSource();
    // Step 2: the retired typeColors and nodeTypes metadata is gone.
    assert.equal(source.includes('"typeColors"'), false);
    assert.equal(source.includes('"nodeTypes"'), false);
    // Step 3: the file format version is present, and the exported value matches.
    assert.equal(source.includes('"fileFormatVersion":2,"lastSelectedNodeId"'), true);
    assert.equal(editorFixtureSource, source);
}

function assertScrollAndSearchFixturesAreFilled(): void {
    // Step 1: the scroll fixture is read from disk.
    assert.notEqual(scrollFixtureSource.length, 0);
    // Step 2: the search fixture is a flowchart.
    assert.equal(SEARCH_FIXTURE.startsWith("flowchart TD"), true);
}

test("editor fixture source has no retired metadata and has the file format version", assertEditorFixtureSourceIsCleaned);
test("scroll and search fixtures are not empty", assertScrollAndSearchFixturesAreFilled);
