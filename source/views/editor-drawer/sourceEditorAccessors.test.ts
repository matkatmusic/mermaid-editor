import { test } from "node:test";
import assert from "node:assert/strict";
import { EditorSelection, EditorState } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";
import { SourceEditorAccessors } from "./source-editor-accessors.ts";

class TestAccessors extends SourceEditorAccessors {
    protected readonly view: EditorView;

    public constructor(view: EditorView) {
        super();
        this.view = view;
    }
}

function createAccessors(dispatched: unknown[] = []) {
    const state = EditorState.create({ doc: "abcdef", selection: EditorSelection.single(1, 4) });
    const scrollDOM = { scrollTop: 5, scrollHeight: 100, clientHeight: 40 };
    const view = { state, scrollDOM, dispatch: (spec: unknown) => dispatched.push(spec) } as unknown as EditorView;
    return { accessors: new TestAccessors(view), scrollDOM };
}

function assertSelectionStartAndEndReadTheMainSelection(): void {
    // Scenario: the selection spans characters 1 to 4.
    const { accessors } = createAccessors();
    assert.equal(accessors.selectionStart, 1);
    assert.equal(accessors.selectionEnd, 4);
}

function assertSetSelectionRangeLimitsRangeToTextLength(): void {
    // Scenario: the range ends past the text end. Step: the dispatched selection ends at the text length.
    const dispatched: unknown[] = [];
    const { accessors } = createAccessors(dispatched);
    accessors.setSelectionRange(2, 99);
    assert.deepEqual(dispatched, [{ selection: { anchor: 2, head: 6 } }]);
}

function assertScrollAccessorsReadAndWriteScrollElement(): void {
    // Scenario: the scroll values come from the view's scroll element.
    const { accessors, scrollDOM } = createAccessors();
    assert.equal(accessors.scrollTop, 5);
    assert.equal(accessors.scrollHeight, 100);
    assert.equal(accessors.clientHeight, 40);
    accessors.scrollTop = 20;
    assert.equal(scrollDOM.scrollTop, 20);
}

function assertReadOnlyIsFalseForNewState(): void {
    // Scenario: the stand-in state has no read-only setting.
    const { accessors } = createAccessors();
    assert.equal(accessors.readOnly, false);
}

function assertReadOnlySetterDispatchesOneEffect(): void {
    // Scenario: setting read-only sends one reconfigure effect.
    const dispatched: { effects: unknown }[] = [];
    const { accessors } = createAccessors(dispatched);
    accessors.readOnly = true;
    assert.equal(dispatched.length, 1);
    assert.ok(dispatched[0]!.effects);
}

test("test_selectionStart_and_selectionEnd_read_the_main_selection", assertSelectionStartAndEndReadTheMainSelection);
test("test_setSelectionRange_limits_the_range_to_the_text_length", assertSetSelectionRangeLimitsRangeToTextLength);
test("test_scroll_accessors_read_and_write_the_scroll_element", assertScrollAccessorsReadAndWriteScrollElement);
test("test_readOnly_is_false_for_a_new_state", assertReadOnlyIsFalseForNewState);
test("test_readOnly_setter_dispatches_one_effect", assertReadOnlySetterDispatchesOneEffect);
