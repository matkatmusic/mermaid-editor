import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const DIAGRAM_WITH_COLORED_BLOCKS = [
    "flowchart TD",
    "  classDef blue fill:#79d4fb,stroke:#000000",
    "  classDef pink fill:#fc00ff,stroke:#000000",
    "  classDef yellow fill:#ffff00,stroke:#000000",
    '  B_A["Read the `code` first"]',
    '  B_B["Say what you see"]',
    '  Q_ASK{"Do they agree?"}',
    '  Q_CHOICE_ASK_YES["Yes"]',
    '  Q_CHOICE_ASK_NO["No"]',
    '  B_END["End"]',
    "  class B_A blue",
    "  class B_B pink",
    "  class Q_ASK yellow",
    '  %% ==props==: {"blockId":"Q_ASK","note":"Wait for the answer"}',
    "  B_A --> B_B --> Q_ASK",
    "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
    "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
    "",
].join("\n");

// The lowest contrast that is easy to read, for normal text.
const READABLE_CONTRAST = 4.5;

async function openDiagram() {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`showOpenedFile('/tmp/phone-past-text.mmd', ${JSON.stringify(DIAGRAM_WITH_COLORED_BLOCKS)})`);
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

// The contrast of each text of a passed block, as drawn: the mask changes a color only when it lies above it.
function measurePastTextContrasts(isDark: boolean) {
    return executeExpression<[string, number][]>(`(() => {
        const wasDark = document.body.classList.contains('dark');
        document.body.classList.toggle('dark', ${isDark});
        const readColors = (text) => text.match(/rgba?\\([^)]*\\)/g).map((color) => color.match(/[\\d.]+/g).map(Number));
        const luminance = (color) => {
            const [red, green, blue] = color.map((part) => part / 255)
                .map((part) => part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
            return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        };
        const blend = (color, mask) => color.slice(0, 3).map((part, index) => part * (1 - mask[3]) + mask[index] * mask[3]);
        const hasFill = (element) => getComputedStyle(element).backgroundImage !== 'none' || getComputedStyle(element).backgroundColor !== 'rgba(0, 0, 0, 0)';
        const contrasts = [];
        for (const masked of document.querySelectorAll('#phoneDiagram .phone-block-past, #phoneDiagram .phone-decision-past')) {
            const mask = readColors(getComputedStyle(masked, '::after').backgroundColor)[0];
            const walker = document.createTreeWalker(masked, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
                const element = walker.currentNode.parentElement;
                if (!walker.currentNode.textContent.trim())
                    continue;
                if (element.closest('.phone-node-name'))
                    continue;
                let isAboveMask = false;
                for (let current = element; current !== masked.parentElement; current = current.parentElement) {
                    const style = getComputedStyle(current);
                    if (style.position !== 'static' && Number(style.zIndex) >= 1)
                        isAboveMask = true;
                }
                let filled = element;
                while (!hasFill(filled))
                    filled = filled.parentElement;
                // A see-through code fill lies on the fill of its block.
                const layers = [];
                for (; filled; filled = filled.parentElement) {
                    if (!hasFill(filled))
                        continue;
                    const style = getComputedStyle(filled);
                    const colors = readColors(style.backgroundImage === 'none' ? style.backgroundColor : style.backgroundImage);
                    layers.push(colors);
                    if (colors.every((color) => (color[3] ?? 1) === 1))
                        break;
                }
                let fills = layers.pop().map((color) => color.slice(0, 3));
                for (const layer of layers.reverse())
                    fills = fills.flatMap((under) => layer.map((over) => blend(under, [over[0], over[1], over[2], over[3] ?? 1])));
                const textColor = readColors(getComputedStyle(element).color)[0].slice(0, 3);
                const shownText = isAboveMask ? textColor : blend(textColor, mask);
                for (const fill of fills) {
                    const levels = [luminance(shownText), luminance(blend(fill, mask))].sort((a, b) => b - a);
                    contrasts.push([walker.currentNode.textContent, (levels[0] + 0.05) / (levels[1] + 0.05)]);
                }
            }
        }
        document.body.classList.toggle('dark', wasDark);
        return contrasts;
    })()`);
}

test("test_the_choice_count_of_an_open_decision_is_easy_to_read_in_the_light_setting", async () => {
    await openDiagram();
    const colors = await executeExpression<string[]>(`(() => {
        document.body.classList.remove('dark');
        return [getComputedStyle(document.querySelector('#phoneDiagram .phone-choice-count')).color, getComputedStyle(document.getElementById('phoneOutput')).backgroundColor];
    })()`);
    assert.deepEqual(colors, ["rgb(0, 0, 0)", "rgb(255, 255, 255)"]);
});

for (const [settingName, isDark] of [["dark", true], ["light", false]] as const) {
    test(`test_the_text_of_a_passed_phone_block_is_easy_to_read_in_the_${settingName}_setting`, async () => {
        await openAnsweredDiagram();
        const contrasts = await measurePastTextContrasts(isDark);
        for (const text of ["Say what you see", "Do they agree?", "Yes", "No", "code", "2 choices", "Wait for the answer", "hide"])
            assert.ok(contrasts.some(([shown]) => shown.includes(text)), `no passed text "${text}"`);
        for (const [text, contrast] of contrasts)
            assert.ok(contrast >= READABLE_CONTRAST, `"${text}": contrast ${contrast}`);
    });
}
