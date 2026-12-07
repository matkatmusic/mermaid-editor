import { decisionShapeSwitch, nodeTextInput } from '../../app/dom.ts';
// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';
import { updateDecisionShape, updateNodeText } from './editorCommit.ts';
import { getIsPointerPressed } from './editorPointerPressed.ts';

function writeNodeTextOnCommitKey(event: KeyboardEvent) {
    const isEnter = event.key === 'Enter';
    const isTab = event.key === 'Tab';
    const isCommitKey = isEnter || isTab;
    if (!isCommitKey)
        return;
    const isShiftEnter = isEnter && event.shiftKey;
    if (isShiftEnter)
        return;
    event.preventDefault();
    updateNodeText();
}
// Each opening character that surrounds selected text, with its closing character.
function getClosingCharacter(openingCharacter: string) {
    const closingCharacters = new Map([['`', '`'], ["'", "'"], ['"', '"'], ['[', ']'], ['{', '}'], ['(', ')'], ['|', '|']]);
    return closingCharacters.get(openingCharacter);
}
function wrapNodeTextSelection(event: InputEvent) {
    if (event.inputType !== 'insertText')
        return;
    const closingCharacter = getClosingCharacter(event.data!);
    if (!closingCharacter)
        return;
    const start = nodeTextInput.selectionStart;
    const end = nodeTextInput.selectionEnd;
    if (start === end)
        return;
    event.preventDefault();
    // execCommand, unlike a write of the value, keeps the undo of the text box.
    document.execCommand('insertText', false, event.data + nodeTextInput.value.slice(start, end) + closingCharacter);
    nodeTextInput.setSelectionRange(start + 1, end + 1);
}
function writeNodeTextAfterClick(id: string | null, text: string) {
    function writeNodeTextLater() {
        updateNodeText(id, text);
    }
    function scheduleCommitAfterClick() {
        setTimeout(writeNodeTextLater);
    }
    // A re-render before mouseup swallows the click, so write after the click lands.
    document.addEventListener('pointerup', scheduleCommitAfterClick, { once: true });
}
// Click-away writes the text but skips the move-on step.
function writeNodeTextOnChange() {
    const state = getState();
    state.advanceAfterDecisionText = null;
    state.focusDestinationAfterTextId = null;
    // const id = state.selectedEditorNodeId;
    const id = state.selectedEditorNodeId ?? state.selectedSubgraphId;
    // const text = nodeTextInput.value.trim();
    // The text goes into the file as typed, with the spaces at its two ends.
    const text = nodeTextInput.value;
    const isPointerPressed = getIsPointerPressed();
    if (isPointerPressed) {
        writeNodeTextAfterClick(id, text);
        return;
    }
    updateNodeText(id, text);
}
// The switch is on the diamond side when checked.
function updateDecisionShapeOnSwitch() {
    const state = getState();
    updateDecisionShape(state.selectedEditorNodeId, !decisionShapeSwitch.checked);
}
export function addNodeTextEventListeners() {
    nodeTextInput.addEventListener('keydown', writeNodeTextOnCommitKey);
    nodeTextInput.addEventListener('beforeinput', wrapNodeTextSelection);
    nodeTextInput.addEventListener('change', writeNodeTextOnChange);
    decisionShapeSwitch.addEventListener('change', updateDecisionShapeOnSwitch);
}
