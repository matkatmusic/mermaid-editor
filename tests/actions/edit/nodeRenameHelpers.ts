import { executeExpression, send } from "../../cdp.ts";
import { resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";
import { dispatchMouseClickOnNode, KeyName, dispatchKeyPress } from "../../realInput.ts";

function getMoodBlockLines() {
    return [
        "flowchart TD",
        '  B_START["Start"]',
        '  Q_MOOD{"Mood?"}',
        '  Q_MOODY{"Moody?"}',
        '  Q_CHOICE_MOOD_GOOD["Good"]',
        '  Q_CHOICE_MOOD_BAD["Bad"]',
        '  Q_CHOICE_MOODY_YES["Yes"]',
        '  Q_CHOICE_MOODY_NO["No"]',
        '  B_END["End"]',
    ];
}

function getMoodArrowAndStyleLines() {
    return [
        "  B_START --> Q_MOOD",
        "  Q_MOOD --> Q_CHOICE_MOOD_GOOD --> Q_MOODY",
        "  Q_MOOD --> Q_CHOICE_MOOD_BAD --> B_END",
        "  Q_MOODY --> Q_CHOICE_MOODY_YES --> B_END",
        "  Q_MOODY --> Q_CHOICE_MOODY_NO --> B_END",
        "  classDef question fill:#fff",
        "  class Q_MOOD,Q_MOODY question",
    ];
}

export function getMoodSource() {
    return [...getMoodBlockLines(), ...getMoodArrowAndStyleLines()].join("\n");
}

export async function openSourceAndSelect(source: string, id: string) {
    await resetEditorFixture();
    await setEditorSource(source);
    // await waitMilliseconds(500);
    await dispatchMouseClickOnNode(id);
    // await waitMilliseconds(300);
}

export async function dispatchNodeNameKeystrokes(name: string) {
    // Scenario: real keystrokes in the Node Name box: select the old name, then type over it.
    await executeExpression("(() => { const input = document.getElementById('nodeNameInput'); input.focus(); input.select(); })()");
    if (name === "")
        await dispatchKeyPress(KeyName.Backspace);
    for (const character of name)
        await send("Input.dispatchKeyEvent", { type: "char", text: character, key: character });
}

export async function dispatchNodeNameThenKeyPress(name: string, key: typeof KeyName.Tab | typeof KeyName.Enter) {
    await dispatchNodeNameKeystrokes(name);
    await dispatchKeyPress(key);
    await executeExpression("window.editorActionPromise");
    // await waitMilliseconds(500);
}

export async function readSource(): Promise<string> {
    return executeExpression("codeBox.value");
}

export async function readCheck(): Promise<string> {
    return executeExpression("document.getElementById('nodeNameCheck').textContent");
}

export async function readKindRow() {
    // return executeExpression(`JSON.stringify({
    // })`).then(JSON.parse);
    return executeExpression<string>(`JSON.stringify({
    static: document.getElementById('nodeKindStatic').checked,
    question: document.getElementById('nodeKindQuestion').checked,
    choice: document.getElementById('nodeKindChoice').checked,
    disabled: ['nodeKindStatic', 'nodeKindQuestion', 'nodeKindChoice'].every((id) => document.getElementById(id).disabled),
    parent: document.getElementById('nodeParentLabel').textContent.trim(),
  })`).then(parseKindRowJson);
}

function parseKindRowJson(json: string) {
    return JSON.parse(json) as { static: boolean; question: boolean; choice: boolean; disabled: boolean; parent: string };
}

export function countWholeWord(source: string, word: string) {
    const wholeWordPattern = new RegExp(`(?<![A-Za-z0-9_])${word}(?![A-Za-z0-9_])`, "g");
    const wholeWordMatches = source.match(wholeWordPattern);
    const hasWholeWordMatches = wholeWordMatches !== null;
    if (hasWholeWordMatches)
        return wholeWordMatches.length;
    return 0;
}
