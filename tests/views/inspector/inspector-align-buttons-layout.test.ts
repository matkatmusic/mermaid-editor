import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { isBoxIntersectingBox, selectNodeAndMeasureKindRow, type ItemBox } from "./inspector-layout-helpers.ts";

type Measured = Awaited<ReturnType<typeof selectNodeAndMeasureKindRow>>;
interface NamedBox { name: string; itemBox: ItemBox }

function assertAlignButtonsSitRightOfChoiceLabel(measured: Measured) {
    assert.equal(measured.alignButtons.length, 6);
    // The first align button is right of the Choice checkbox and on its line.
    const firstButton = measured.alignButtons[0];
    assert.ok(firstButton.left >= measured.items.choiceLabel.right, `first button left ${firstButton.left}px, Choice right ${measured.items.choiceLabel.right}px`);
    const choiceCentre = (measured.items.choiceLabel.top + measured.items.choiceLabel.bottom) / 2;
    for (const button of measured.alignButtons) {
        const buttonCentre = (button.top + button.bottom) / 2;
        assert.ok(Math.abs(buttonCentre - choiceCentre) <= 4, `button centre ${buttonCentre}px, Choice centre ${choiceCentre}px`);
    }
}

function listShownNamedBoxes(measured: Measured): NamedBox[] {
    const namedBoxes: NamedBox[] = [];
    for (const [name, itemBox] of Object.entries(measured.items)) {
        const isShapeSwitchLabel = name === "shapeSwitchLabel";
        if (isShapeSwitchLabel) {
            if (!measured.shapeSwitchShown)
                continue;
        }
        namedBoxes.push({ name, itemBox });
    }
    for (const [index, itemBox] of measured.alignButtons.entries()) {
        namedBoxes.push({ name: `alignButton${index}`, itemBox });
    }
    return namedBoxes;
}

function assertBoxIsInsideInspector(namedBox: NamedBox, inspector: ItemBox) {
    const isInsideLeftEdge = namedBox.itemBox.left >= inspector.left;
    const isInsideRightEdge = namedBox.itemBox.right <= inspector.right;
    const isInsideHorizontally = isInsideLeftEdge && isInsideRightEdge;
    assert.ok(isInsideHorizontally, `${namedBox.name} is outside the inspector`);
    const isInsideTopEdge = namedBox.itemBox.top >= inspector.top;
    const isInsideBottomEdge = namedBox.itemBox.bottom <= inspector.bottom;
    const isInsideVertically = isInsideTopEdge && isInsideBottomEdge;
    assert.ok(isInsideVertically, `${namedBox.name} is outside the inspector`);
}

function assertNoBoxesOverlapAndAllInsideInspector(measured: Measured) {
    // No two items overlap, and every item is inside the inspector box.
    const everyBox = listShownNamedBoxes(measured);
    for (const [firstIndex, first] of everyBox.entries()) {
        assertBoxIsInsideInspector(first, measured.inspector);
        for (const second of everyBox.slice(firstIndex + 1)) {
            assert.ok(!isBoxIntersectingBox(first.itemBox, second.itemBox), `${first.name} overlaps ${second.name}`);
        }
    }
}

function createAlignButtonsTestBody(kindName: string, nodeId: string) {
    async function assertAlignButtonsLayout() {
        const measured = await selectNodeAndMeasureKindRow(nodeId);
        console.log(`MEASURED ${kindName}: ${JSON.stringify(measured)}`);
        assertAlignButtonsSitRightOfChoiceLabel(measured);
        // The shape switch is shown only for a Decision block.
        assert.equal(measured.shapeSwitchShown, kindName === "decision");
        assertNoBoxesOverlapAndAllInsideInspector(measured);
    }
    return assertAlignButtonsLayout;
}

function main() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    const blockKinds = [["static", "B_START"], ["decision", "Q_ASK"], ["choice", "Q_CHOICE_ASK_YES"]];
    for (const [kindName, nodeId] of blockKinds) {
        test(`test_the_six_align_buttons_sit_right_of_the_choice_checkbox_on_one_line_without_overlap_for_a_${kindName}_block`, createAlignButtonsTestBody(kindName, nodeId));
    }
}

if (import.meta.main) {
    main();
}
