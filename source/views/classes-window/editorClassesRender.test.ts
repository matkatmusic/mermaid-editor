import { expect, mock, test } from "bun:test";

async function loadRenderWithFakeDom(codeBoxValue: string) {
    const fakeClassesList = { innerHTML: "" };
    const fakeClassesError = { textContent: "stale error" };
    function getFakeDomModule() {
        return { codeBox: { value: codeBoxValue }, classesList: fakeClassesList, classesError: fakeClassesError };
    }
    function getFakeNodeLevelMarksModule() {
        return { readRgb: getRedRgb };
    }
    mock.module("../../app/dom.ts", getFakeDomModule);
    mock.module("../main-diagram/nodeLevelMarks.ts", getFakeNodeLevelMarksModule);
    const { renderClassesDialog } = await import("./editorClassesRender.ts");
    return { renderClassesDialog, fakeClassesList, fakeClassesError };
}

function getRedRgb() {
    return [255, 0, 0];
}

async function assertRenderListsARowForEachClassAfterTheHeader() {
    // Scenario: two classDef lines give two rows under one header.
    // The error text clears. The code box holds two classDef lines.
    const { renderClassesDialog, fakeClassesList, fakeClassesError } = await loadRenderWithFakeDom("classDef alpha fill:#112233,stroke:#445566\nclassDef beta fill:#aabbcc,stroke:#ddeeff");
    // render the dialog.
    renderClassesDialog();
    // the list starts with the header.
    expect(fakeClassesList.innerHTML.startsWith('<div class="classes-header">')).toBe(true);
    // each class has its own row.
    expect(fakeClassesList.innerHTML).toContain('data-class-name="alpha"');
    expect(fakeClassesList.innerHTML).toContain('data-class-name="beta"');
    // the error text is empty.
    expect(fakeClassesError.textContent).toBe("");
}

async function assertRenderUsesTheDarkShadeWhenLevel1HasNoPickedColor() {
    // Scenario: with no level1 and no level5, level 1 is a hex shade of the fill.
    // Level 5 is the fill. The code box holds a class with no level colors.
    const { renderClassesDialog, fakeClassesList } = await loadRenderWithFakeDom("classDef alpha fill:#112233,stroke:#445566");
    // render the dialog.
    renderClassesDialog();
    // level 1 is the shade of red (255,0,0) at 40 percent over grey 38.
    expect(fakeClassesList.innerHTML).toContain('data-level-key="level1" value="#7d1717"');
    // level 5 is the fill.
    expect(fakeClassesList.innerHTML).toContain('data-level-key="level5" value="#112233"');
}

async function assertRenderHidesTheLevelPickersWhenLevelsAreOff() {
    // Scenario: a class with levels:off has an unchecked box and hidden pickers.
    // The code box holds a class with levels off and picked level colors.
    const { renderClassesDialog, fakeClassesList } = await loadRenderWithFakeDom("classDef alpha fill:#112233,stroke:#445566,levels:off,level1:#010101,level5:#020202");
    // render the dialog.
    renderClassesDialog();
    // the pickers hold the picked colors and are hidden.
    expect(fakeClassesList.innerHTML).toContain('style="visibility: hidden" aria-label="Level 1" data-level-key="level1" value="#010101"');
    expect(fakeClassesList.innerHTML).toContain('value="#020202"');
    // the box is not checked.
    expect(fakeClassesList.innerHTML).not.toContain("checked");
}

test("test_renderClassesDialog_lists_a_row_for_each_class_after_the_header", assertRenderListsARowForEachClassAfterTheHeader);
test("test_renderClassesDialog_uses_the_dark_shade_of_the_fill_when_level_1_has_no_picked_color", assertRenderUsesTheDarkShadeWhenLevel1HasNoPickedColor);
test("test_renderClassesDialog_hides_the_level_pickers_when_levels_are_off", assertRenderHidesTheLevelPickersWhenLevelsAreOff);
