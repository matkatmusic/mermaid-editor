import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

function getDiagramHeaderLines() {
    return [
        "flowchart TD",
        "  classDef blue fill:#79d4fb,stroke:#000000",
        "  classDef pink fill:#fc00ff,stroke:#000000",
        "  classDef yellow fill:#ffff00,stroke:#000000",
    ];
}

function getDiagramNodeLines() {
    return [
        '  B_A["Read the `code` first"]',
        '  B_B["Say what you see"]',
        '  Q_ASK{"Do they agree?"}',
        '  Q_CHOICE_ASK_YES["Yes"]',
        '  Q_CHOICE_ASK_NO["No"]',
        '  B_END["End"]',
    ];
}

function getDiagramClassAndEdgeLines() {
    return [
        "  class B_A blue",
        "  class B_B pink",
        "  class Q_ASK yellow",
        '  %% ==props==: {"blockId":"Q_ASK","note":"Wait for the answer"}',
        "  B_A --> B_B --> Q_ASK",
        "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
        "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
    ];
}

function getDiagramWithColoredBlocks() {
    return [...getDiagramHeaderLines(), ...getDiagramNodeLines(), ...getDiagramClassAndEdgeLines(), ""].join("\n");
}

// The lowest contrast that is easy to read, for normal text.
function getReadableContrast() {
    return 4.5;
}

async function openDiagram() {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`renderOpenedFile('/tmp/phone-past-text.mmd', ${JSON.stringify(getDiagramWithColoredBlocks())})`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]')?.dataset.nodeId === 'B_A'");
    // The note starts closed; its button opens it.
    await executeExpression("document.querySelector('#phoneDiagram .phone-note-mark').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-note') !== null");
}

async function openAnsweredDiagram() {
    await openDiagram();
    await executeExpression(`document.querySelector('#phoneDiagram [data-choose="Q_CHOICE_ASK_YES"]').click()`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=\"B_END\"]') !== null");
}

function buildColorMathScript() {
    return `const readColors = (text) => text.match(/rgba?\\([^)]*\\)/g).map((color) => color.match(/[\\d.]+/g).map(Number));
        const luminance = (color) => {
            const [red, green, blue] = color.map((part) => part / 255)
                .map((part) => part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
            return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        };
        const blend = (color, mask) => color.slice(0, 3).map((part, index) => part * (1 - mask[3]) + mask[index] * mask[3]);
        const hasFill = (element) => getComputedStyle(element).backgroundImage !== 'none' || getComputedStyle(element).backgroundColor !== 'rgba(0, 0, 0, 0)';`;
}

function buildStackingScript() {
    return `const isAboveMask = (element, masked) => {
            for (let current = element; current !== masked.parentElement; current = current.parentElement) {
                const style = getComputedStyle(current);
                if (style.position !== 'static' && Number(style.zIndex) >= 1)
                    return true;
            }
            return false;
        };`;
}

// A see-through code fill lies on the fill of its block.
function buildFillLayersScript() {
    return `const readFillLayers = (element) => {
            const layers = [];
            for (let filled = element; filled; filled = filled.parentElement) {
                if (!hasFill(filled))
                    continue;
                const style = getComputedStyle(filled);
                const colors = readColors(style.backgroundImage === 'none' ? style.backgroundColor : style.backgroundImage);
                layers.push(colors);
                if (colors.every((color) => (color[3] ?? 1) === 1))
                    break;
            }
            return layers;
        };`;
}

function buildFillBlendScript() {
    return `const blendFills = (layers) => {
            let fills = layers.pop().map((color) => color.slice(0, 3));
            for (const layer of layers.reverse())
                fills = fills.flatMap((under) => layer.map((over) => blend(under, [over[0], over[1], over[2], over[3] ?? 1])));
            return fills;
        };`;
}

