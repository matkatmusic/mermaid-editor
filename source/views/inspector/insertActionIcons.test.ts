import { test } from "node:test";
import assert from "node:assert/strict";
import { getInsertActionIcons } from "./insertActionIcons.ts";

function assertInsertActionIconsHoldTheSixAddAndInsertNames() {
    // Scenario: the insert table has exactly the six add and insert names.
    const iconNames = Object.keys(getInsertActionIcons());
    assert.deepEqual(iconNames, ["add-static-after", "insert-static-after", "insert-static-before", "add-decision-after", "insert-decision-after", "insert-decision-before"]);
}

function assertInsertStaticAfterIconAddsAReturnPathToTheAddStaticAfterIcon() {
    // Scenario: "insert" draws the same picture as "add", then the path back to the old block.
    const icons = getInsertActionIcons();
    const returnPath = '<path class="new" d="M36.5 26.5V34.5H18.5M20.5 32.5l-2 2 2 2"/>';
    assert.equal(icons["insert-static-after"], icons["add-static-after"] + returnPath);
}

function main(): void {
    test("test_getInsertActionIcons_holds_the_six_add_and_insert_names", assertInsertActionIconsHoldTheSixAddAndInsertNames);
    test("test_insert_static_after_icon_adds_a_return_path_to_the_add_static_after_icon", assertInsertStaticAfterIconAddsAReturnPathToTheAddStaticAfterIcon);
}

if (import.meta.main) {
    main();
}
