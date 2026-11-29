import { test } from "node:test";
import assert from "node:assert/strict";

import { buildSourceWithMetadata, splitEditorMetadata } from "./editor-metadata.ts";

test("test_build_source_with_metadata_writes_the_given_view_values", () => {
  // Build a source with view values that come only from the parameter.
  // const result = buildSourceWithMetadata('flowchart TD\n  B_A["A"]', { lastSelectedNodeId: "B_A", outputScrollLeft: 12, outputScrollTop: 34, mainZoomPercent: 150 });
  const result = buildSourceWithMetadata('flowchart TD\n  B_A["A"]', { lastSelectedNodeId: "B_A", outputScrollLeft: 12, outputScrollTop: 34, mainZoomPercent: 150, phoneViewShown: false, drawerFontSizePx: 15, inspectorFontSizePx: 16 });
  // Read the trailer back: it must hold the given values.
  const { metadata } = splitEditorMetadata(result);
  assert.equal(metadata?.lastSelectedNodeId, "B_A");
  assert.equal(metadata?.outputScrollLeft, 12);
  assert.equal(metadata?.outputScrollTop, 34);
  assert.equal(metadata?.mainZoomPercent, 150);
  assert.equal(metadata?.phoneViewShown, false);
  assert.equal(metadata?.drawerFontSizePx, 15);
  assert.equal(metadata?.inspectorFontSizePx, 16);
});

// Disabled for task #127: tests that only check source text are not wanted.
// import { test } from "node:test";
// import assert from "node:assert/strict";
// import { readFileSync } from "node:fs";
// import { join } from "node:path";

// const source = readFileSync(join(import.meta.dirname, "editor-metadata.ts"), "utf8");

// test("test_editor_metadata_writes_the_generated_trailer_after_the_source", () => {
//   assert.ok(source.includes("export function buildSourceWithMetadata(source: string) {"));
//   assert.ok(source.includes("return `${body}\\n${EDITOR_METADATA_FENCE}"));
// });
