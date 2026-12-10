import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { getLongName, getOldBlockHeights, getShownBlocksSelector, openNodeNamesDiagram, openSidePath } from "./phoneNodeNameHelpers.ts";

function buildBlockLookupScript() {
    return `
        const id = block.dataset.nodeId;
        const name = block.querySelector('.phone-node-id');
        const button = block.querySelector('.phone-node-id + button.phone-copy-name');
        if (!name || !button)
            return [id + ' has no name with a button directly after it'];
        const blockBox = block.getBoundingClientRect();
        const nameBox = name.getBoundingClientRect();
        const buttonBox = button.getBoundingClientRect();
        const textBox = block.querySelector('span').getBoundingClientRect();`;
}

function buildFaultChecksScript() {
    return `
        const found = [];
        if (name.textContent !== id) found.push(id + ' shows the name ' + name.textContent);
        if (button.textContent !== '📋') found.push(id + ' has the button text ' + button.textContent);
        if (nameBox.left - blockBox.left > 8) found.push(id + ' name is not at the left');
        if (nameBox.top - blockBox.top > 4) found.push(id + ' name is not at the top');
        if (buttonBox.left - nameBox.right > 6) found.push(id + ' button is far from the name');
        if (Math.max(nameBox.bottom, buttonBox.bottom) > textBox.top + 0.5) found.push(id + ' name covers the text');
        return found;`;
}

function buildNameFaultsExpression() {
    return `[...document.querySelectorAll('${getShownBlocksSelector()}')].flatMap((block) => {${buildBlockLookupScript()}${buildFaultChecksScript()}
    })`;
}

function buildLongNameExpression() {
    return `(() => {
        const block = document.querySelector('#phoneDiagram [data-node-id="${getLongName()}"]');
        const id = block.querySelector('.phone-node-id');
        const button = block.querySelector('.phone-copy-name');
        return { isCut: id.scrollWidth > id.clientWidth, overflow: getComputedStyle(id).textOverflow, isInside: button.getBoundingClientRect().right <= block.getBoundingClientRect().right };
    })()`;
}

async function assertEachPhoneBlockShowsItsNodeNameAndACopyButtonAtTheTopLeftAboveTheText() {
    await openNodeNamesDiagram();
    await openSidePath();
    const faults = await executeExpression<string[]>(buildNameFaultsExpression());
    assert.deepEqual(faults, []);
    assert.equal(await executeExpression(`document.querySelectorAll('${getShownBlocksSelector()}').length`), 4);
    assert.equal(await executeExpression("document.querySelectorAll('#phoneDiagram .phone-choice .phone-copy-name').length"), 0);
}

async function assertABlockWithEnoughSpaceAboveItsTextKeepsItsHeight() {
    await openNodeNamesDiagram();
    const heights = await executeExpression<[string, number][]>(`[...document.querySelectorAll('${getShownBlocksSelector()}')].map((block) => [block.dataset.nodeId, block.getBoundingClientRect().height])`);
    assert.equal(heights.length, 3);
    for (const [id, height] of heights) {
        const isHeightUnchanged = Math.abs(height - getOldBlockHeights()[id]) <= 1;
        assert.ok(isHeightUnchanged, `${id} is ${height} high`);
    }
}

async function assertASidePathBlockGrowsBy4ToMakeRoomForTheName() {
    // A side path block was 40.59 high; its 10 px top padding was too small.
    await openNodeNamesDiagram();
    await openSidePath();
    const height = await executeExpression<number>(`document.querySelector('#phoneDiagram [data-node-id="B_SIDE"]').getBoundingClientRect().height`);
    assert.ok(Math.abs(height - 44.59) <= 1, `B_SIDE is ${height} high`);
}

async function assertALongNodeNameStaysInsideItsBlockAndEndsWithAnEllipsis() {
    await openNodeNamesDiagram();
    const name = await executeExpression<{ isCut: boolean; overflow: string; isInside: boolean }>(buildLongNameExpression());
    assert.deepEqual(name, { isCut: true, overflow: "ellipsis", isInside: true });
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_each_phone_block_shows_its_node_name_and_a_copy_button_at_the_top_left_above_the_text", assertEachPhoneBlockShowsItsNodeNameAndACopyButtonAtTheTopLeftAboveTheText);
    test("test_a_block_with_enough_space_above_its_text_keeps_its_height", assertABlockWithEnoughSpaceAboveItsTextKeepsItsHeight);
    test("test_a_side_path_block_grows_by_4_to_make_room_for_the_name", assertASidePathBlockGrowsBy4ToMakeRoomForTheName);
    test("test_a_long_node_name_stays_inside_its_block_and_ends_with_an_ellipsis", assertALongNodeNameStaysInsideItsBlockAndEndsWithAnEllipsis);
}

if (import.meta.main) {
    main();
}
