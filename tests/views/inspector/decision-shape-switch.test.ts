import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";

// registerBrowserHooks(import.meta.url, openEditorDrawer);

// const SOURCE = [
function getFixtureNodeLines(): string[] {
    return [
        "flowchart TD",
        '  B_START["Start"]',
        '  Q_DIAMOND{"Diamond? } here"}',
        '  Q_HEX{{"Hex? }} here"}}',
        '  Q_CHOICE_DIAMOND_YES["Yes"]',
        '  Q_CHOICE_DIAMOND_NO["No"]',
        '  Q_CHOICE_HEX_YES["Yes"]',
        '  Q_CHOICE_HEX_NO["No"]',
        '  B_END["End"]',
    ];
}

function getFixtureSource(): string {
    const edgeAndClassLines = [
        "  B_START --> Q_DIAMOND",
        "  Q_DIAMOND --> Q_CHOICE_DIAMOND_YES --> Q_HEX",
        "  Q_DIAMOND --> Q_CHOICE_DIAMOND_NO --> B_END",
        "  Q_HEX --> Q_CHOICE_HEX_YES --> B_END",
        "  Q_HEX --> Q_CHOICE_HEX_NO --> B_END",
        "  classDef Decision fill:#ffff00,stroke:#000000",
        "  class Q_DIAMOND Decision",
    ];
    return [...getFixtureNodeLines(), ...edgeAndClassLines].join("\n");
}

async function loadFixtureAndSelect(id: string) {
    await resetEditorFixture();
    await setEditorSource(getFixtureSource());
    // await waitMilliseconds(600);
    await dispatchMouseClickOnNode(id);
    // await waitMilliseconds(300);
}

interface SwitchState {
    isShown: boolean;
    isOnDiamondSide: boolean;
}

async function readSwitchState(): Promise<SwitchState> {
    // return JSON.parse(await executeExpression(`JSON.stringify((() => {
    // })())`));
    return JSON.parse(await executeExpression<string>(`JSON.stringify((() => {
        const row = document.getElementById('decisionShapeRow');
        const rect = row.getBoundingClientRect();
        return { isShown: !row.hidden && rect.width > 0 && rect.height > 0, isOnDiamondSide: document.getElementById('decisionShapeSwitch').checked };
    })())`)) as SwitchState;
}

async function assertTypeRowSaysDecisionAndNotQuestion() {
    await loadFixtureAndSelect("Q_HEX");
    const rowText: string = await executeExpression("document.getElementById('nodeKindRow').textContent");
    assert.ok(rowText.includes("Decision"), rowText);
    assert.ok(!rowText.includes("Question"), rowText);
}

async function assertSwitchIsHiddenForAStaticBlock() {
    await loadFixtureAndSelect("B_END");
    assert.equal((await readSwitchState()).isShown, false);
}

async function assertSwitchIsHiddenForAChoice() {
    await loadFixtureAndSelect("Q_CHOICE_HEX_YES");
    assert.equal((await readSwitchState()).isShown, false);
}

async function assertSwitchKnobIsOnTheDiamondSideForABraceDecision() {
    await loadFixtureAndSelect("Q_DIAMOND");
    assert.deepEqual(await readSwitchState(), { isShown: true, isOnDiamondSide: true });
}

async function assertSwitchKnobIsOnTheHexagonSideForADoubleBraceDecision() {
    await loadFixtureAndSelect("Q_HEX");
    assert.deepEqual(await readSwitchState(), { isShown: true, isOnDiamondSide: false });
}

async function assertSwitchIsHiddenWhileSeveralNodesAreSelected() {
    await loadFixtureAndSelect("Q_HEX");
    await dispatchMouseClickOnNode("Q_DIAMOND", Modifier.Meta);
    // await waitMilliseconds(300);
    assert.equal((await readSwitchState()).isShown, false);
}

function registerDecisionShapeSwitchTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_type_row_says_decision_and_not_question", assertTypeRowSaysDecisionAndNotQuestion);
    test("test_switch_is_hidden_for_a_static_block", assertSwitchIsHiddenForAStaticBlock);
    test("test_switch_is_hidden_for_a_choice", assertSwitchIsHiddenForAChoice);
    test("test_switch_knob_is_on_the_diamond_side_for_a_brace_decision", assertSwitchKnobIsOnTheDiamondSideForABraceDecision);
    test("test_switch_knob_is_on_the_hexagon_side_for_a_double_brace_decision", assertSwitchKnobIsOnTheHexagonSideForADoubleBraceDecision);
    test("test_the_switch_is_hidden_while_several_nodes_are_selected", assertSwitchIsHiddenWhileSeveralNodesAreSelected);
}

describe("decision shape switch", registerDecisionShapeSwitchTests);
