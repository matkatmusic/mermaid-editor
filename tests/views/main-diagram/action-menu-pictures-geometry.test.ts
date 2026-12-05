import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";
import { getActionMenuPictures } from "../../../source/views/main-diagram/action-menu-pictures.ts";
import { MENU_ACTION_KEYS } from "./action-menu-pictures-helpers.ts";

interface ShownPicture {
    key: string;
    viewBox: string | null;
    shapeCount: number;
    left: number;
    top: number;
    right: number;
    bottom: number;
}

function buildReadOnePictureScript(): string {
    return `(host, key) => {
        host.innerHTML = ${JSON.stringify(getActionMenuPictures())}[key] ?? '';
        const svg = host.querySelector('svg');
        if (!svg)
            return { key, viewBox: null, shapeCount: 0, left: 0, top: 0, right: 0, bottom: 0 };
        const box = svg.getBBox();
        return { key, viewBox: svg.getAttribute('viewBox'), shapeCount: svg.querySelectorAll('rect, path, polygon').length, left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height };
    }`;
}

function buildPictureReadingScript(): string {
    const readOnePictureScript = buildReadOnePictureScript();
    return `(() => {
        const host = document.createElement('div');
        host.style.cssText = 'position: fixed; left: 0; top: 0; width: 400px; height: 220px';
        document.body.append(host);
        const readOnePicture = ${readOnePictureScript};
        const shown = ${JSON.stringify(MENU_ACTION_KEYS)}.map((key) => readOnePicture(host, key));
        host.remove();
        return JSON.stringify(shown);
    })()`;
}

// Puts each picture in the page like the menu does, and reads what the browser made of its text.
async function readShownPictures(): Promise<ShownPicture[]> {
    await resetEditorFixture();
    const pictureReadingScript = buildPictureReadingScript();
    const json = await executeExpression<string>(pictureReadingScript);
    return JSON.parse(json) as ShownPicture[];
}

async function assertEachMenuActionHasAPictureWithShapes() {
    const shownPictures = await readShownPictures();
    for (const picture of shownPictures)
        assert.ok(picture.shapeCount >= 4, `${picture.key} has ${picture.shapeCount} shapes`);
}

async function assertAllPicturesHaveOneCommonViewBox() {
    const shownPictures = await readShownPictures();
    const viewBoxes: (string | null)[] = [];
    for (const picture of shownPictures)
        viewBoxes.push(picture.viewBox);
    assert.deepEqual([...new Set(viewBoxes)], ["0 0 400 220"]);
}

async function assertNoShapeLiesOutsideTheViewBox() {
    const shownPictures = await readShownPictures();
    for (const picture of shownPictures) {
        const startsInside = picture.left >= 4 && picture.top >= 4;
        assert.ok(startsInside, `${picture.key} starts at ${picture.left}, ${picture.top}`);
        const endsInside = picture.right <= 396 && picture.bottom <= 216;
        assert.ok(endsInside, `${picture.key} ends at ${picture.right}, ${picture.bottom}`);
    }
}

async function assertPictureFillsAGoodPartOfTheViewBox() {
    const shownPictures = await readShownPictures();
    for (const picture of shownPictures) {
        assert.ok(picture.right - picture.left >= 150, `${picture.key} is ${picture.right - picture.left} wide`);
        assert.ok(picture.bottom - picture.top >= 60, `${picture.key} is ${picture.bottom - picture.top} high`);
    }
}

async function assertDrawingOfEachPictureIsInTheCenterOfItsViewBox() {
    const shownPictures = await readShownPictures();
    const offCenterPictures: string[] = [];
    for (const picture of shownPictures) {
        const centerX = (picture.left + picture.right) / 2;
        const centerY = (picture.top + picture.bottom) / 2;
        const isOffCenterInX = Math.abs(centerX - 200) > 3;
        if (isOffCenterInX)
            offCenterPictures.push(`${picture.key} has its center at x ${centerX}`);
        const isOffCenterInY = Math.abs(centerY - 110) > 3;
        if (isOffCenterInY)
            offCenterPictures.push(`${picture.key} has its center at y ${centerY}`);
    }
    assert.deepEqual(offCenterPictures, []);
}

function registerPictureGeometryTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    // test("test_each_of_the_17_menu_actions_has_a_picture_that_the_browser_draws_with_shapes", assertEachMenuActionHasAPictureWithShapes);
    test("test_each_of_the_18_menu_actions_has_a_picture_that_the_browser_draws_with_shapes", assertEachMenuActionHasAPictureWithShapes);
    test("test_all_pictures_have_one_common_view_box", assertAllPicturesHaveOneCommonViewBox);
    test("test_no_shape_of_a_picture_lies_outside_the_view_box", assertNoShapeLiesOutsideTheViewBox);
    test("test_a_picture_fills_a_good_part_of_the_view_box", assertPictureFillsAGoodPartOfTheViewBox);
    test("test_the_drawing_of_each_picture_is_in_the_center_of_its_view_box", assertDrawingOfEachPictureIsInTheCenterOfItsViewBox);
}

describe("action menu pictures geometry", registerPictureGeometryTests);
