import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { SERVER_PORT, registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, waitForEditorAction } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";

// const DIAGRAM_NAME = "subgraph-class.mmd";
function getDiagramName() {
    return "subgraph-class.mmd";
}
// const DIAGRAM = `flowchart TD
//   B_Start["Start"]
//   subgraph group [The group]
//     B_One["One"]
//   end
//   B_Start --> group
//   classDef red fill:#ff0000,stroke:#00ff00`;
// const DIAGRAM = `flowchart TD
//   B_Start["Start"]
//   subgraph SG_group [The group]
//     B_One["One"]
//   end
//   B_Start --> SG_group
//   classDef red fill:#ff0000,stroke:#00ff00`;
function getDiagram() {
    return `flowchart TD
  B_Start["Start"]
  subgraph SG_group [The group]
    B_One["One"]
  end
  B_Start --> SG_group
  classDef red fill:#ff0000,stroke:#00ff00`;
}
// const CLASS_COLORS = { fill: "rgb(255, 0, 0)", stroke: "rgb(0, 255, 0)" };
// const DARK_COLORS = { fill: "rgb(43, 43, 43)", stroke: "rgb(85, 85, 85)" };
function getClassColors() {
    return { fill: "rgb(255, 0, 0)", stroke: "rgb(0, 255, 0)" };
}

function getDarkColors() {
    return { fill: "rgb(43, 43, 43)", stroke: "rgb(85, 85, 85)" };
}

async function loadAndSelectSubgraph(source: string) {
    await openEditorDrawer();
    await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getDiagramName()}`, { method: "PUT", body: source });
    function loadDiagramInEditor() {
        return executeExpression(`loadDiagram('${getDiagramName()}')`);
    }
    await executeAndWaitForRender(loadDiagramInEditor);
    await executeExpression("document.querySelector('#diagram g.cluster rect').dispatchEvent(new MouseEvent('click', { bubbles: true }))");
}

async function selectClass(rowSelector: string) {
    await executeExpression(`document.getElementById('classPickerBtn').click(); document.querySelector('#classPickerList ${rowSelector}').click()`);
    await waitForEditorAction();
}

async function getSavedDiagram() {
    const saved = await (await fetch(`http://localhost:${SERVER_PORT}/api/diagrams/${getDiagramName()}`)).text();
    return saved.split("%%%%====")[0].trimEnd();
}

// The colors of the box without the selected border, so the selection is cleared first.
async function getUnselectedBoxColors() {
    return executeExpression(`(() => {
        const cluster = document.querySelector('#diagram g.cluster');
        const wasSelected = cluster.classList.contains('editor-selected');
        cluster.classList.remove('editor-selected');
        const style = getComputedStyle(cluster.querySelector('rect'));
        const colors = { fill: style.fill, stroke: style.stroke };
        cluster.classList.toggle('editor-selected', wasSelected);
        return colors;
    })()`);
}

async function assertSelectedSubgraphShowsItsClassInTheClassList() {
    // await loadAndSelectSubgraph(`${DIAGRAM}\n  class group red`);
    await loadAndSelectSubgraph(`${getDiagram()}\n  class SG_group red`);
    assert.equal(await executeExpression("document.getElementById('classPickerBtn').getClientRects().length > 0"), true);
    assert.equal(await executeExpression("document.getElementById('classPickerLabel').textContent"), "red");
}

async function assertClassChoiceColorsTheSubgraphBoxAndWritesAClassLine() {
    await loadAndSelectSubgraph(getDiagram());
    await selectClass('[data-class-name="red"]');
    // assert.equal(await getSavedDiagram(), `${DIAGRAM}\nclass group red`);
    assert.equal(await getSavedDiagram(), `${getDiagram()}\nclass SG_group red`);
    assert.deepEqual(await getUnselectedBoxColors(), getClassColors());
    assert.equal(await executeExpression("document.getElementById('classPickerLabel').textContent"), "red");
}

async function assertTitleOfSubgraphWithClassIsBlackInDarkMode() {
    // The light title of the dark default can not be read on a class fill; blocks with a class have black text.
    // await loadAndSelectSubgraph(`${DIAGRAM}\n  class group red`);
    await loadAndSelectSubgraph(`${getDiagram()}\n  class SG_group red`);
    assert.equal(await executeExpression("getComputedStyle(document.querySelector('#diagram g.cluster .nodeLabel p')).color"), "rgb(0, 0, 0)");
}

async function assertNoneChoiceRemovesTheClassAndShowsTheDarkBoxAgain() {
    // await loadAndSelectSubgraph(`${DIAGRAM}\n  class group red`);
    await loadAndSelectSubgraph(`${getDiagram()}\n  class SG_group red`);
    await selectClass("[data-class-none]");
    // The editor keeps a removed class line as a comment, as it does for a block.
    // assert.equal(await getSavedDiagram(), `${DIAGRAM}\n%% class group red`);
    assert.equal(await getSavedDiagram(), `${getDiagram()}\n%% class SG_group red`);
    assert.deepEqual(await getUnselectedBoxColors(), getDarkColors());
}

async function assertOneUndoTakesTheClassOfASubgraphAwayAgain() {
    await loadAndSelectSubgraph(getDiagram());
    await selectClass('[data-class-name="red"]');
    await executeExpression("window.applyEditorUndo()");
    await waitForEditorAction();
    assert.equal(await getSavedDiagram(), getDiagram());
    assert.deepEqual(await getUnselectedBoxColors(), getDarkColors());
}

function registerSubgraphClassTests() {
    registerBrowserHooks(import.meta.url);
    test("test_a_selected_subgraph_shows_its_class_in_the_class_list", assertSelectedSubgraphShowsItsClassInTheClassList);
    test("test_a_class_choice_colors_the_subgraph_box_and_writes_a_class_line", assertClassChoiceColorsTheSubgraphBoxAndWritesAClassLine);
    test("test_the_title_of_a_subgraph_with_a_class_is_black_in_dark_mode", assertTitleOfSubgraphWithClassIsBlackInDarkMode);
    test("test_the_none_choice_removes_the_class_and_shows_the_dark_box_again", assertNoneChoiceRemovesTheClassAndShowsTheDarkBoxAgain);
    test("test_one_undo_takes_the_class_of_a_subgraph_away_again", assertOneUndoTakesTheClassOfASubgraphAwayAgain);
}

describe("subgraph class", registerSubgraphClassTests);
