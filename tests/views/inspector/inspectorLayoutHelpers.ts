import { executeExpression } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";
import { dispatchMouseClickOnNode } from "../../realInput.ts";

export function getInspectorLayoutSource(): string {
    return ["flowchart TD", '  B_START["Start"]', '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]', '  B_END["End"]', "  B_START --> Q_ASK", "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END"].join("\n");
}

export interface ItemBox { left: number; right: number; top: number; bottom: number }

export function isBoxIntersectingBox(first: ItemBox, second: ItemBox) {
    return first.left < second.right && second.left < first.right && first.top < second.bottom && second.top < first.bottom;
}

interface InspectorMeasurement {
    nodeTextLabelFont: number; kindLabelFont: number; parentFont: number;
    kindRow: ItemBox & { height: number }; nameInput: ItemBox & { height: number }; nameCheck: ItemBox & { height: number };
    textInput: ItemBox & { height: number }; notesInput: ItemBox & { height: number }; textHint: ItemBox & { height: number }; notesHint: ItemBox & { height: number };
    classPicker: ItemBox & { height: number }; destination: ItemBox & { height: number };
    // firstAction: ItemBox & { height: number };
}

// The action buttons moved to the right-click menu, so the Walk back button is the first button of the row.
// firstAction: box(document.querySelector('#nodeInspectorActions button')),
// Task 193: no button row. firstAction: box(document.querySelector('#nodeInspectorButtonsRow button')),
// async function measureInspector() {
async function measureInspector(): Promise<InspectorMeasurement> {
    // return executeExpression(`JSON.stringify((() => {
    return executeExpression<string>(`JSON.stringify((() => {
    const box = (element) => { const rect = element.getBoundingClientRect(); return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, height: rect.height }; };
    const byId = (id) => box(document.getElementById(id));
    const fontSize = (element) => parseFloat(getComputedStyle(element).fontSize);
    const nodeTextLabel = document.getElementById('nodeTextInput').closest('label').querySelector('span');
    return {
      nodeTextLabelFont: fontSize(nodeTextLabel), kindLabelFont: fontSize(document.querySelector('#nodeKindRow label')), parentFont: fontSize(document.getElementById('nodeParentLabel')),
      kindRow: byId('nodeKindRow'), nameInput: byId('nodeNameInput'), nameCheck: byId('nodeNameCheck'),
      textInput: byId('nodeTextInput'), notesInput: byId('nodeNotesInput'), textHint: byId('nodeTextHint'), notesHint: byId('nodeNotesHint'),
      classPicker: byId('classPickerBtn'), destination: byId('destinationInput'),
    };
  })())`).then(JSON.parse);
}

export async function selectChoiceAndMeasure() {
    await resetEditorFixture();
    await setEditorSource(getInspectorLayoutSource());
    // await waitMilliseconds(500);
    await dispatchMouseClickOnNode("Q_CHOICE_ASK_YES");
    // await waitMilliseconds(300);
    return measureInspector();
}

// async function selectNodeAndMeasureKindRow(id: string) {
interface KindRowMeasurement {
    items: { staticLabel: ItemBox; decisionLabel: ItemBox; choiceLabel: ItemBox; shapeSwitchLabel: ItemBox };
    shapeSwitchShown: boolean; alignButtons: ItemBox[]; inspector: ItemBox;
}

export async function selectNodeAndMeasureKindRow(id: string): Promise<KindRowMeasurement> {
    await resetEditorFixture();
    await setEditorSource(getInspectorLayoutSource());
    // await waitMilliseconds(500);
    await dispatchMouseClickOnNode(id);
    // await waitMilliseconds(300);
    // return executeExpression(`JSON.stringify((() => {
    return executeExpression<string>(`JSON.stringify((() => {
    const box = (element) => { const rect = element.getBoundingClientRect(); return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }; };
    const labelOf = (checkboxId) => box(document.getElementById(checkboxId).closest('label'));
    const items = { staticLabel: labelOf('nodeKindStatic'), decisionLabel: labelOf('nodeKindQuestion'), choiceLabel: labelOf('nodeKindChoice'), shapeSwitchLabel: box(document.getElementById('decisionShapeRow')) };
    const shapeSwitchShown = !document.getElementById('decisionShapeRow').hidden;
    const alignButtons = [...document.querySelectorAll('#nodeAlignRow button')].map(box);
    return { items, shapeSwitchShown, alignButtons, inspector: box(document.getElementById('nodeInspector')) };
  })())`).then(JSON.parse);
}
