import { test } from "node:test";
import assert from "node:assert/strict";

import { buildSourceInCurrentFileFormat, buildSourceWithMetadata, splitEditorMetadata } from "./editorMetadata.ts";

function assertBuildSourceWithMetadataWritesTheGivenViewValues() {
    // Build a source with view values that come only from the parameter.
    const result = buildSourceWithMetadata('flowchart TD\n  B_A["A"]', { lastSelectedNodeId: "B_A", outputScrollLeft: 12, outputScrollTop: 34, mainZoomPercent: 150, phoneViewShown: false, drawerFontSizePx: 15, inspectorFontSizePx: 16, isDefaultClassDefPromptDisabled: false });
    // Read the trailer back: it must hold the given values.
    const { metadata } = splitEditorMetadata(result);
    assert.equal(metadata?.lastSelectedNodeId, "B_A");
    assert.equal(metadata?.outputScrollLeft, 12);
    assert.equal(metadata?.outputScrollTop, 34);
    assert.equal(metadata?.mainZoomPercent, 150);
    assert.equal(metadata?.phoneViewShown, false);
    assert.equal(metadata?.drawerFontSizePx, 15);
    assert.equal(metadata?.inspectorFontSizePx, 16);
}
test("test_build_source_with_metadata_writes_the_given_view_values", assertBuildSourceWithMetadataWritesTheGivenViewValues);

function assertBuildSourceWithMetadataWritesTheDefaultClassDefPromptChoice() {
    // Write the choice "do not ask again" and read it back from the trailer.
    const result = buildSourceWithMetadata('flowchart TD\n  B_A["A"]', { lastSelectedNodeId: null, outputScrollLeft: 0, outputScrollTop: 0, mainZoomPercent: 100, phoneViewShown: true, drawerFontSizePx: 15, inspectorFontSizePx: 16, isDefaultClassDefPromptDisabled: true });
    const { metadata } = splitEditorMetadata(result);
    assert.equal(metadata?.isDefaultClassDefPromptDisabled, true);
}
test("test_build_source_with_metadata_writes_the_default_class_def_prompt_choice", assertBuildSourceWithMetadataWritesTheDefaultClassDefPromptChoice);

function assertLoadedDiagramHasClassLineInPlaceOfClassMark() {
    const result = buildSourceInCurrentFileFormat('flowchart TD\n  B_A:::red --> B_B');
    assert.equal(result, 'flowchart TD\n  B_A --> B_B\nclass B_A red');
}
test("test_a_loaded_diagram_has_a_class_line_in_place_of_a_class_mark", assertLoadedDiagramHasClassLineInPlaceOfClassMark);

function assertLoadedSavedFileWithClassMarkKeepsItsViewValues() {
    const saved = buildSourceWithMetadata('flowchart TD\n  B_A:::red --> B_B', { lastSelectedNodeId: "B_A", outputScrollLeft: 12, outputScrollTop: 34, mainZoomPercent: 150, phoneViewShown: false, drawerFontSizePx: 15, inspectorFontSizePx: 16, isDefaultClassDefPromptDisabled: false });
    const { source, metadata } = splitEditorMetadata(buildSourceInCurrentFileFormat(saved));
    assert.equal(metadata?.lastSelectedNodeId, "B_A");
    assert.equal(source, 'flowchart TD\n  B_A --> B_B\nclass B_A red');
}
test("test_a_loaded_saved_file_with_a_class_mark_keeps_its_view_values", assertLoadedSavedFileWithClassMarkKeepsItsViewValues);

// Disabled for task #127: tests that only check source text are not wanted.


