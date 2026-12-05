import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openLevels, readBadgePlace, readLook } from "./level-marks-helpers.ts";

async function assertLevelBadgeShowsAnArrowAndTheLevelNumber() {
    await openLevels();
    assert.equal((await readLook('B_L5')).badgeText, '⇧5');
}

async function assertLevelBadgeIsAtTheTopCenterInsideTheBlock() {
    await openLevels();
    for (const id of ['B_L1', 'B_L5', 'Q_DIAMOND']) {
        const place = await readBadgePlace(id);
        assert.ok(Math.abs(place.centerOffset) <= 1.5, `${id} ${JSON.stringify(place)}`);
        assert.ok(place.badgeTop >= place.blockTop, `${id} ${JSON.stringify(place)}`);
        assert.ok(place.badgeBottom < (place.blockTop + place.blockBottom) / 2 + 2, `${id} ${JSON.stringify(place)}`);
    }
}

async function assertLevelBadgeDoesNotOverlapTheArrowIntoTheBlock() {
    await openLevels();
    for (const id of ['B_L1', 'B_L5', 'Q_DIAMOND']) {
        const place = await readBadgePlace(id);
        // A badge below the arrow end is clear of the arrow coming from above.
        assert.ok(place.badgeTop >= place.arrowEndY, `${id} ${JSON.stringify(place)}`);
    }
}

function registerLevelMarksBadgeTests() {
    registerBrowserHooks(import.meta.url);
    test('test_level_badge_shows_an_arrow_and_the_level_number', assertLevelBadgeShowsAnArrowAndTheLevelNumber);
    test('test_level_badge_is_at_the_top_center_inside_the_block', assertLevelBadgeIsAtTheTopCenterInsideTheBlock);
    test('test_level_badge_does_not_overlap_the_arrow_into_the_block', assertLevelBadgeDoesNotOverlapTheArrowIntoTheBlock);
}

describe("level marks badge", registerLevelMarksBadgeTests);
