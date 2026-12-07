/* eslint-disable check-file/filename-naming-convention -- the filename matches the filtered-route-view-phone-helpers.ts naming of the sibling files, and a rename would edit files outside this job */
import assert from 'node:assert/strict';
// import { executeExpression, waitMilliseconds } from '../../cdp.ts';
import { executeAndWaitForRender, executeExpression } from '../../cdp.ts';
import { resetEditorFixture, setEditorSource } from '../../editor-helpers.ts';
import { dispatchMouseClickOnNode } from '../../real-input.ts';
// import { PATH_VIEW_SOURCE, dispatchMouseClickAndWaitForRender, readErrorLog, readShownNodeIds } from '../../path-view-helpers.ts';
import { getFilteredRouteViewSource,FilteredRouteViewChoice, selectFilteredRouteView, dispatchMouseClickAndWaitForRender } from '../../filtered-route-view-helpers.ts';

export function getLoopSource(): string {
    return [
        'flowchart TD',
        '  B_START["Start"]',
        '  Q_LOOP{{"Loop?"}}',
        '  Q_CHOICE_LOOP_A["A"]',
        '  Q_CHOICE_LOOP_B["B"]',
        '  Q_CHOICE_LOOP_EXIT["Exit"]',
        '  B_A["A block"]',
        '  B_B["B block"]',
        '  B_END["End"]',
        '  B_START --> Q_LOOP',
        '  Q_LOOP --> Q_CHOICE_LOOP_A',
        '  Q_LOOP --> Q_CHOICE_LOOP_B',
        '  Q_LOOP --> Q_CHOICE_LOOP_EXIT',
        '  Q_CHOICE_LOOP_A --> B_A',
        '  Q_CHOICE_LOOP_B --> B_B',
        '  Q_CHOICE_LOOP_EXIT --> B_END',
        '  B_A --> Q_LOOP',
        '  B_B --> Q_LOOP',
    ].join('\n');
}

export async function loadFullDiagram(source: string = getFilteredRouteViewSource()) {
    await resetEditorFixture();
    await setEditorSource(source);
    // await waitMilliseconds(500);
}

export async function enableOnePathView(source: string = getFilteredRouteViewSource()) {
    await loadFullDiagram(source);
    // await dispatchMouseClickAndWaitForRender('#onePathViewBtn');
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
}

export async function enableDownstreamView() {
    await loadFullDiagram();
    // await dispatchMouseClickAndWaitForRender('#downstreamViewBtn');
    await selectFilteredRouteView(FilteredRouteViewChoice.Downstream);
}

export async function dispatchMouseClickOnBlock(id: string) {
    await dispatchMouseClickOnNode(id);
    // await waitMilliseconds(600);
}

export async function dispatchPhoneClick(selector: string) {
    // await executeExpression(`document.querySelector('#phoneDiagram ${selector}').click()`);
    // await waitMilliseconds(800);
    function executePhoneClick() {
        return executeExpression(`document.querySelector('#phoneDiagram ${selector}').click()`);
    }
    await executeAndWaitForRender(executePhoneClick);
}

export function getChooseYesSelector(): string {
    return '[data-choose="Q_CHOICE_ASK_YES"]';
}

export function getChooseNoSelector(): string {
    return '[data-choose="Q_CHOICE_ASK_NO"]';
}

export function getRevertToNoSelector(): string {
    return '[data-revert$=":Q_CHOICE_ASK_NO"]';
}

// function readJson(expression: string) {
export function readJson<Shape>(expression: string): Promise<Shape> {
    // return executeExpression(`JSON.stringify(${expression})`).then(JSON.parse);
    // return executeExpression<string>(`JSON.stringify(${expression})`).then(JSON.parse);
    function parseJsonAsShape(json: string) {
        return JSON.parse(json) as Shape;
    }
    return executeExpression<string>(`JSON.stringify(${expression})`).then(parseJsonAsShape);
}

export function readPhoneIds(selector: string): Promise<string[]> {
    return readJson(`[...document.querySelectorAll('#phoneDiagram ${selector}')].map((el) => el.dataset.nodeId)`);
}

export function readPathLabel(): Promise<string> {
    return executeExpression("document.getElementById('viewPathLabel').textContent");
}

// A second decision that only the No answer reaches.
export function getSecondDecisionSource(): string {
    return getFilteredRouteViewSource().replace('  B_NO --> B_END', [
        '  Q_SECOND{{"Second?"}}',
        '  Q_CHOICE_SECOND_A["A"]',
        '  Q_CHOICE_SECOND_B["B"]',
        '  B_NO --> Q_SECOND',
        '  Q_SECOND --> Q_CHOICE_SECOND_A',
        '  Q_SECOND --> Q_CHOICE_SECOND_B',
        '  Q_CHOICE_SECOND_A --> B_END',
        '  Q_CHOICE_SECOND_B --> B_END',
    ].join('\n'));
}

export async function enableOnePathViewAtLastPath() {
    await enableOnePathView(getSecondDecisionSource());
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    await dispatchMouseClickAndWaitForRender('#nextViewPathBtn');
    assert.equal(await readPathLabel(), 'Path 0x011');
}

export function isPhoneButtonDisabled(selector: string): Promise<boolean> {
    return executeExpression(`document.querySelector('#phoneTopBar ${selector}').disabled`);
}

export function getTwoStartSource(): string {
    return getFilteredRouteViewSource().replace('  B_START --> Q_ASK', [
        '  B_START --> Q_ASK',
        '  B_OTHER["Other"]',
        '  B_OTHER --> Q_ASK',
    ].join('\n'));
}
