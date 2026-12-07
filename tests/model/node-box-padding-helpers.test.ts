import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSource, getHundredCharacters, getSixtyCharacters } from "./nodeBoxPaddingHelpers.ts";

function assertSixtyCharacterLabelHasSixtyCharacters() {
    // Scenario: the label is 60 characters long and does not end in a space.
    const label = getSixtyCharacters();
    assert.equal(label.length, 60);
    assert.equal(label, label.trim());
}

function assertHundredCharacterLabelHasHundredCharacters() {
    // Scenario: the label is 100 characters long and does not end in a space.
    const label = getHundredCharacters();
    assert.equal(label.length, 100);
    assert.equal(label, label.trim());
}

function assertSourceHoldsLabelAndExtraLines() {
    // Scenario: the label goes into B_ONE and each extra line goes to the end.
    const source = buildSource("One", ["%% extra"]);
    const expected = ["flowchart TD", '  B_ONE["One"]', '  B_TWO["Two"]', "  B_ONE --> B_TWO", "%% extra"].join("\n");
    assert.equal(source, expected);
}

test("test_sixty_character_label_has_60_characters", assertSixtyCharacterLabelHasSixtyCharacters);
test("test_hundred_character_label_has_100_characters", assertHundredCharacterLabelHasHundredCharacters);
test("test_node_box_source_holds_the_label_and_the_extra_lines", assertSourceHoldsLabelAndExtraLines);
