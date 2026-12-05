import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression, waitForExpression, waitForTwoFrames } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

function getSideNote(): string {
    return '  %% ==props==: {"blockId":"B_SIDE","note":"side note"}';
}

function getTopPartDiagram(): string {
    // B_SIDE is the second parent of B_B, which the phone shows in its top part.
    return ["flowchart TD", '  B_A["A"]', '  B_B["B"]', getSideNote(), '  B_SIDE["Side"]', "  B_A --> B_B", "  B_SIDE --> B_B", ""].join("\n");
}

function getBottomPartDiagram(): string {
    // The open question has two parents, so its side path is in the bottom part.
    return ["flowchart TD", '  B_A["A"]', '  Q_ASK{"Ask?"}', '  Q_CHOICE_ASK_YES["Yes"]', '  Q_CHOICE_ASK_NO["No"]', getSideNote(), '  B_SIDE["Side"]', "  B_A --> Q_ASK", "  B_SIDE --> Q_ASK", "  Q_ASK --> Q_CHOICE_ASK_YES", "  Q_ASK --> Q_CHOICE_ASK_NO", ""].join("\n");
}

function getChoiceParentDiagram(): string {
    // The side path ends with a choice button.
    return ["flowchart TD", '  B_A["A"]', '  B_B["B"]', '  Q_SIDE{"Side?"}', '  Q_CHOICE_SIDE_YES["Yes"]', "  B_A --> B_B", "  Q_SIDE --> Q_CHOICE_SIDE_YES --> B_B", ""].join("\n");
}

interface Measured { areaId: string; arrowToNode: number; gapAbove: number; gapBelow: number; rowHeight: number; buttonHeight: number; arrowCount: number; arrowOffCentre: number }

async function openSidePath(diagram: string, isNoteOpened: boolean) {
    await resetEditorFixture();
    await executeExpression("phoneOpenKeys.clear()");
    await executeExpression(`renderOpenedFile('/tmp/phone-side-row.mmd', ${JSON.stringify(diagram)})`);
    await waitForExpression("document.querySelector('#phoneDiagram [data-open-toggle]:not(.phone-note-mark)') !== null");
    await executeExpression("document.querySelector('#phoneDiagram [data-open-toggle]:not(.phone-note-mark)').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-side-path') !== null");
    if (!isNoteOpened)
        return;
    await executeExpression("document.querySelector('#phoneDiagram .phone-side-path .phone-note-mark').click()");
    await waitForExpression("document.querySelector('#phoneDiagram .phone-side-path .phone-note') !== null");
}

function getHideRowDeclarationsScript(aboveSelector: string): string {
    return `const path = document.querySelector('#phoneDiagram .phone-side-path');
        const row = path.nextElementSibling;
        const rowRect = row.getBoundingClientRect();
        const button = row.querySelector('button').getBoundingClientRect();
        const arrow = row.querySelector('.phone-button-arrow');
        const above = path.querySelector('${aboveSelector}').getBoundingClientRect();
        const below = path.closest('.phone-side-area').nextElementSibling;
        const node = (below.matches('.phone-decision') ? below.querySelector('.phone-question') : below).getBoundingClientRect();
        // const line = getComputedStyle(row, '::before');
        // const head = getComputedStyle(row, '::after');
        const textArrow = path.lastElementChild;`;
}

function getHideRowReturnScript(): string {
    return `return {
            areaId: path.closest('#phoneHistory, #phoneFooter').id,
            // arrowToNode: head.content === 'none' ? 999 : node.top - (rowRect.bottom - parseFloat(head.bottom)),
            arrowToNode: node.top - arrow.getBoundingClientRect().bottom,
            gapAbove: button.top - above.bottom,
            gapBelow: node.top - button.bottom,
            rowHeight: rowRect.height,
            buttonHeight: button.height,
            // arrowCount: (textArrow.checkVisibility() ? 1 : 0) + (line.content === 'none' ? 0 : 1),
            // arrowOffCentre: rowRect.left + parseFloat(line.left) - (above.left + above.width / 2),
            // The arrow of the button is the one arrow between the side path and the node.
            arrowCount: (textArrow.checkVisibility() ? 1 : 0) + (arrow.checkVisibility() ? 1 : 0),
        };`;
}

async function measureHideRow(aboveSelector: string): Promise<Measured> {
    await waitForTwoFrames();
    const declarationsScript = getHideRowDeclarationsScript(aboveSelector);
    const returnScript = getHideRowReturnScript();
    const measuredJson = await executeExpression<string>(`JSON.stringify((() => {
        ${declarationsScript}
        ${returnScript}
    })())`);
    return JSON.parse(measuredJson) as Measured;
}

function removeNoteFromDiagram(diagram: string): string {
    // A block with no note has no "note" button under it.
    return diagram.replace(`${getSideNote()}\n`, "");
}

function getCases() {
    return [
        ["block_in_the_top_part", removeNoteFromDiagram(getTopPartDiagram()), false, ".phone-block", "phoneHistory"],
        // A note now opens above its own block, so it is not the last piece of a side path.  ["note_in_the_top_part", getTopPartDiagram(), true, ".phone-note", "phoneHistory"],
        ["block_in_the_bottom_part", removeNoteFromDiagram(getBottomPartDiagram()), false, ".phone-block", "phoneFooter"],
        // ["note_in_the_bottom_part", getBottomPartDiagram(), true, ".phone-note", "phoneFooter"],
        ["choice_in_the_top_part", getChoiceParentDiagram(), false, ".phone-choice", "phoneHistory"],
    ] as const;
}

function assertBothGapsAreInRange(row: Measured, message: string) {
    for (const gap of [row.gapAbove, row.gapBelow]) {
        const isAtLeastMinimum = gap >= 1.9;
        const isAtMostMaximum = gap <= 3.1;
        assert.ok(isAtLeastMinimum && isAtMostMaximum, message);
    }
}

async function assertArrowBelowOpenPartSharesHideRowAndReachesNode(diagram: string, isNoteOpened: boolean, aboveSelector: string, areaId: string) {
    await openSidePath(diagram, isNoteOpened);
    const row = await measureHideRow(aboveSelector);
    const message = JSON.stringify(row);
    assert.equal(row.areaId, areaId, message);
    assert.equal(row.arrowCount, 1, message);
    assert.ok(Math.abs(row.arrowToNode) <= 2, message);
    // assert.ok(Math.abs(row.arrowOffCentre) <= 2, message);
    assertBothGapsAreInRange(row, message);
    assert.ok(row.rowHeight <= row.buttonHeight + 6, message);
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const [caseName, diagram, isNoteOpened, aboveSelector, areaId] of getCases()) {
        const assertCase = assertArrowBelowOpenPartSharesHideRowAndReachesNode.bind(null, diagram, isNoteOpened, aboveSelector, areaId);
        test(`test_the_arrow_below_an_open_${caseName}_shares_the_hide_row_and_reaches_the_node`, assertCase);
    }
}

if (import.meta.main) {
    main();
}
