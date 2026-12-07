import { test } from "node:test";
import assert from "node:assert/strict";
import { getPhoneBlockStyle } from "./phoneBlockStyle.ts";
import { getPhoneStyle } from "./phone-markup.ts";

function assert_phoneBlockStyleOpensPhoneStyle(): void {
    // Scenario: phoneStyle starts with phoneBlockStyle, which holds the block selector.
    assert.ok(getPhoneStyle().startsWith(getPhoneBlockStyle()));
    assert.ok(getPhoneBlockStyle().includes(".phone-block"));
}

test("test_phoneBlockStyle_is_the_first_part_of_phoneStyle", assert_phoneBlockStyleOpensPhoneStyle);
