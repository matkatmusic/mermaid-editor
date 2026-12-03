import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { ACTION_MENU_PICTURES } from "../../../source/views/main-diagram/action-menu-pictures.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const MENU_ACTION_KEYS = [
    "insert-decision-before-two-choices", "insert-decision-before", "insert-decision-after", "insert-static-before", "insert-static-after",
    "add-choice", "remove-choice", "remove-choices", "remove-disconnect-child", "remove", "swap-nodes", "detach-node", "merge-node",
    "link-nodes", "add-static-after", "add-standalone-decision", "add-standalone-static", "add-leading-static",
];

interface ShownPicture {
    key: string;
    viewBox: string | null;
    shapeCount: number;
    left: number;
    top: number;
    right: number;
    bottom: number;
}

// Puts each picture in the page like the menu does, and reads what the browser made of its text.
async function readShownPictures(): Promise<ShownPicture[]> {
    await resetEditorFixture();
    const json = await executeExpression<string>(`(() => {
        const host = document.createElement('div');
        host.style.cssText = 'position: fixed; left: 0; top: 0; width: 400px; height: 220px';
        document.body.append(host);
        const shown = ${JSON.stringify(MENU_ACTION_KEYS)}.map((key) => {
            host.innerHTML = ${JSON.stringify(ACTION_MENU_PICTURES)}[key] ?? '';
            const svg = host.querySelector('svg');
            if (!svg)
                return { key, viewBox: null, shapeCount: 0, left: 0, top: 0, right: 0, bottom: 0 };
            const box = svg.getBBox();
            return { key, viewBox: svg.getAttribute('viewBox'), shapeCount: svg.querySelectorAll('rect, path, polygon').length, left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height };
        });
        host.remove();
        return JSON.stringify(shown);
    })()`);
    return JSON.parse(json) as ShownPicture[];
}

// test("test_each_of_the_17_menu_actions_has_a_picture_that_the_browser_draws_with_shapes", async () => {
test("test_each_of_the_18_menu_actions_has_a_picture_that_the_browser_draws_with_shapes", async () => {
    const shownPictures = await readShownPictures();
    for (const picture of shownPictures)
        assert.ok(picture.shapeCount >= 4, `${picture.key} has ${picture.shapeCount} shapes`);
});

test("test_all_pictures_have_one_common_view_box", async () => {
    const shownPictures = await readShownPictures();
    assert.deepEqual([...new Set(shownPictures.map((picture) => picture.viewBox))], ["0 0 400 220"]);
});

test("test_no_shape_of_a_picture_lies_outside_the_view_box", async () => {
    const shownPictures = await readShownPictures();
    for (const picture of shownPictures) {
        assert.ok(picture.left >= 4 && picture.top >= 4, `${picture.key} starts at ${picture.left}, ${picture.top}`);
        assert.ok(picture.right <= 396 && picture.bottom <= 216, `${picture.key} ends at ${picture.right}, ${picture.bottom}`);
    }
});

test("test_a_picture_fills_a_good_part_of_the_view_box", async () => {
    const shownPictures = await readShownPictures();
    for (const picture of shownPictures) {
        assert.ok(picture.right - picture.left >= 150, `${picture.key} is ${picture.right - picture.left} wide`);
        assert.ok(picture.bottom - picture.top >= 60, `${picture.key} is ${picture.bottom - picture.top} high`);
    }
});

test("test_the_drawing_of_each_picture_is_in_the_center_of_its_view_box", async () => {
    const shownPictures = await readShownPictures();
    const offCenterPictures: string[] = [];
    for (const picture of shownPictures) {
        const centerX = (picture.left + picture.right) / 2;
        const centerY = (picture.top + picture.bottom) / 2;
        if (Math.abs(centerX - 200) > 3)
            offCenterPictures.push(`${picture.key} has its center at x ${centerX}`);
        if (Math.abs(centerY - 110) > 3)
            offCenterPictures.push(`${picture.key} has its center at y ${centerY}`);
    }
    assert.deepEqual(offCenterPictures, []);
});

interface Marks {
    pinkBlocks: number;
    crosses: number;
    dashedArrows: number;
    diamonds: number;
}

// What each picture must show, read from the user's mockup.
const MARKS_OF_EACH_PICTURE: Record<string, Marks> = {
    "insert-decision-before-two-choices": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 1 },
    "insert-decision-before": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 1 },
    "insert-decision-after": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 1 },
    "insert-static-before": { pinkBlocks: 1, crosses: 0, dashedArrows: 0, diamonds: 0 },
    "insert-static-after": { pinkBlocks: 1, crosses: 0, dashedArrows: 0, diamonds: 0 },
    "add-choice": { pinkBlocks: 1, crosses: 0, dashedArrows: 1, diamonds: 2 },
    "remove-choice": { pinkBlocks: 0, crosses: 1, dashedArrows: 0, diamonds: 2 },
    "remove-choices": { pinkBlocks: 0, crosses: 2, dashedArrows: 2, diamonds: 2 },
    "remove-disconnect-child": { pinkBlocks: 0, crosses: 1, dashedArrows: 0, diamonds: 0 },
    "remove": { pinkBlocks: 0, crosses: 1, dashedArrows: 1, diamonds: 0 },
    "swap-nodes": { pinkBlocks: 2, crosses: 0, dashedArrows: 0, diamonds: 0 },
    "detach-node": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 0 },
    "merge-node": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 0 },
    "link-nodes": { pinkBlocks: 0, crosses: 0, dashedArrows: 1, diamonds: 0 },
    "add-static-after": { pinkBlocks: 1, crosses: 0, dashedArrows: 1, diamonds: 0 },
    "add-standalone-decision": { pinkBlocks: 2, crosses: 0, dashedArrows: 2, diamonds: 1 },
    "add-standalone-static": { pinkBlocks: 1, crosses: 0, dashedArrows: 0, diamonds: 0 },
    "add-leading-static": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 0 },
};

