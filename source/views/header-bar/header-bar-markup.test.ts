import { test } from "node:test";
import assert from "node:assert/strict";
import { insertHeaderBar } from "./header-bar-markup.ts";
import { getHeaderBarStyle } from "./header-bar-style.ts";

// filteredRouteViewSelect replaced onePathViewBtn, downstreamViewBtn and fullDiagramBtn.
// const HEADER_BAR_IDS = "header fileMenu fileMenuItems newBtn saveBtn openFileBtn resetBtn classesMenuBtn diagramsMenu diagramSelect openFileInput searchControls searchBox searchInput searchClearBtn searchPreviousBtn searchNextBtn searchCounter darkModeToggle editorUndoBtn editorRedoBtn previousDecisionBtn nextDecisionBtn decisionCounter mainZoomControls zoomInBtn zoomOutBtn zoomResetBtn zoomLevel functionsOnlyToggle exportAllPathsBtn onePathViewBtn pathViewControls previousViewPathBtn viewPathLabel nextViewPathBtn copyPathCommandBtn fullDiagramBtn downstreamViewBtn downstreamViewControls backDownstreamViewBtn resetDownstreamViewBtn copyDownstreamCommandBtn currentFileName status".split(" ");
// const HEADER_BAR_IDS ="header fileMenu fileMenuItems newBtn saveBtn openFileBtn resetBtn classesMenuBtn diagramsMenu diagramSelect openFileInput searchControls searchBox searchInput searchClearBtn searchPreviousBtn searchNextBtn searchCounter darkModeToggle editorUndoBtn editorRedoBtn previousDecisionBtn nextDecisionBtn decisionCounter mainZoomControls zoomInBtn zoomOutBtn zoomResetBtn zoomLevel functionsOnlyToggle exportAllPathsBtn pathViewSelect pathViewControls previousViewPathBtn viewPathLabel nextViewPathBtn copyPathCommandBtn downstreamViewControls backDownstreamViewBtn resetDownstreamViewBtn copyDownstreamCommandBtn currentFileName status".split(" ");
// const HEADER_BAR_IDS ="header fileMenu fileMenuItems newBtn saveBtn openFileBtn resetBtn classesMenuBtn diagramsMenu diagramSelect openFileInput searchControls searchBox searchInput searchClearBtn searchPreviousBtn searchNextBtn searchCounter darkModeToggle editorUndoBtn editorRedoBtn previousDecisionBtn nextDecisionBtn decisionCounter mainZoomControls zoomInBtn zoomOutBtn zoomResetBtn zoomLevel functionsOnlyToggle copyIdOnSelectBtn exportAllPathsBtn pathViewSelect pathViewControls previousViewPathBtn viewPathLabel nextViewPathBtn copyPathCommandBtn downstreamViewControls backDownstreamViewBtn resetDownstreamViewBtn copyDownstreamCommandBtn currentFileName status".split(" ");
// const HEADER_BAR_IDS ="header fileMenu fileMenuItems newBtn saveBtn openFileBtn resetBtn classesMenuBtn diagramsMenu diagramSelect openFileInput searchControls searchBox searchInput searchClearBtn searchPreviousBtn searchNextBtn searchCounter darkModeToggle editorUndoBtn editorRedoBtn previousDecisionBtn nextDecisionBtn decisionCounter mainZoomControls zoomInBtn zoomOutBtn zoomResetBtn zoomLevel functionsOnlyToggle copyIdOnSelectToggle exportAllPathsBtn pathViewSelect pathViewControls previousViewPathBtn viewPathLabel nextViewPathBtn copyPathCommandBtn downstreamViewControls backDownstreamViewBtn resetDownstreamViewBtn copyDownstreamCommandBtn currentFileName status".split(" ");
// const HEADER_BAR_IDS ="header fileMenu fileMenuItems newBtn saveBtn openFileBtn resetBtn classesMenuBtn diagramsMenu diagramSelect openFileInput searchControls searchBox searchInput searchClearBtn searchPreviousBtn searchNextBtn searchCounter lightDarkModeBtn editorHistoryControls editorUndoBtn editorRedoBtn previousDecisionBtn nextDecisionBtn decisionCounter mainZoomControls zoomInBtn zoomOutBtn zoomResetBtn zoomLevel functionsOnlyToggle copyIdOnSelectToggle exportAllPathsBtn pathViewSelect pathViewControls previousViewPathBtn viewPathLabel nextViewPathBtn copyPathCommandBtn downstreamViewControls backDownstreamViewBtn resetDownstreamViewBtn copyDownstreamCommandBtn currentFileName status".split(" ");
// const HEADER_BAR_IDS ="header fileMenu fileMenuItems newBtn saveBtn openFileBtn resetBtn classesMenuBtn diagramsMenu diagramSelect openFileInput searchControls searchBox searchInput searchClearBtn searchPreviousBtn searchNextBtn searchCounter lightDarkModeBtn editorHistoryControls editorUndoBtn editorRedoBtn previousDecisionBtn nextDecisionBtn decisionCounter mainZoomControls zoomInBtn zoomOutBtn zoomResetBtn zoomLevel functionsOnlyToggle exportAllPathsBtn pathViewSelect pathViewControls previousViewPathBtn viewPathLabel nextViewPathBtn copyPathCommandBtn downstreamViewControls backDownstreamViewBtn resetDownstreamViewBtn copyDownstreamCommandBtn currentFileName status".split(" ");
// const HEADER_BAR_IDS ="header fileMenu fileMenuItems newBtn saveBtn openFileBtn resetBtn classesMenuBtn openFileInput searchControls searchBox searchInput searchClearBtn searchPreviousBtn searchNextBtn searchCounter lightDarkModeBtn editorHistoryControls editorUndoBtn editorRedoBtn previousDecisionBtn nextDecisionBtn decisionCounter mainZoomControls zoomInBtn zoomOutBtn zoomResetBtn zoomLevel functionsOnlyToggle exportAllPathsBtn filteredRouteViewSelect filteredRouteViewControls previousViewPathBtn viewPathLabel nextViewPathBtn copyPathCommandBtn downstreamViewControls backDownstreamViewBtn resetDownstreamViewBtn copyDownstreamCommandBtn currentFileName status".split(" ");
// const HEADER_BAR_IDS ="header fileMenu fileMenuItems newBtn saveBtn openFileBtn resetBtn classesMenuBtn openFileInput searchControls searchBox searchInput searchClearBtn searchPreviousBtn searchNextBtn searchCounter lightDarkModeBtn editorHistoryControls editorUndoBtn editorRedoBtn previousDecisionBtn nextDecisionBtn decisionCounter walkBackBtn mainZoomControls zoomInBtn zoomOutBtn zoomResetBtn zoomLevel functionsOnlyToggle exportAllPathsBtn filteredRouteViewSelect filteredRouteViewControls previousViewPathBtn viewPathLabel nextViewPathBtn copyPathCommandBtn downstreamViewControls backDownstreamViewBtn resetDownstreamViewBtn copyDownstreamCommandBtn currentFileName status".split(" ");
function getHeaderBarIds(): string[] {
    const headerBarIds = "header fileMenu fileMenuItems newBtn saveBtn openFileBtn resetBtn classesMenuBtn openFileInput searchControls searchBox searchInput searchClearBtn searchPreviousBtn searchNextBtn searchCounter lightDarkModeBtn editorHistoryControls editorUndoBtn editorRedoBtn previousDecisionBtn nextDecisionBtn decisionCounter walkBackBtn mainZoomControls zoomInBtn zoomOutBtn zoomResetBtn zoomLevel functionsOnlyToggle exportAllPathsBtn filteredRouteViewSelect filteredRouteViewControls previousViewPathBtn viewPathLabel nextViewPathBtn copyPathCommandBtn downstreamViewControls backDownstreamViewBtn resetDownstreamViewBtn copyDownstreamCommandBtn currentFileName copyFilePathBtn status".split(" ");
    // The key hint row lies under the header bar.
    // headerBarIds.push("keyHintRow", "linkNodesHint");
    headerBarIds.push("keyHintRow");
    return headerBarIds;
}

