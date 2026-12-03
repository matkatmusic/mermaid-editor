import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForScrollEnd, executeExpression, send, waitForExpression, waitForRender } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const LONG_NAME = "B_WRITE_STORED_STATE_TO_DOCKER_FOR_PRUNE_AND_THEN_FOR_EVERY_OTHER_VOLUME_OF_THE_HOST";
// B_SIDE is a second parent of the long block, so the phone shows a "(1)" badge button for it.
const DIAGRAM_FOR_NODE_NAMES = [
    "flowchart TD",
    "  classDef white fill:#ffffff,stroke:#000000",
    "  classDef magenta fill:#e632f8,stroke:#000000",
    "  classDef yellow fill:#ffffb2,stroke:#888888",
    '  B_A["A"]',
    `  ${LONG_NAME}["B"]`,
    '  Q_ASK{"Ask?"}',
    '  Q_CHOICE_ASK_YES["Yes"]',
    '  Q_CHOICE_ASK_NO["No"]',
    '  B_END["End"]',
    '  B_SIDE["Side"]',
    "  class B_A white",
    `  class ${LONG_NAME} magenta`,
    "  class Q_ASK yellow",
    `  B_A --> ${LONG_NAME} --> Q_ASK`,
    `  B_SIDE --> ${LONG_NAME}`,
    "  Q_ASK --> Q_CHOICE_ASK_YES --> B_END",
    "  Q_ASK --> Q_CHOICE_ASK_NO --> B_END",
    "",
].join("\n");

async function openNodeNamesDiagram() {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`showOpenedFile('/tmp/phone-node-name.mmd', ${JSON.stringify(DIAGRAM_FOR_NODE_NAMES)})`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]')?.dataset.nodeId === 'B_A'");
}

// The lowest contrast that is easy to read, for normal text.
const READABLE_CONTRAST = 4.5;
const SHOWN_BLOCKS = "#phoneDiagram .phone-block, #phoneDiagram .phone-question";
// The heights measured in the test page before the node name was added.
const OLD_BLOCK_HEIGHTS: Record<string, number> = { B_A: 55.59, [LONG_NAME]: 55.59, Q_ASK: 64 };

async function openSidePath() {
    await executeExpression("document.querySelector('#phoneDiagram [data-open-toggle]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-side-path') !== null");
}

async function answerYes() {
    await executeExpression(`document.querySelector('#phoneDiagram [data-choose="Q_CHOICE_ASK_YES"]').click()`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id=\"B_END\"]') !== null");
}

async function clickWithMouse(selector: string) {
    const center = await executeExpression<{ x: number; y: number }>(`(() => {
        const element = document.querySelector(${JSON.stringify(selector)});
        element.scrollIntoView({ block: 'nearest' });
        const box = element.getBoundingClientRect();
        return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    })()`);
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: center.x, y: center.y, button: "left", clickCount: 1 });
    await waitForRender();
}

test("test_each_phone_block_shows_its_node_name_and_a_copy_button_at_the_top_left_above_the_text", async () => {
    await openNodeNamesDiagram();
    await openSidePath();
    const faults = await executeExpression<string[]>(`[...document.querySelectorAll('${SHOWN_BLOCKS}')].flatMap((block) => {
        const id = block.dataset.nodeId;
        const name = block.querySelector('.phone-node-id');
        const button = block.querySelector('.phone-node-id + button.phone-copy-name');
        if (!name || !button)
            return [id + ' has no name with a button directly after it'];
        const blockBox = block.getBoundingClientRect();
        const nameBox = name.getBoundingClientRect();
        const buttonBox = button.getBoundingClientRect();
        const textBox = block.querySelector('span').getBoundingClientRect();
        const found = [];
        if (name.textContent !== id) found.push(id + ' shows the name ' + name.textContent);
        if (button.textContent !== '📋') found.push(id + ' has the button text ' + button.textContent);
        if (nameBox.left - blockBox.left > 8) found.push(id + ' name is not at the left');
        if (nameBox.top - blockBox.top > 4) found.push(id + ' name is not at the top');
        if (buttonBox.left - nameBox.right > 6) found.push(id + ' button is far from the name');
        if (Math.max(nameBox.bottom, buttonBox.bottom) > textBox.top + 0.5) found.push(id + ' name covers the text');
        return found;
    })`);
    assert.deepEqual(faults, []);
    assert.equal(await executeExpression(`document.querySelectorAll('${SHOWN_BLOCKS}').length`), 4);
    assert.equal(await executeExpression("document.querySelectorAll('#phoneDiagram .phone-choice .phone-copy-name').length"), 0);
});

