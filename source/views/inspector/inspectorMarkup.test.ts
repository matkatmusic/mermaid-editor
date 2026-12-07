import { test } from "node:test";
import assert from "node:assert/strict";
import { getInspectorStyle, insertInspector, insertInspectorRetiredTemplate } from "./inspectorMarkup.ts";

// Task 193 moved walkBackBtn to the header bar.
// const INSPECTOR_IDS = "nodeInspector nodeInspectorResizeHandle nodeInspectorTitle nodeIdentityBox nodeKindRow nodeKindStatic nodeKindQuestion decisionShapeRow decisionShapeSwitch nodeKindChoice nodeParentLabel nodeAlignRow nodeNameInput nodeNameCheck nodeTextNotesRow nodeTextColumn nodeTextInput nodeTextHint nodeNotesRow nodeNotesInput nodeNotesHint inspectorBottomRow nodeClassRow classPicker classPickerBtn classPickerSwatch classPickerLabel classPickerList nodeLevelRow nodeLevelSelect nodeInspectorControls nodeInspectorDismissBtn destinationRow destinationInput destinationSelect destinationList nodeInspectorButtonsRow walkBackBtn nodeInspectorActions nodeInspectorRemovalPreview nextRemovalPathBtn confirmRemoveQuestionBtn cancelRemoveQuestionBtn".split(" ");
function getInspectorIds(): string[] {
    return "nodeInspector nodeInspectorResizeHandle nodeInspectorTitle nodeIdentityBox nodeKindRow nodeKindStatic nodeKindQuestion decisionShapeRow decisionShapeSwitch nodeKindChoice nodeParentLabel nodeAlignRow nodeNameInput nodeNameCheck nodeTextNotesRow nodeTextColumn nodeTextInput nodeTextHint nodeNotesRow nodeNotesInput nodeNotesHint inspectorBottomRow nodeClassRow classPicker classPickerBtn classPickerSwatch classPickerLabel classPickerList nodeLevelRow nodeLevelSelect nodeInspectorControls nodeInspectorDismissBtn destinationRow destinationInput destinationSelect destinationList nodeInspectorButtonsRow nodeInspectorActions nodeInspectorRemovalPreview nextRemovalPathBtn confirmRemoveQuestionBtn cancelRemoveQuestionBtn".split(" ");
}

// Stand-ins record what an insert function adds to document.head and to the parent.
function collectInsertions(insert: (parent: Element) => void) {
    const appendedElements: unknown[] = [];
    const insertions: { position: string; markup: string }[] = [];
    const parent = { insertAdjacentHTML: (position: string, markup: string) => insertions.push({ position, markup }) } as unknown as Element;
    const previousDocument = globalThis.document;
    globalThis.document = {
        createElement: (tagName: string) => ({ tagName, textContent: "" }),
        head: { append: (element: unknown) => appendedElements.push(element) },
    } as unknown as Document;
    insert(parent);
    globalThis.document = previousDocument;
    return { appendedElements, insertions };
}

function test_insertInspector_adds_its_style_and_its_elements() {
    // Scenario: insertInspector puts its own style and markup on the page.  Step: run the function against the stand-ins.
    const { appendedElements, insertions } = collectInsertions(insertInspector);
    // Step: one style element holds the style text.
    assert.deepEqual(appendedElements, [{ tagName: "style", textContent: getInspectorStyle() }]);
    // Step: one block of markup goes at the end of the parent.
    assert.equal(insertions.length, 1);
    assert.equal(insertions[0]!.position, "beforeend");
    // Step: the markup holds each id of this view.
    for (const id of getInspectorIds())
        assert.ok(insertions[0]!.markup.includes(`id="${id}"`), id);
}

function test_insertInspectorRetiredTemplate_adds_a_template_element_and_no_style() {
    // Scenario: the retired inspector markup stays on the page inside a template element.
    // Step: run the function against the stand-ins.
    const { appendedElements, insertions } = collectInsertions(insertInspectorRetiredTemplate);
    // Step: no style element goes on the page.
    assert.deepEqual(appendedElements, []);
    // Step: one block of markup with a template element goes at the end of the parent.
    assert.equal(insertions.length, 1);
    assert.equal(insertions[0]!.position, "beforeend");
    assert.ok(insertions[0]!.markup.includes("<template>"));
}

test("test_insertInspector_adds_its_style_and_its_elements", test_insertInspector_adds_its_style_and_its_elements);
test("test_insertInspectorRetiredTemplate_adds_a_template_element_and_no_style", test_insertInspectorRetiredTemplate_adds_a_template_element_and_no_style);
