import { test } from "node:test";
import assert from "node:assert/strict";
import { getPhoneSidePathStyle } from "./phone-side-path-style.ts";
import { getPhoneStyle } from "./phone-markup.ts";

function assertPhoneSidePathStyleIsLastPartOfPhoneStyle(): void {
    // The phone style ends with the side path style, which holds the side path selector.
    const phoneSidePathStyle = getPhoneSidePathStyle();
    assert.ok(getPhoneStyle().endsWith(phoneSidePathStyle));
    assert.ok(phoneSidePathStyle.includes(".phone-side-path"));
}

test("test_phoneSidePathStyle_is_the_last_part_of_phoneStyle", assertPhoneSidePathStyleIsLastPartOfPhoneStyle);
