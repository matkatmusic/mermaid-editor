import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression } from "../../cdp.ts";
import { FilteredRouteViewChoice, selectFilteredRouteView } from "../../filtered-route-view-helpers.ts";
import { openLevels, readLook } from "./level-marks-helpers.ts";

function triggerNextViewPathButtonClick() {
    return executeExpression("document.getElementById('nextViewPathBtn').click()");
}

async function assertFilteredRouteViewShowsTheLevelMarks() {
    await openLevels();
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    // The first path ends at the block with no level; the next path ends at the level 1 block.
    await executeAndWaitForRender(triggerNextViewPathButtonClick);
    assert.equal((await readLook('B_L1')).badgeText, '⇧1');
    assert.equal((await readLook('B_L1')).strokeWidth, 2);
    await selectFilteredRouteView(FilteredRouteViewChoice.All);
}

async function assertMinimapDrawsOneBoxForEachBlockWithALevel() {
    await openLevels();
    await executeExpression("document.getElementById('minimapBtn').click()");
    assert.equal(
        await executeExpression("document.querySelectorAll('#minimapShapes rect').length"),
        await executeExpression("document.querySelectorAll('#diagram g.node').length"),
    );
    await executeExpression("document.getElementById('minimapBtn').click()");
}

function registerLevelMarksViewsTests() {
    registerBrowserHooks(import.meta.url);
    test('test_a_filtered_route_view_shows_the_level_marks', assertFilteredRouteViewShowsTheLevelMarks);
    test('test_the_minimap_draws_one_box_for_each_block_with_a_level', assertMinimapDrawsOneBoxForEachBlockWithALevel);
}

describe("level marks views", registerLevelMarksViewsTests);
