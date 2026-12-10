import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editorHelpers.ts";
import { getActionMenuPictures } from "../../../source/views/main-diagram/actionMenuPictures.ts";
import { getMenuActionKeys } from "./actionMenuPicturesHelpers.ts";

interface Marks {
    pinkBlocks: number;
    crosses: number;
    dashedArrows: number;
    diamonds: number;
}

// What each picture must show, read from the user's mockup.
function getMarksOfFirstPictures(): Record<string, Marks> {
    return {
        "insert-decision-before-two-choices": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 1 },
        "insert-decision-before": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 1 },
        "insert-decision-after": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 1 },
        "insert-static-before": { pinkBlocks: 1, crosses: 0, dashedArrows: 0, diamonds: 0 },
        "insert-static-after": { pinkBlocks: 1, crosses: 0, dashedArrows: 0, diamonds: 0 },
        "add-choice": { pinkBlocks: 1, crosses: 0, dashedArrows: 1, diamonds: 2 },
        "remove-choice": { pinkBlocks: 0, crosses: 1, dashedArrows: 0, diamonds: 2 },
        "remove-choices": { pinkBlocks: 0, crosses: 2, dashedArrows: 2, diamonds: 2 },
        "remove-disconnect-child": { pinkBlocks: 0, crosses: 1, dashedArrows: 0, diamonds: 0 },
    };
}

function getMarksOfLastPictures(): Record<string, Marks> {
    return {
        "remove": { pinkBlocks: 0, crosses: 1, dashedArrows: 1, diamonds: 0 },
        "swap-nodes": { pinkBlocks: 2, crosses: 0, dashedArrows: 0, diamonds: 0 },
        // "detach-node": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 0 },
        "merge-node": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 0 },
        "link-nodes": { pinkBlocks: 0, crosses: 0, dashedArrows: 1, diamonds: 0 },
        "add-static-after": { pinkBlocks: 1, crosses: 0, dashedArrows: 1, diamonds: 0 },
        "add-standalone-decision": { pinkBlocks: 2, crosses: 0, dashedArrows: 2, diamonds: 1 },
        "add-standalone-static": { pinkBlocks: 1, crosses: 0, dashedArrows: 0, diamonds: 0 },
        "add-leading-static": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 0 },
        "convert-to-leading-static": { pinkBlocks: 0, crosses: 0, dashedArrows: 0, diamonds: 0 },
    };
}

function getMarksOfEachPicture(): Record<string, Marks> {
    return { ...getMarksOfFirstPictures(), ...getMarksOfLastPictures() };
}

function buildPictureCountsExpression(pictureKey: string, selectorByName: Record<string, string>): string {
    return `(() => {
        const host = document.createElement('div');
        document.body.append(host);
        host.innerHTML = ${JSON.stringify(getActionMenuPictures()[pictureKey] ?? "")};
        const counts = {};
        for (const [name, selector] of Object.entries(${JSON.stringify(selectorByName)})) counts[name] = host.querySelectorAll(selector).length;
        host.remove();
        return counts;
    })()`;
}

function buildMarksOfEachPictureExpression(): string {
    return `(() => {
        const host = document.createElement('div');
        document.body.append(host);
        const selectorByName = { pinkBlocks: '.pic-block.pic-pink', crosses: '.pic-cross', dashedArrows: '.pic-arrow.pic-dashed', diamonds: '.pic-diamond' };
        const marks = {};
        for (const key of ${JSON.stringify(getMenuActionKeys())}) {
            host.innerHTML = ${JSON.stringify(getActionMenuPictures())}[key] ?? '';
            marks[key] = {};
            for (const [name, selector] of Object.entries(selectorByName)) marks[key][name] = host.querySelectorAll(selector).length;
        }
        host.remove();
        return JSON.stringify(marks);
    })()`;
}