test("test_add_leading_static_picture_ends_with_a_new_blue_block_whose_arrow_joins_the_old_block", async () => {
    await resetEditorFixture();
    const counts = await executeExpression<Record<string, number>>(`(() => {
        const host = document.createElement('div');
        document.body.append(host);
        host.innerHTML = ${JSON.stringify(ACTION_MENU_PICTURES["add-leading-static"] ?? "")};
        const counts = {
            blueBlocks: host.querySelectorAll('.pic-block.pic-blue').length,
            greenBlocks: host.querySelectorAll('.pic-block.pic-green').length,
            arrows: host.querySelectorAll('.pic-arrow').length,
        };
        host.remove();
        return counts;
    })()`);
    assert.deepEqual(counts, { blueBlocks: 2, greenBlocks: 3, arrows: 3 });
});

test("test_each_picture_shows_the_marks_of_its_action", async () => {
    await resetEditorFixture();
    const json = await executeExpression<string>(`(() => {
        const host = document.createElement('div');
        document.body.append(host);
        const marks = Object.fromEntries(${JSON.stringify(MENU_ACTION_KEYS)}.map((key) => {
            host.innerHTML = ${JSON.stringify(ACTION_MENU_PICTURES)}[key] ?? '';
            return [key, {
                pinkBlocks: host.querySelectorAll('.pic-block.pic-pink').length,
                crosses: host.querySelectorAll('.pic-cross').length,
                dashedArrows: host.querySelectorAll('.pic-arrow.pic-dashed').length,
                diamonds: host.querySelectorAll('.pic-diamond').length,
            }];
        }));
        host.remove();
        return JSON.stringify(marks);
    })()`);
    assert.deepEqual(JSON.parse(json), MARKS_OF_EACH_PICTURE);
});

test("test_add_static_after_picture_ends_with_the_green_block_that_has_no_arrow", async () => {
    await resetEditorFixture();
    const counts = await executeExpression<Record<string, number>>(`(() => {
        const host = document.createElement('div');
        document.body.append(host);
        host.innerHTML = ${JSON.stringify(ACTION_MENU_PICTURES["add-static-after"])};
        const counts = {
            blueBlocks: host.querySelectorAll('.pic-block.pic-blue').length,
            greenBlocks: host.querySelectorAll('.pic-block.pic-green').length,
            pinkBlocks: host.querySelectorAll('.pic-block.pic-pink').length,
            arrows: host.querySelectorAll('.pic-arrow').length,
            dashedArrows: host.querySelectorAll('.pic-arrow.pic-dashed').length,
        };
        host.remove();
        return counts;
    })()`);
    assert.deepEqual(counts, { blueBlocks: 2, greenBlocks: 2, pinkBlocks: 1, arrows: 2, dashedArrows: 1 });
});

test("test_add_standalone_decision_picture_shows_a_pink_decision_with_two_pink_choices_joined_to_nothing", async () => {
    await resetEditorFixture();
    const counts = await executeExpression<Record<string, number>>(`(() => {
        const host = document.createElement('div');
        document.body.append(host);
        host.innerHTML = ${JSON.stringify(ACTION_MENU_PICTURES["add-standalone-decision"])};
        const counts = {
            pinkDiamonds: host.querySelectorAll('.pic-diamond.pic-pink').length,
            pinkBlocks: host.querySelectorAll('.pic-block.pic-pink').length,
            greenBlocks: host.querySelectorAll('.pic-block.pic-green').length,
            arrows: host.querySelectorAll('.pic-arrow').length,
            dashedArrows: host.querySelectorAll('.pic-arrow.pic-dashed').length,
        };
        host.remove();
        return counts;
    })()`);
    assert.deepEqual(counts, { pinkDiamonds: 1, pinkBlocks: 2, greenBlocks: 2, arrows: 2, dashedArrows: 2 });
});

test("test_the_page_can_change_the_color_of_a_picture_with_a_css_variable", async () => {
    await resetEditorFixture();
    const fills = await executeExpression<string[]>(`(() => {
        const host = document.createElement('div');
        document.body.append(host);
        host.innerHTML = ${JSON.stringify(ACTION_MENU_PICTURES["swap-nodes"])};
        const pinkBlock = host.querySelector('.pic-block.pic-pink');
        const before = getComputedStyle(pinkBlock).fill;
        host.style.setProperty('--pic-pink', 'rgb(1, 2, 3)');
        const after = getComputedStyle(pinkBlock).fill;
        host.remove();
        return [before, after];
    })()`);
    assert.notEqual(fills[0], "rgb(1, 2, 3)");
    assert.equal(fills[1], "rgb(1, 2, 3)");
});
