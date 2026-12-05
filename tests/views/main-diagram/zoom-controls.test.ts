import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { dispatchNodeClick, openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { triggerInspectorAction } from "../../inspector-helpers.ts";

interface MainDiagramDimensions {
    regularWidth: number;
    regularHeight: number;
    outputWidth: number;
    drawerWidth: number;
    level: string;
    buttons: string[];
}

async function executeZoomButtonClick(buttonId: string) {
    await executeExpression(`document.getElementById('${buttonId}').click()`);
}

async function readMainDiagramDimensions() {
    // const dimensions = () => executeExpression(`JSON.stringify((() => {
    const json = await executeExpression<string>(`JSON.stringify((() => {
    const regularSvg = document.querySelector('#diagram svg');
    return {
      regularWidth: Number.parseFloat(regularSvg.style.width),
      regularHeight: Number.parseFloat(regularSvg.style.height),
      outputWidth: document.getElementById('output').getBoundingClientRect().width,
      drawerWidth: document.getElementById('drawer').getBoundingClientRect().width,
      level: document.getElementById('zoomLevel').textContent,
      buttons: Array.from(document.querySelectorAll('#mainZoomControls button')).map(button => button.id),
    };
  })())`);
    return JSON.parse(json) as MainDiagramDimensions;
}

async function assertZoomInGrowsOnlyTheMainDiagram(initial: MainDiagramDimensions) {
    await executeZoomButtonClick('zoomInBtn');
    const zoomed = await readMainDiagramDimensions();
    assert.ok(Math.abs(zoomed.regularWidth / initial.regularWidth - 1.1) < 0.0001, JSON.stringify({ initial, zoomed }));
    assert.ok(Math.abs(zoomed.regularHeight / initial.regularHeight - 1.1) < 0.0001, JSON.stringify({ initial, zoomed }));
    assert.equal(zoomed.outputWidth, initial.outputWidth);
    assert.equal(zoomed.drawerWidth, initial.drawerWidth);
    assert.equal(zoomed.level, '110%');
}

async function assertZoomOutAndResetRestoreTheMainDiagram(initial: MainDiagramDimensions) {
    await executeZoomButtonClick('zoomOutBtn');
    const restoredByMinus = await readMainDiagramDimensions();
    assert.ok(Math.abs(restoredByMinus.regularWidth - initial.regularWidth) < 0.000001);
    assert.equal(restoredByMinus.level, '100%');
    await executeExpression("document.getElementById('zoomInBtn').click(); document.getElementById('zoomInBtn').click(); document.getElementById('zoomResetBtn').click()");
    const reset = await readMainDiagramDimensions();
    assert.ok(Math.abs(reset.regularWidth - initial.regularWidth) < 0.000001);
    assert.equal(reset.level, '100%');
}

async function assertHeaderZoomControlsResizeOnlyTheMainDiagram() {
    await resetEditorFixture();
    await executeZoomButtonClick('zoomResetBtn');
    const initial = await readMainDiagramDimensions();
    // assert.deepEqual(initial.buttons, ['zoomInBtn', 'zoomOutBtn', 'zoomResetBtn']);
    assert.deepEqual(initial.buttons, ['zoomInBtn', 'zoomOutBtn', 'zoomToFitBtn', 'zoomResetBtn']);
    assert.equal(initial.level, '100%');
    await assertZoomInGrowsOnlyTheMainDiagram(initial);
    await assertZoomOutAndResetRestoreTheMainDiagram(initial);
}

async function readRegularViewScale() {
    // const scales = () => executeExpression(`JSON.stringify((() => {
    const json = await executeExpression<string>(`JSON.stringify((() => {
    const svg = document.querySelector('#diagram svg');
    return { regular: Number.parseFloat(svg.style.height) / svg.viewBox.baseVal.height };
  })())`);
    return JSON.parse(json) as { regular: number };
}

async function assertAddChoiceKeepsTheZoomScale(initial: { regular: number }) {
    await dispatchNodeClick('Q_FIRST');
    await triggerInspectorAction('add-choice');
    const afterAdd = await readRegularViewScale();
    // The svg style height is rounded, so a shorter diagram shows a larger scale error.
    assert.ok(Math.abs(afterAdd.regular - initial.regular) < 0.00001);
}

async function assertInsertDecisionKeepsTheZoomScale(initial: { regular: number }) {
    await dispatchNodeClick('B_START');
    await triggerInspectorAction('insert-decision-after');
    const afterInsert = await readRegularViewScale();
    assert.ok(Math.abs(afterInsert.regular - initial.regular) < 0.00001);
    await executeZoomButtonClick('zoomResetBtn');
}

async function assertAddAndInsertActionsPreserveTheZoomScale() {
    await resetEditorFixture();
    await setEditorSource('flowchart TD\n  B_START["Start"]\n  Q_FIRST{"First?"}\n  Q_CHOICE_FIRST_Y["Yes"]\n  Q_CHOICE_FIRST_N["No"]\n  B_END["End"]\n  B_START --> Q_FIRST\n  Q_FIRST --> Q_CHOICE_FIRST_Y --> B_END\n  Q_FIRST --> Q_CHOICE_FIRST_N');
    await executeExpression("document.getElementById('zoomResetBtn').click(); document.getElementById('zoomInBtn').click()");
    const initial = await readRegularViewScale();
    await assertAddChoiceKeepsTheZoomScale(initial);
    await assertInsertDecisionKeepsTheZoomScale(initial);
}

function registerZoomControlsTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test('test_header_zoom_controls_resize_only_the_main_mermaid_diagram', assertHeaderZoomControlsResizeOnlyTheMainDiagram);
    test('test_add_and_insert_actions_preserve_the_zoom_scale_in_the_regular_view', assertAddAndInsertActionsPreserveTheZoomScale);
}

describe("zoom controls", registerZoomControlsTests);
