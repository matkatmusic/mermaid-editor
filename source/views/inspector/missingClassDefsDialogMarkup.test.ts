import { test } from "node:test";
import assert from "node:assert/strict";
import { insertMissingClassDefsDialog } from "./missingClassDefsDialogMarkup.ts";

function test_insertMissingClassDefsDialog_adds_the_dialog_with_its_three_buttons() {
    // Scenario: insertMissingClassDefsDialog adds one dialog at the end of the parent. A stand-in records the call.
    const insertions: { position: string; markup: string }[] = [];
    function insertAdjacentHTML(position: string, markup: string) {
        return insertions.push({ position, markup });
    }
    insertMissingClassDefsDialog({ insertAdjacentHTML } as unknown as Element);
    assert.equal(insertions.length, 1);
    assert.equal(insertions[0].position, "beforeend");
    for (const id of ["missingClassDefsDialog", "missingClassDefsNames", "missingClassDefsYesBtn", "missingClassDefsNoBtn", "missingClassDefsNeverBtn"])
        assert.ok(insertions[0].markup.includes(`id="${id}"`));
}

test("test_insertMissingClassDefsDialog_adds_the_dialog_with_its_three_buttons", test_insertMissingClassDefsDialog_adds_the_dialog_with_its_three_buttons);
