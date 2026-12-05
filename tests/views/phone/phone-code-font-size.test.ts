import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode } from "../../real-input.ts";
// const TICK = "#96;";
// const FENCE = "#96;#96;#96;";
// const SOURCE = [
//     "flowchart TD",
//     `  B_ONE["Run ${TICK}go()${TICK} first"]`,
//     `  Q_ONE{"Is ${TICK}a${TICK} set?"}`,
//     `  Q_CHOICE_ONE_Y["Yes ${TICK}y${TICK}"]`,
//     '  Q_CHOICE_ONE_N["No"]',
//     `  B_TWO["Then ${TICK}b()${TICK}<br/>${FENCE}<br/>line one<br/>${FENCE}"]`,
//     `  Q_TWO{"Really ${TICK}c${TICK}?"}`,
//     `  Q_CHOICE_TWO_Y["Yes ${TICK}z${TICK}"]`,
//     '  Q_CHOICE_TWO_N["No"]',
//     "  B_ONE --> Q_ONE",
//     "  Q_ONE --> Q_CHOICE_ONE_Y --> B_TWO --> Q_TWO",
//     "  Q_ONE --> Q_CHOICE_ONE_N",
//     "  Q_TWO --> Q_CHOICE_TWO_Y",
//     "  Q_TWO --> Q_CHOICE_TWO_N",
// ].join("\n");
// type FontSizes = Record<string, number | null>;
type FontSizes = Record<"pickedButton" | "pickedButtonCode" | "activeQuestion" | "activeQuestionCode" | "pastQuestionCode" | "activeChoiceButton" | "activeChoiceButtonCode" | "block" | "blockSpanCode" | "blockCodeBlock", number | null>;

function getTick() {
    return "#96;";
}

function getFence() {
    return "#96;#96;#96;";
}

function getNodeLines() {
    const tick = getTick();
    return [
        `  B_ONE["Run ${tick}go()${tick} first"]`,
        `  Q_ONE{"Is ${tick}a${tick} set?"}`,
        `  Q_CHOICE_ONE_Y["Yes ${tick}y${tick}"]`,
        '  Q_CHOICE_ONE_N["No"]',
        `  B_TWO["Then ${tick}b()${tick}<br/>${getFence()}<br/>line one<br/>${getFence()}"]`,
        `  Q_TWO{"Really ${tick}c${tick}?"}`,
        `  Q_CHOICE_TWO_Y["Yes ${tick}z${tick}"]`,
        '  Q_CHOICE_TWO_N["No"]',
    ];
}

function getEdgeLines() {
    return [
        "  B_ONE --> Q_ONE",
        "  Q_ONE --> Q_CHOICE_ONE_Y --> B_TWO --> Q_TWO",
        "  Q_ONE --> Q_CHOICE_ONE_N",
        "  Q_TWO --> Q_CHOICE_TWO_Y",
        "  Q_TWO --> Q_CHOICE_TWO_N",
    ];
}

function getSource() {
    return ["flowchart TD", ...getNodeLines(), ...getEdgeLines()].join("\n");
}

async function loadPhoneWithActiveSecondQuestion() {
    await resetEditorFixture();
    await setEditorSource(getSource());
    // await waitMilliseconds(600);
    await dispatchMouseClickOnNode("Q_TWO");
    // await waitMilliseconds(600);
}

function getFontSizeSelectors(): Record<keyof FontSizes, string> {
    return {
        pickedButton: ".phone-choice-chosen",
        pickedButtonCode: ".phone-choice-chosen code",
        activeQuestion: "[data-active-question]",
        activeQuestionCode: "[data-active-question] code",
        pastQuestionCode: ".phone-decision-past .phone-question code",
        activeChoiceButton: ".phone-decision:not(.phone-decision-past) .phone-choice",
        activeChoiceButtonCode: ".phone-decision:not(.phone-decision-past) .phone-choice code",
        block: ".phone-block",
        blockSpanCode: ".phone-block code",
        blockCodeBlock: ".phone-block .phone-code-block",
    };
}

async function readFontSizes(): Promise<FontSizes> {
    const selectorsJson = JSON.stringify(getFontSizeSelectors());
    return JSON.parse(await executeExpression(`JSON.stringify(Object.fromEntries(Object.entries(${selectorsJson}).map(([name, selector]) => {
        const element = document.querySelector('#phoneDiagram ' + selector);
        return [name, element ? Number.parseFloat(getComputedStyle(element).fontSize) : null];
    })))`));
}

async function assertPhoneCodeTextHasTheFontSizeOfAPickedChoiceButtonInEveryKindOfRow() {
    await loadPhoneWithActiveSecondQuestion();
    const sizes = await readFontSizes();
    console.log(`MEASURED phone font sizes: ${JSON.stringify(sizes)}`);
    for (const [name, size] of Object.entries(sizes))
        assert.notEqual(size, null, `${name} not found: ${JSON.stringify(sizes)}`);
    // for (const name of ["pickedButtonCode", "activeQuestionCode", "pastQuestionCode", "activeChoiceButtonCode", "blockSpanCode", "blockCodeBlock"])
    for (const name of ["pickedButtonCode", "activeQuestionCode", "pastQuestionCode", "activeChoiceButtonCode", "blockSpanCode", "blockCodeBlock"] as const)
        assert.equal(sizes[name], sizes.pickedButton, `${name}: ${JSON.stringify(sizes)}`);
}

async function assertThePickedButtonCodeSizeIsSmallerThanTheRegularTextOfTheActiveQuestion() {
    await loadPhoneWithActiveSecondQuestion();
    const sizes = await readFontSizes();
    assert.ok(sizes.pickedButton! < sizes.activeQuestion!, JSON.stringify(sizes));
}

async function assertPhoneRegularTextKeepsItsPresentFontSizes() {
    await loadPhoneWithActiveSecondQuestion();
    const sizes = await readFontSizes();
    assert.equal(sizes.pickedButton, 13, JSON.stringify(sizes));
    assert.equal(sizes.activeQuestion, 20, JSON.stringify(sizes));
    assert.equal(sizes.activeChoiceButton, 17, JSON.stringify(sizes));
    assert.equal(sizes.block, 14, JSON.stringify(sizes));
}

async function assertTheMainDiagramCodeFontSizeDoesNotChange() {
    await loadPhoneWithActiveSecondQuestion();
    const size = Number.parseFloat(await executeExpression(`getComputedStyle(document.querySelector('#diagram g.node[id*="flowchart-B_ONE-"] code')).fontSize`));
    assert.equal(size, 16);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_phone_code_text_has_the_font_size_of_a_picked_choice_button_in_every_kind_of_row", assertPhoneCodeTextHasTheFontSizeOfAPickedChoiceButtonInEveryKindOfRow);
    test("test_the_picked_button_code_size_is_smaller_than_the_regular_text_of_the_active_question", assertThePickedButtonCodeSizeIsSmallerThanTheRegularTextOfTheActiveQuestion);
    test("test_phone_regular_text_keeps_its_present_font_sizes", assertPhoneRegularTextKeepsItsPresentFontSizes);
    test("test_the_main_diagram_code_font_size_does_not_change", assertTheMainDiagramCodeFontSizeDoesNotChange);
}

if (import.meta.main) {
    main();
}
