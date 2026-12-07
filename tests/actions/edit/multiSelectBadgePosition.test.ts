import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../real-input.ts";
import { resetEditorToThreeBlocks, type BadgeState, getBadgeState }from "./multiSelectBadgeState.ts";

async function setDrawerState(drawerState: string) {
    const isClosed = await executeExpression("document.getElementById('drawer').classList.contains('closed')");
    const wantsClosed = drawerState === "closed";
    const needsToggle = wantsClosed !== isClosed;
    if (needsToggle)
        await executeExpression("document.getElementById('drawerToggle').click()");
    // await waitMilliseconds(300);
}

async function measureBadgeBeforeAndAfterScroll(drawerState: string) {
    await resetEditorToThreeBlocks();
    await setDrawerState(drawerState);
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    const before = await getBadgeState();
    await executeExpression("(() => { const output = document.getElementById('output'); output.scrollTop += 150; output.scrollLeft += 150; })()");
    // await waitMilliseconds(200);
    const after = await getBadgeState();
    console.log(`MEASURED drawer ${drawerState}: ${JSON.stringify({ before, after })}`);
    return { before, after };
}

function assertBadgeStartsInUpperLeftCorner(before: BadgeState) {
    const isLeftInCorner = before.offsetLeft >= 0 && before.offsetLeft <= 24;
    const isTopInCorner = before.offsetTop >= 0 && before.offsetTop <= 24;
    assert.ok(isLeftInCorner, `offsetLeft ${before.offsetLeft}px`);
    assert.ok(isTopInCorner, `offsetTop ${before.offsetTop}px`);
}

async function assertBadgeSitsInUpperLeftCornerAndStaysWhileDiagramScrolls(drawerState: string) {
    const { before, after } = await measureBadgeBeforeAndAfterScroll(drawerState);
    assertBadgeStartsInUpperLeftCorner(before);
    assert.ok(after.scrollTop > before.scrollTop, `scrollTop ${before.scrollTop} -> ${after.scrollTop}`);
    assert.equal(after.offsetLeft, before.offsetLeft);
    assert.equal(after.offsetTop, before.offsetTop);
}

async function readPageZIndexes(): Promise<{ badge: number; highestOther: number; named: Record<string, number> }> {
    // const zIndexes = JSON.parse(await executeExpression(`JSON.stringify((() => {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const read = (element) => Number.parseInt(getComputedStyle(element).zIndex, 10);
        const others = [...document.querySelectorAll('body *')].filter((element) => element.id !== 'multiSelectBadge' && !Number.isNaN(read(element)));
        const highestOther = Math.max(...others.map(read));
        const named = Object.fromEntries(['nodeInspector', 'viewportMenu', 'fileMenuItems', 'classPickerList'].map((id) => [id, read(document.getElementById(id))]));
        return { badge: read(document.getElementById('multiSelectBadge')), highestOther, named };
    })())`));
}

async function assertBadgeHasTheHighestZIndexOnThePage() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    const zIndexes = await readPageZIndexes();
    console.log(`MEASURED z-index: ${JSON.stringify(zIndexes)}`);
    assert.ok(zIndexes.badge > zIndexes.highestOther, `badge ${zIndexes.badge}, highest other ${zIndexes.highestOther}`);
    assert.ok(zIndexes.badge > zIndexes.named.viewportMenu);
}

function registerBadgePositionTests() {
    for (const drawerState of ["open", "closed"]) {
        const testName = `test_badge_sits_in_the_upper_left_corner_of_the_diagram_viewer_and_stays_while_the_diagram_scrolls_with_the_drawer_${drawerState}`;
        test(testName, assertBadgeSitsInUpperLeftCornerAndStaysWhileDiagramScrolls.bind(null, drawerState));
    }
}

function registerMultiSelectBadgePositionTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    registerBadgePositionTests();
    test("test_badge_has_the_highest_z_index_on_the_page", assertBadgeHasTheHighestZIndexOnThePage);
}

describe("multi select badge position", registerMultiSelectBadgePositionTests);
