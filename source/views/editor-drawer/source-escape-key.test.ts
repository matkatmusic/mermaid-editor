import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorSelection, EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { removeTextSelectionAndPassKey } from "./source-escape-key.ts";

function assertSelectionCollapsesToHeadAndKeyPasses(): void {
    // Scenario: Escape pressed with text selected. Step: a stand-in view records the dispatched selection.
    const state = EditorState.create({ doc: "abcdef", selection: EditorSelection.single(1, 4) });
    const dispatched: unknown[] = [];
    const view = { state, dispatch: (spec: unknown) => dispatched.push(spec) } as unknown as EditorView;
    // Step: the function returns false so that the library still handles the key.
    assert.equal(removeTextSelectionAndPassKey(view), false);
    // Step: the new selection is a cursor at the old head.
    assert.deepEqual(dispatched, [{ selection: { anchor: 4 } }]);
}

test("test_removeTextSelectionAndPassKey_collapses_the_selection_to_its_head_and_passes_the_key", assertSelectionCollapsesToHeadAndKeyPasses);
