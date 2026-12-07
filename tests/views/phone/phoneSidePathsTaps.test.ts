import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editorHelpers.ts";
import { getLongWalk, getLoopingSidePath, getOneSidePath, getReadableContrast, listPhoneItems, openWalk, dispatchClickOnSideButtonAndWaitForRemoval } from "./phoneSidePathsHelpers.ts";

async function test_assertTapOnSideNodeSelectsItAndStartsPhoneWalkThere(): Promise<void> {
    await openWalk(getOneSidePath());
    await dispatchClickOnSideButtonAndWaitForRemoval("(2)");
    const undoStepsBefore = await executeExpression("editorHistory.length");
    await executeExpression("document.querySelector('#phoneDiagram [data-node-id=B_SIDE1]').click()");
    await waitForExpression("document.querySelector('#phoneDiagram [data-node-id]').dataset.nodeId === 'B_SIDE1'");
    assert.equal(await executeExpression("selectedEditorNodeId"), "B_SIDE1");
    assert.equal(await executeExpression("editorHistory.length"), undoStepsBefore);
}

async function test_assertLoopInSidePathShowsEachNodeOneTime(): Promise<void> {
    await openWalk(getLoopingSidePath());
    await dispatchClickOnSideButtonAndWaitForRemoval("(4)");
    assert.deepEqual(await listPhoneItems(), ["B_A", "Q_CHOICE_LOOP_AGAIN", "B_LOOP", "Q_LOOP", "Q_CHOICE_LOOP_DONE", "hide", "B_B"]);
}

async function test_assertBadgeTapKeepsPhoneScrollPlace(): Promise<void> {
    await openWalk(getLongWalk());
    assert.ok(await executeExpression("document.getElementById('phoneHistory').scrollHeight > document.getElementById('phoneHistory').clientHeight"));
    await executeExpression("document.getElementById('phoneHistory').scrollTop = 0");
    await dispatchClickOnSideButtonAndWaitForRemoval("(1)");
    assert.equal(await executeExpression("document.getElementById('phoneHistory').scrollTop"), 0);
}

async function test_assertSidePathBadgeIsEasyToReadInSetting(isDark: boolean): Promise<void> {
    await openWalk(getOneSidePath());
    const contrast = await executeExpression<number>(`(() => {
        document.body.classList.toggle('dark', ${isDark});
        const style = getComputedStyle(document.querySelector('#phoneDiagram [data-open-toggle]'));
        const luminance = (color) => {
            const [red, green, blue] = color.match(/[\\d.]+/g).slice(0, 3).map(Number).map((part) => part / 255)
                .map((part) => part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4);
            return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        };
        const levels = [luminance(style.color), luminance(style.backgroundColor)].sort((a, b) => b - a);
        return (levels[0] + 0.05) / (levels[1] + 0.05);
    })()`);
    assert.ok(contrast >= getReadableContrast(), `contrast ${contrast}`);
}

async function test_assertSidePathBadgeIsEasyToReadInDarkSetting(): Promise<void> {
    await test_assertSidePathBadgeIsEasyToReadInSetting(true);
}

async function test_assertSidePathBadgeIsEasyToReadInLightSetting(): Promise<void> {
    await test_assertSidePathBadgeIsEasyToReadInSetting(false);
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_a_tap_on_a_side_node_selects_it_and_starts_the_phone_walk_there", test_assertTapOnSideNodeSelectsItAndStartsPhoneWalkThere);
    test("test_a_loop_in_a_side_path_shows_each_node_one_time", test_assertLoopInSidePathShowsEachNodeOneTime);
    test("test_a_badge_tap_keeps_the_phone_scroll_place", test_assertBadgeTapKeepsPhoneScrollPlace);
    test("test_the_side_path_badge_is_easy_to_read_in_the_dark_setting", test_assertSidePathBadgeIsEasyToReadInDarkSetting);
    test("test_the_side_path_badge_is_easy_to_read_in_the_light_setting", test_assertSidePathBadgeIsEasyToReadInLightSetting);
}

if (import.meta.main) {
    main();
}
