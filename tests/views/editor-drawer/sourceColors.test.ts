import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editorHelpers.ts";

function getTestDiagram() {
    return [
        "flowchart TD",
        "  %% note",
        "  %% ==props==: {\"blockId\":\"B_A\"}",
        "  B_A[\"first block\"]",
        "  B_B[second]",
        "  B_A --> |yes| B_B",
        "  classDef big fill:#eee",
        "  class B_A big",
    ].join("\n");
}

// Writes the source with no input event, so no other part of the page writes the source afterwards.
async function writeSource(source: string) {
    await resetEditorFixture();
    await executeExpression(`codeBox.value = ${JSON.stringify(source)}`);
    await waitForTwoFrames();
}

// null means: no colored page element reads exactly this text.
async function readShownColor(text: string) {
    return executeExpression<string | null>(`(() => {
        const span = [...document.querySelectorAll('#code .cm-content span')].find((element) => element.textContent === ${JSON.stringify(text)});
        if (!span)
            return null;
        return getComputedStyle(span).color;
    })()`);
}

async function readVariableColor(variableName: string) {
    return executeExpression<string>(`(() => {
        const probe = document.body.appendChild(document.createElement('span'));
        probe.style.color = 'var(${variableName})';
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    })()`);
}

async function assertShownColors(texts: string[], variableName: string) {
    const expected = await readVariableColor(variableName);
    for (const text of texts)
        assert.equal(await readShownColor(text), expected, text);
}

async function assertCommentLineHasTheCommentColor() {
    // Scenario: a %% line is a comment.
    await writeSource(getTestDiagram());
    await assertShownColors(["%% note"], "--tok-comment");
}

async function assertPropsMarkerHasTheKeyWordColor() {
    // Scenario: ==props== inside a comment line is a key word.
    await writeSource(getTestDiagram());
    await assertShownColors(["==props=="], "--tok-keyword");
}

async function assertBlockNameHasTheBlockNameColor() {
    // Scenario: a word that is not a key word is a block name.
    await writeSource(getTestDiagram());
    await assertShownColors(["B_B"], "--tok-block-name");
}

async function assertBlockTextHasTheBlockTextColor() {
    // Scenario: quoted text and text between brackets are block text.
    await writeSource(getTestDiagram());
    await assertShownColors(["\"first block\"", "second"], "--tok-block-text");
}

async function assertKeyWordsAndArrowMarksHaveTheKeyWordColor() {
    // Scenario: diagram words, arrow marks and | marks are key words.
    await writeSource(getTestDiagram());
    await assertShownColors(["flowchart", "TD", "classDef", "class", "-->", "|"], "--tok-keyword");
}

async function assertChoiceWordHasTheBlockTextColor() {
    // Scenario: the word between | marks is block text.
    await writeSource(getTestDiagram());
    await assertShownColors(["yes"], "--tok-block-text");
}

async function assertAddedDiagramWordsHaveTheKeyWordColor() {
    // Scenario: graph, direction and the direction names are key words.
    await writeSource("graph BT\n  subgraph S\n    direction RL\n  end\n  direction TB");
    await assertShownColors(["graph", "BT", "direction", "RL", "TB"], "--tok-keyword");
}

async function assertStyleAndLinkStyleLinesColorOnlyTheKeyWordAndTheBlockName() {
    // Scenario: the style values keep the plain text color.
    await writeSource("flowchart TD\n  B_A --> B_B\n  style B_A fill:#eee\n  linkStyle 0 stroke:#333");
    await assertShownColors(["style", "linkStyle"], "--tok-keyword");
    // Step: no colored page element holds a part of a style value.
    const coloredValues = await executeExpression<number>("[...document.querySelectorAll('#code .cm-content span')].filter((element) => /fill|stroke|eee|333/.test(element.textContent)).length");
    assert.equal(coloredValues, 0);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_comment_line_has_the_comment_color", assertCommentLineHasTheCommentColor);
    test("test_props_marker_has_the_key_word_color", assertPropsMarkerHasTheKeyWordColor);
    test("test_block_name_has_the_block_name_color", assertBlockNameHasTheBlockNameColor);
    test("test_block_text_has_the_block_text_color", assertBlockTextHasTheBlockTextColor);
    test("test_key_words_and_arrow_marks_have_the_key_word_color", assertKeyWordsAndArrowMarksHaveTheKeyWordColor);
    test("test_choice_word_has_the_block_text_color", assertChoiceWordHasTheBlockTextColor);
    test("test_added_diagram_words_have_the_key_word_color", assertAddedDiagramWordsHaveTheKeyWordColor);
    test("test_style_and_link_style_lines_color_only_the_key_word_and_the_block_name", assertStyleAndLinkStyleLinesColorOnlyTheKeyWordAndTheBlockName);
}

if (import.meta.main) {
    main();
}