test("test_a_real_click_on_the_copy_button_copies_the_full_node_name_and_changes_nothing_else", async () => {
    await openNodeNamesDiagram();
    // An answer scrolls the main view smoothly; that scroll must end before the view is read.
    await executeAndWaitForScrollEnd("#output", answerYes);
    // The test reads what the page writes to the clipboard.
    await executeExpression("window.copied = []; navigator.clipboard.writeText = async (text) => { window.copied.push(text); };");
    const readView = "JSON.stringify([selectedEditorNodeId, phonePath, codeBox.value, document.getElementById('phoneHistory').scrollTop, document.getElementById('phoneFooter').scrollTop, document.getElementById('output').scrollTop, document.querySelector('#phoneDiagram').innerHTML])";
    await executeExpression("document.getElementById('phoneHistory').scrollTop = 0");
    const viewBefore = await executeExpression(readView);
    await clickWithMouse(`#phoneDiagram [data-copy-name="${LONG_NAME}"]`);
    assert.deepEqual(await executeExpression("window.copied"), [LONG_NAME]);
    assert.equal(await executeExpression(readView), viewBefore);
});

test("test_a_block_with_enough_space_above_its_text_keeps_its_height", async () => {
    await openNodeNamesDiagram();
    const heights = await executeExpression<[string, number][]>(`[...document.querySelectorAll('${SHOWN_BLOCKS}')].map((block) => [block.dataset.nodeId, block.getBoundingClientRect().height])`);
    assert.equal(heights.length, 3);
    for (const [id, height] of heights)
        assert.ok(Math.abs(height - OLD_BLOCK_HEIGHTS[id]) <= 1, `${id} is ${height} high`);
});

test("test_a_side_path_block_grows_by_4_to_make_room_for_the_name", async () => {
    // A side path block was 40.59 high; its 10 px top padding was too small for the 14 px name row.
    await openNodeNamesDiagram();
    await openSidePath();
    const height = await executeExpression<number>(`document.querySelector('#phoneDiagram [data-node-id="B_SIDE"]').getBoundingClientRect().height`);
    assert.ok(Math.abs(height - 44.59) <= 1, `B_SIDE is ${height} high`);
});

test("test_a_long_node_name_stays_inside_its_block_and_ends_with_an_ellipsis", async () => {
    await openNodeNamesDiagram();
    const name = await executeExpression<{ isCut: boolean; overflow: string; isInside: boolean }>(`(() => {
        const block = document.querySelector('#phoneDiagram [data-node-id="${LONG_NAME}"]');
        const id = block.querySelector('.phone-node-id');
        const button = block.querySelector('.phone-copy-name');
        return { isCut: id.scrollWidth > id.clientWidth, overflow: getComputedStyle(id).textOverflow, isInside: button.getBoundingClientRect().right <= block.getBoundingClientRect().right };
    })()`);
    assert.deepEqual(name, { isCut: true, overflow: "ellipsis", isInside: true });
});

for (const [settingName, isDark, isAnswered] of [["dark", true, false], ["dark_after_an_answer", true, true], ["light", false, false], ["light_after_an_answer", false, true]] as const) {
    test(`test_each_node_name_is_easy_to_read_on_its_block_in_the_${settingName}_setting`, async () => {
        await openNodeNamesDiagram();
        if (isAnswered)
            await answerYes();
        // The grey mask of a passed block lies under the name row, so it changes the fill but not the name.
        const contrasts = await executeExpression<[string, number, string][]>(`(() => {
            const wasDark = document.body.classList.contains('dark');
            document.body.classList.toggle('dark', ${isDark});
            const readColor = (text) => text.match(/rgba?\\([^)]*\\)/g).map((color) => color.match(/[\\d.]+/g).map(Number));
            const luminance = (color) => {
                const [red, green, blue] = color.slice(0, 3).map((part) => part / 255)
                    .map((part) => part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
                return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
            };
            const contrasts = [...document.querySelectorAll('${SHOWN_BLOCKS}')].flatMap((block) => {
                const style = getComputedStyle(block);
                const fills = readColor(style.backgroundImage === 'none' ? style.backgroundColor : style.backgroundImage);
                const masked = block.closest('.phone-block-past, .phone-decision-past');
                const mask = masked ? readColor(getComputedStyle(masked, '::after').backgroundColor)[0] : [0, 0, 0, 0];
                const row = block.querySelector('.phone-node-name');
                const nameColor = readColor(getComputedStyle(block.querySelector('.phone-node-id')).color)[0];
                return fills.map((fill) => {
                    const shownFill = fill.slice(0, 3).map((part, index) => part * (1 - mask[3]) + mask[index] * mask[3]);
                    const levels = [luminance(nameColor), luminance(shownFill)].sort((a, b) => b - a);
                    return [block.dataset.nodeId + (masked ? ' passed' : ''), (levels[0] + 0.05) / (levels[1] + 0.05), getComputedStyle(row).zIndex];
                });
            });
            document.body.classList.toggle('dark', wasDark);
            return contrasts;
        })()`);
        assert.equal(contrasts.some(([name]) => name.endsWith(" passed")), isAnswered);
        for (const [name, contrast, zIndex] of contrasts) {
            assert.ok(contrast >= READABLE_CONTRAST, `${name}: contrast ${contrast}`);
            assert.equal(zIndex, "1", name);
        }
    });
}
