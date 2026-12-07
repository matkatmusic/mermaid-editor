import { test } from "node:test";
import assert from "node:assert/strict";
import { addStripePattern } from "./stripe-pattern.ts";

function createSvgStandIn(existingPatternIds: string[]) {
    const insertedMarkup: string[] = [];
    const defs = {
        querySelector: (selector: string) => (existingPatternIds.includes(selector.slice(1)) ? {} : null),
        insertAdjacentHTML: (_position: string, markup: string) => insertedMarkup.push(markup),
    };
    const svg = { querySelector: () => defs } as unknown as SVGSVGElement;
    return { svg, insertedMarkup };
}

function test_addStripePattern_adds_the_pattern_with_both_colors_and_returns_its_fill() {
    // Scenario: a new pattern id gets one pattern element that holds the background color and the stripe color.
    const { svg, insertedMarkup } = createSvgStandIn([]);
    const fill = addStripePattern(svg, "my-pattern", ["red", "blue"]);
    assert.equal(fill, "url(#my-pattern)");
    assert.equal(insertedMarkup.length, 1);
    assert.ok(insertedMarkup[0]!.includes('id="my-pattern"'));
    assert.ok(insertedMarkup[0]!.includes('width="16" height="16" fill="red"'));
    assert.ok(insertedMarkup[0]!.includes('width="8" height="16" fill="blue"'));
}
test("test_addStripePattern_adds_the_pattern_with_both_colors_and_returns_its_fill", test_addStripePattern_adds_the_pattern_with_both_colors_and_returns_its_fill);

function test_addStripePattern_adds_nothing_when_the_pattern_already_exists() {
    // Scenario: an existing pattern id is not added again, and the fill is still returned.
    const { svg, insertedMarkup } = createSvgStandIn(["my-pattern"]);
    const fill = addStripePattern(svg, "my-pattern", ["red", "blue"]);
    assert.equal(fill, "url(#my-pattern)");
    assert.equal(insertedMarkup.length, 0);
}
test("test_addStripePattern_adds_nothing_when_the_pattern_already_exists", test_addStripePattern_adds_nothing_when_the_pattern_already_exists);
