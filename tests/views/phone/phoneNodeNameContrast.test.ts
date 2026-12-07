import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { getReadableContrast, getShownBlocksSelector, selectYesAnswer, openNodeNamesDiagram } from "./phoneNodeNameHelpers.ts";

function getColorHelpersScript(): string {
    return `
        const readColor = (text) => text.match(/rgba?\\([^)]*\\)/g).map((color) => color.match(/[\\d.]+/g).map(Number));
        const luminance = (color) => {
            const [red, green, blue] = color.slice(0, 3).map((part) => part / 255)
                .map((part) => part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
            return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        };`;
}

function getFillContrastScript(): string {
    return `
        const contrastOfFill = (fill, mask, nameColor) => {
            const shownFill = fill.slice(0, 3).map((part, index) => part * (1 - mask[3]) + mask[index] * mask[3]);
            const levels = [luminance(nameColor), luminance(shownFill)].sort((a, b) => b - a);
            return (levels[0] + 0.05) / (levels[1] + 0.05);
        };`;
}

// A passed block's grey mask lies under the name row, so it changes the fill only.
function getBlockContrastsScript(): string {
    return `
        const contrastsOfBlock = (block) => {
            const style = getComputedStyle(block);
            const fills = readColor(style.backgroundImage === 'none' ? style.backgroundColor : style.backgroundImage);
            const masked = block.closest('.phone-block-past, .phone-decision-past');
            const mask = masked ? readColor(getComputedStyle(masked, '::after').backgroundColor)[0] : [0, 0, 0, 0];
            const row = block.querySelector('.phone-node-name');
            const nameColor = readColor(getComputedStyle(block.querySelector('.phone-node-id')).color)[0];
            const name = block.dataset.nodeId + (masked ? ' passed' : '');
            return fills.map((fill) => [name, contrastOfFill(fill, mask, nameColor), getComputedStyle(row).zIndex]);
        };`;
}

function getContrastExpression(isDark: boolean): string {
    return `(() => {
        const wasDark = document.body.classList.contains('dark');
        document.body.classList.toggle('dark', ${isDark});
        ${getColorHelpersScript()}
        ${getFillContrastScript()}
        ${getBlockContrastsScript()}
        const contrasts = [...document.querySelectorAll('${getShownBlocksSelector()}')].flatMap(contrastsOfBlock);
        document.body.classList.toggle('dark', wasDark);
        return contrasts;
    })()`;
}

function getHasPassedBlock(contrasts: [string, number, string][]): boolean {
    let hasPassedBlock = false;
    for (const [name] of contrasts) {
        const isPassedBlock = name.endsWith(" passed");
        if (isPassedBlock)
            hasPassedBlock = true;
    }
    return hasPassedBlock;
}

async function assertEachNodeNameIsEasyToRead(isDark: boolean, isAnswered: boolean) {
    await openNodeNamesDiagram();
    if (isAnswered)
        await selectYesAnswer();
    const contrasts = await executeExpression<[string, number, string][]>(getContrastExpression(isDark));
    assert.equal(getHasPassedBlock(contrasts), isAnswered);
    for (const [name, contrast, zIndex] of contrasts) {
        assert.ok(contrast >= getReadableContrast(), `${name}: contrast ${contrast}`);
        assert.equal(zIndex, "1", name);
    }
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    const settings = [["dark", true, false], ["dark_after_an_answer", true, true], ["light", false, false], ["light_after_an_answer", false, true]] as const;
    for (const [settingName, isDark, isAnswered] of settings) {
        test(`test_each_node_name_is_easy_to_read_on_its_block_in_the_${settingName}_setting`, assertEachNodeNameIsEasyToRead.bind(null, isDark, isAnswered));
    }
}

if (import.meta.main) {
    main();
}