function buildPinkFillsExpression(): string {
    return `(() => {
        const host = document.createElement('div');
        document.body.append(host);
        host.innerHTML = ${JSON.stringify(getActionMenuPictures()["swap-nodes"])};
        const pinkBlock = host.querySelector('.pic-block.pic-pink');
        const before = getComputedStyle(pinkBlock).fill;
        host.style.setProperty('--pic-pink', 'rgb(1, 2, 3)');
        const after = getComputedStyle(pinkBlock).fill;
        host.remove();
        return [before, after];
    })()`;
}

async function assertAddLeadingStaticPictureEndsWithANewBlueBlockWhoseArrowJoinsTheOldBlock() {
    await resetEditorFixture();
    const selectorByName = { blueBlocks: ".pic-block.pic-blue", greenBlocks: ".pic-block.pic-green", arrows: ".pic-arrow" };
    const counts = await executeExpression<Record<string, number>>(buildPictureCountsExpression("add-leading-static", selectorByName));
    assert.deepEqual(counts, { blueBlocks: 2, greenBlocks: 3, arrows: 3 });
}

async function assertEachPictureShowsTheMarksOfItsAction() {
    await resetEditorFixture();
    const json = await executeExpression<string>(buildMarksOfEachPictureExpression());
    assert.deepEqual(JSON.parse(json), getMarksOfEachPicture());
}

async function assertAddStaticAfterPictureEndsWithTheGreenBlockThatHasNoArrow() {
    await resetEditorFixture();
    const selectorByName = {
        blueBlocks: ".pic-block.pic-blue",
        greenBlocks: ".pic-block.pic-green",
        pinkBlocks: ".pic-block.pic-pink",
        arrows: ".pic-arrow",
        dashedArrows: ".pic-arrow.pic-dashed",
    };
    const counts = await executeExpression<Record<string, number>>(buildPictureCountsExpression("add-static-after", selectorByName));
    assert.deepEqual(counts, { blueBlocks: 2, greenBlocks: 2, pinkBlocks: 1, arrows: 2, dashedArrows: 1 });
}

async function assertAddStandaloneDecisionPictureShowsAPinkDecisionWithTwoPinkChoicesJoinedToNothing() {
    await resetEditorFixture();
    const selectorByName = {
        pinkDiamonds: ".pic-diamond.pic-pink",
        pinkBlocks: ".pic-block.pic-pink",
        greenBlocks: ".pic-block.pic-green",
        arrows: ".pic-arrow",
        dashedArrows: ".pic-arrow.pic-dashed",
    };
    const counts = await executeExpression<Record<string, number>>(buildPictureCountsExpression("add-standalone-decision", selectorByName));
    assert.deepEqual(counts, { pinkDiamonds: 1, pinkBlocks: 2, greenBlocks: 2, arrows: 2, dashedArrows: 2 });
}

async function assertThePageCanChangeTheColorOfAPictureWithACssVariable() {
    await resetEditorFixture();
    const fills = await executeExpression<string[]>(buildPinkFillsExpression());
    assert.notEqual(fills[0], "rgb(1, 2, 3)");
    assert.equal(fills[1], "rgb(1, 2, 3)");
}

function registerActionMenuPicturesMarksTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_add_leading_static_picture_ends_with_a_new_blue_block_whose_arrow_joins_the_old_block", assertAddLeadingStaticPictureEndsWithANewBlueBlockWhoseArrowJoinsTheOldBlock);
    test("test_each_picture_shows_the_marks_of_its_action", assertEachPictureShowsTheMarksOfItsAction);
    test("test_add_static_after_picture_ends_with_the_green_block_that_has_no_arrow", assertAddStaticAfterPictureEndsWithTheGreenBlockThatHasNoArrow);
    test("test_add_standalone_decision_picture_shows_a_pink_decision_with_two_pink_choices_joined_to_nothing", assertAddStandaloneDecisionPictureShowsAPinkDecisionWithTwoPinkChoicesJoinedToNothing);
    test("test_the_page_can_change_the_color_of_a_picture_with_a_css_variable", assertThePageCanChangeTheColorOfAPictureWithACssVariable);
}

describe("action menu pictures marks", registerActionMenuPicturesMarksTests);