function insertHeaderBarIntoStandIns(): { appendedElements: unknown[]; insertions: { position: string; markup: string }[] } {
    // Stand-ins record what the function adds to document.head and to the parent.
    const appendedElements: unknown[] = [];
    const insertions: { position: string; markup: string }[] = [];
    const parent = { insertAdjacentHTML: (position: string, markup: string) => insertions.push({ position, markup }) } as unknown as Element;
    const previousDocument = globalThis.document;
    globalThis.document = {
        createElement: (tagName: string) => ({ tagName, textContent: "" }),
        head: { append: (element: unknown) => appendedElements.push(element) },
    } as unknown as Document;
    insertHeaderBar(parent);
    globalThis.document = previousDocument;
    return { appendedElements, insertions };
}

function assertHeaderBarStyleAndElements(): void {
    // Scenario: insertHeaderBar puts its own style and its own markup on the page.
    const { appendedElements, insertions } = insertHeaderBarIntoStandIns();
    // Step: one style element holds the style text.
    assert.deepEqual(appendedElements, [{ tagName: "style", textContent: getHeaderBarStyle() }]);
    // Step: one block of markup goes at the end of the parent.
    assert.equal(insertions.length, 1);
    assert.equal(insertions[0]!.position, "beforeend");
    // Step: the markup holds each id of this view.
    for (const id of getHeaderBarIds())
        assert.ok(insertions[0]!.markup.includes(`id="${id}"`), id);
}

test("test_insertHeaderBar_adds_its_style_and_its_elements", assertHeaderBarStyleAndElements);
