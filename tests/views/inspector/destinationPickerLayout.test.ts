import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editorHelpers.ts";
import { dispatchMouseClickOnNode } from "../../realInput.ts";
import { dispatchMouseClickOnSelector, getDestinationPickerSource } from "./destinationPickerHelpers.ts";

interface RowMeasure {
    top: number;
    bottom: number;
    height: number;
    textHeight: number;
}

function getRowMeasuresExpression(): string {
    return `JSON.stringify([...document.querySelectorAll('#destinationList [role="option"]')].map((row) => {
    const rect = row.getBoundingClientRect();
    const textRange = document.createRange();
    textRange.selectNodeContents(row);
    return { top: rect.top, bottom: rect.bottom, height: rect.height, textHeight: textRange.getBoundingClientRect().height };
}))`;
}

function buildLongSource(): string {
    const extraBlockLines: string[] = [];
    for (let index = 0; index < 30; index++)
        extraBlockLines.push(`  B_EXTRA_${index}["Extra ${index}"]`);
    return getDestinationPickerSource().replace('  B_CHERRY_PIE["Cherry"]', ['  B_CHERRY_PIE["Cherry"]', ...extraBlockLines].join("\n"));
}

async function readRowMeasures(): Promise<RowMeasure[]> {
    return JSON.parse(await executeExpression(getRowMeasuresExpression()));
}

function assertRowsAreAtLeastTextHeight(rows: RowMeasure[]): void {
    for (const row of rows)
        assert.ok(row.height >= row.textHeight, `row height ${row.height} is less than text height ${row.textHeight}`);
}

function assertRowsDoNotOverlap(rows: RowMeasure[]): void {
    for (let index = 0; index < rows.length - 1; index++)
        assert.ok(rows[index].bottom <= rows[index + 1].top + 0.01, `row ${index} bottom ${rows[index].bottom} is below row ${index + 1} top ${rows[index + 1].top}`);
}

async function assertDestinationPickerRowsDoNotOverlapWhenListIsLong(): Promise<void> {
    // Step: load a diagram with 30 blocks and select the choice.
    await resetEditorFixture();
    await setEditorSource(buildLongSource());
    await dispatchMouseClickOnNode("Q_CHOICE_ASK_YES");
    // Step: open the Destination list.
    await dispatchMouseClickOnSelector("#destinationInput");
    // Step: read each row height, its text line height, and its position.
    const rows = await readRowMeasures();
    assert.ok(rows.length >= 30, `rows: ${rows.length}`);
    // Step: each row is at least as tall as its text.
    assertRowsAreAtLeastTextHeight(rows);
    // Step: no row overlaps the next row.
    assertRowsDoNotOverlap(rows);
}

function registerDestinationPickerLayoutTests(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_destination_picker_rows_do_not_overlap_when_the_list_is_long", assertDestinationPickerRowsDoNotOverlapWhenListIsLong);
}

describe("destination picker layout", registerDestinationPickerLayoutTests);
