import { test } from "node:test";
import assert from "node:assert/strict";
import { getActionIcons } from "./actionIcons.ts";

function listExpectedIconNames(): string[] {
    return [
        "remove", "remove-disconnect-child", "swap-nodes", "link-nodes", "link-nodes-replace", "detach-node", "merge-node",
        "walk-back", "add-choice", "remove-choices", "remove-choice", "add-static-after", "insert-static-after",
        "insert-static-before", "add-decision-after", "insert-decision-after", "insert-decision-before",
    ];
}

function assertActionIconsHoldEveryExpectedIconName() {
    // Scenario: the icon table has exactly the names the inspector buttons ask for.
    // Step: list the keys of the icon table.
    const iconNames = Object.keys(getActionIcons()).sort();
    // Step: the keys equal the expected names.
    assert.deepEqual(iconNames, listExpectedIconNames().sort());
}

function assertActionIconsHoldOnlyFinishedSvgMarkup() {
    // Scenario: no icon still holds a template placeholder or a function name that was never called.
    for (const [iconName, markup] of Object.entries(getActionIcons())) {
        // Step: the icon starts with an svg tag.
        assert.match(markup, /^</, iconName);
        // Step: the icon has no unreplaced placeholder.
        assert.doesNotMatch(markup, /\$\{|undefined|function/, iconName);
    }
}

function assertWalkBackIconDrawsTwoFootprints() {
    // Scenario: the walk-back icon draws the left footprint twice, once mirrored.
    // Step: count the toe circles in the walk-back icon.
    // Each footprint has three toes.
    const toeCircleCount = getActionIcons()["walk-back"].match(/<circle/g)!.length;
    assert.equal(toeCircleCount, 6);
    // Step: one footprint is mirrored.
    assert.match(getActionIcons()["walk-back"], /scale\(-1 1\)/);
}

function assertInsertDecisionAfterIconEndsWithTheOldDestinationPath() {
    // Scenario: the insert-decision-after icon ends with the joined return path from the new choice.
    const oldDestinationPath = '<path class="joined new" d="M25.5 33V34.5H18.5M20.5 32.5l-2 2 2 2"/>';
    assert.ok(getActionIcons()["insert-decision-after"].endsWith(oldDestinationPath));
}

test("test_action_icons_hold_every_expected_icon_name", assertActionIconsHoldEveryExpectedIconName);
test("test_action_icons_hold_only_finished_svg_markup", assertActionIconsHoldOnlyFinishedSvgMarkup);
test("test_walk_back_icon_draws_two_footprints", assertWalkBackIconDrawsTwoFootprints);
test("test_insert_decision_after_icon_ends_with_the_old_destination_path", assertInsertDecisionAfterIconEndsWithTheOldDestinationPath);