function buildTextNodeScript() {
    return `const measureTextNode = (textNode, masked, mask) => {
            const element = textNode.parentElement;
            const textColor = readColors(getComputedStyle(element).color)[0].slice(0, 3);
            const shownText = isAboveMask(element, masked) ? textColor : blend(textColor, mask);
            const contrasts = [];
            for (const fill of blendFills(readFillLayers(element))) {
                const levels = [luminance(shownText), luminance(blend(fill, mask))].sort((a, b) => b - a);
                contrasts.push([textNode.textContent, (levels[0] + 0.05) / (levels[1] + 0.05)]);
            }
            return contrasts;
        };`;
}

function buildMaskedBlockScript() {
    return `const measureMaskedBlock = (masked) => {
            const mask = readColors(getComputedStyle(masked, '::after').backgroundColor)[0];
            const walker = document.createTreeWalker(masked, NodeFilter.SHOW_TEXT);
            const contrasts = [];
            while (walker.nextNode()) {
                if (!walker.currentNode.textContent.trim())
                    continue;
                if (walker.currentNode.parentElement.closest('.phone-node-name'))
                    continue;
                contrasts.push(...measureTextNode(walker.currentNode, masked, mask));
            }
            return contrasts;
        };`;
}

function buildMeasureHelpersScript() {
    return [buildColorMathScript(), buildStackingScript(), buildFillLayersScript(), buildFillBlendScript(), buildTextNodeScript(), buildMaskedBlockScript()].join("\n        ");
}

// Each text of a passed block gets its contrast as drawn: the mask hides colors beneath it.
function measurePastTextContrasts(isDark: boolean) {
    return executeExpression<[string, number][]>(`(() => {
        const wasDark = document.body.classList.contains('dark');
        document.body.classList.toggle('dark', ${isDark});
        ${buildMeasureHelpersScript()}
        const contrasts = [];
        for (const masked of document.querySelectorAll('#phoneDiagram .phone-block-past, #phoneDiagram .phone-decision-past'))
            contrasts.push(...measureMaskedBlock(masked));
        document.body.classList.toggle('dark', wasDark);
        return contrasts;
    })()`);
}

function assertEveryPassedTextIsMeasured(contrasts: [string, number][]) {
    const expectedTexts = ["Say what you see", "Do they agree?", "Yes", "No", "code", "2 choices", "Wait for the answer", "hide"];
    for (const text of expectedTexts) {
        let isMeasured = false;
        for (const [shown] of contrasts) {
            const isTextShown = shown.includes(text);
            if (isTextShown)
                isMeasured = true;
        }
        assert.ok(isMeasured, `no passed text "${text}"`);
    }
}

async function assertPastTextIsEasyToRead(isDark: boolean) {
    await openAnsweredDiagram();
    const contrasts = await measurePastTextContrasts(isDark);
    assertEveryPassedTextIsMeasured(contrasts);
    for (const [text, contrast] of contrasts)
        assert.ok(contrast >= getReadableContrast(), `"${text}": contrast ${contrast}`);
}

async function assertChoiceCountIsEasyToReadInLightSetting() {
    await openDiagram();
    const colors = await executeExpression<string[]>(`(() => {
        document.body.classList.remove('dark');
        return [getComputedStyle(document.querySelector('#phoneDiagram .phone-choice-count')).color, getComputedStyle(document.getElementById('phoneOutput')).backgroundColor];
    })()`);
    assert.deepEqual(colors, ["rgb(0, 0, 0)", "rgb(255, 255, 255)"]);
}

async function assertPastTextIsEasyToReadInDarkSetting() {
    await assertPastTextIsEasyToRead(true);
}

async function assertPastTextIsEasyToReadInLightSetting() {
    await assertPastTextIsEasyToRead(false);
}

function registerPhonePastTextContrastTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_the_choice_count_of_an_open_decision_is_easy_to_read_in_the_light_setting", assertChoiceCountIsEasyToReadInLightSetting);
    test("test_the_text_of_a_passed_phone_block_is_easy_to_read_in_the_dark_setting", assertPastTextIsEasyToReadInDarkSetting);
    test("test_the_text_of_a_passed_phone_block_is_easy_to_read_in_the_light_setting", assertPastTextIsEasyToReadInLightSetting);
}

describe("phone past text contrast", registerPhonePastTextContrastTests);
