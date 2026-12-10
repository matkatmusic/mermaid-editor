import { executeExpression, waitForExpression } from "../../cdp.ts";
import { resetEditorFixture } from "../../editorHelpers.ts";
import { dispatchMouseClickOnNode } from "../../realInput.ts";

export function getOneSidePath() {
    return ["B_A --> B_B --> B_C", "B_SIDE1 --> B_SIDE2 --> B_B"];
}
export function getThreeParents() {
    return ["B_A --> B_B", "B_ONE --> B_B", "B_T1 --> B_T2 --> B_T3 --> B_B"];
}
export function getNestedSidePath() {
    return [...getOneSidePath(), "B_DEEP --> B_SIDE2"];
}
export function getDecisionSidePath() {
    return [
        "B_A --> B_B",
        'Q_SIDE{"Ask?"}',
        'Q_CHOICE_SIDE_YES["Yes"]',
        'Q_CHOICE_SIDE_NO["No"]',
        "B_START --> Q_SIDE",
        "Q_SIDE --> Q_CHOICE_SIDE_YES --> B_B",
        "Q_SIDE --> Q_CHOICE_SIDE_NO --> B_X",
    ];
}
export function getDiamond() {
    return [
        "B_A --> Q_ASK",
        'Q_ASK{"Ask?"}',
        'Q_CHOICE_ASK_YES["Yes"]',
        'Q_CHOICE_ASK_NO["No"]',
        "Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
        "Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
    ];
}
export function getLoopingSidePath() {
    return [
        "B_A --> B_B",
        'Q_LOOP{"Again?"}',
        'Q_CHOICE_LOOP_AGAIN["Again"]',
        'Q_CHOICE_LOOP_DONE["Done"]',
        "B_LOOP --> Q_LOOP",
        "Q_LOOP --> Q_CHOICE_LOOP_AGAIN --> B_LOOP",
        "Q_LOOP --> Q_CHOICE_LOOP_DONE --> B_B",
    ];
}
// Reads what a view change must not touch.
export function getReadDiagramState() {
    return "JSON.stringify([codeBox.value, editorHistory.length])";
}
export function getLongWalk() {
    return [
        "B_A --> B_1 --> B_2 --> B_3 --> B_4 --> B_5 --> B_6 --> B_7 --> B_8 --> B_9 --> B_10 --> B_11 --> B_12 --> B_13 --> B_14 --> B_15 --> B_16",
        "B_SIDE --> B_1",
    ];
}
// The lowest contrast that is easy to read, for normal text.
export function getReadableContrast() {
    return 4.5;
}
export function getLongBranches() {
    return [
        "B_A --> Q_ASK",
        'Q_ASK{"Ask?"}',
        'Q_CHOICE_ASK_YES["Yes"]',
        'Q_CHOICE_ASK_NO["No"]',
        "Q_ASK --> Q_CHOICE_ASK_YES --> B_Y1 --> B_Y2 --> B_END",
        "Q_ASK --> Q_CHOICE_ASK_NO --> B_N1 --> B_N2 --> B_END",
    ];
}

function containsNodeDeclaration(lines: string[], id: string): boolean {
    for (const line of lines) {
        const startsWithSquareBracket = line.startsWith(`${id}[`);
        const startsWithCurlyBracket = line.startsWith(`${id}{`);
        const isDeclaration = startsWithSquareBracket || startsWithCurlyBracket;
        if (isDeclaration)
            return true;
    }
    return false;
}

// The editor needs one declaration line for each node.
export function buildWalkDiagramText(lines: string[]): string {
    const allIds = lines.join("\n").match(/\b[BQ]_\w+/g);
    const uniqueIds = [...new Set(allIds)];
    const declarations: string[] = [];
    for (const id of uniqueIds) {
        const isDeclared = containsNodeDeclaration(lines, id);
        if (!isDeclared)
            declarations.push(`${id}["${id}"]`);
    }
    const textLines = ["flowchart TD"];
    for (const line of [...declarations, ...lines])
        textLines.push(`  ${line}`);
    textLines.push("");
    return textLines.join("\n");
}

// Opens the diagram and starts the phone walk at B_A.
export async function openWalk(lines: string[]) {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    const text = buildWalkDiagramText(lines);
    await executeExpression(`renderOpenedFile('/tmp/phone-side-paths.mmd', ${JSON.stringify(text)})`);
    await waitForExpression("document.querySelector('#diagram [id*=\"flowchart-B_A-\"]') !== null");
    await dispatchMouseClickOnNode("B_A");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]')?.dataset.nodeId === 'B_A'");
}

// The phone from top to bottom: each node name, and each side button as its text.
export function listPhoneItems() {
    return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-node-id], #phoneDiagram [data-open-toggle]')].map(el => el.dataset.nodeId ?? el.textContent))").then(JSON.parse);
}

export async function dispatchClickOnSideButtonAndWaitForRemoval(text: string) {
    await executeExpression(`[...document.querySelectorAll('#phoneDiagram [data-open-toggle]')].find(el => el.textContent === ${JSON.stringify(text)}).click()`);
    await waitForExpression(`![...document.querySelectorAll('#phoneDiagram [data-open-toggle]')].some(el => el.textContent === ${JSON.stringify(text)})`);
}

// Answers YES and waits for the block where the branches join.
export async function openWalkAndAnswerYesToTheEnd(lines: string[]) {
    await openWalk(lines);
    await executeExpression("document.querySelector('#phoneDiagram [data-choose=Q_CHOICE_ASK_YES]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=B_END]') !== null");
}

export function listSideButtonTexts() {
    return executeExpression<string>("JSON.stringify([...document.querySelectorAll('#phoneDiagram [data-open-toggle]')].map(el => el.textContent))").then(JSON.parse);
}
