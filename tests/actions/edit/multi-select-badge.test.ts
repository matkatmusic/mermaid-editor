import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
// import { executeExpression, waitMilliseconds } from "../../cdp.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { dispatchMouseClickOnNode, KeyName, Modifier, dispatchKeyPress } from "../../real-input.ts";

function getThreeBlocksSource(): string {
    return 'flowchart TD\n  B_A["A"]\n  B_B["B"]\n  B_C["C"]\n  B_A --> B_B\n  B_B --> B_C';
}

async function resetEditorToThreeBlocks() {
    await resetEditorFixture();
    await setEditorSource(getThreeBlocksSource());
    // await waitMilliseconds(500);
}

// The page sends only `exists` when the badge is missing.
interface BadgeState { exists: boolean; scrollTop: number; hidden: boolean; visible: boolean; text: string; left: number; top: number; offsetLeft: number; offsetTop: number }

// async function getBadgeState() {
async function getBadgeState(): Promise<BadgeState> {
    return JSON.parse(await executeExpression(`JSON.stringify((() => {
        const badge = document.getElementById('multiSelectBadge');
        if (!badge)
            return { exists: false };
        const rect = badge.getBoundingClientRect();
        const outputRect = document.getElementById('output').getBoundingClientRect();
        return { exists: true, scrollTop: document.getElementById('output').scrollTop, hidden: badge.hidden, visible: rect.width > 0 && rect.height > 0, text: badge.textContent, left: rect.left, top: rect.top, offsetLeft: rect.left - outputRect.left, offsetTop: rect.top - outputRect.top };
    })())`));
}

async function assertBadgeShowsTheCountWhileTwoNodesAreSelected() {
    // Scenario: plain click B_A, Cmd-click B_B.
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    const badge = await getBadgeState();
    assert.equal(badge.visible, true);
    assert.equal(badge.text, "selected: 2 nodes");
}

async function assertBadgeCountFollowsAThirdSelectedNode() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    await dispatchMouseClickOnNode("B_C", Modifier.Meta);
    assert.equal((await getBadgeState()).text, "selected: 3 nodes");
}

async function assertBadgeIsHiddenWhileOneNodeIsSelected() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    const badge = await getBadgeState();
    assert.equal(badge.exists, true);
    assert.equal(badge.visible, false);
}

async function assertBadgeIsHiddenWhileNoNodeIsSelected() {
    await resetEditorToThreeBlocks();
    const badge = await getBadgeState();
    assert.equal(badge.exists, true);
    assert.equal(badge.visible, false);
}

async function assertBadgeGoesAwayWhenCmdClickLeavesOneNode() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    assert.equal((await getBadgeState()).visible, false);
}

async function assertBadgeGoesAwayOnEscape() {
    await resetEditorToThreeBlocks();
    await dispatchMouseClickOnNode("B_A");
    await dispatchMouseClickOnNode("B_B", Modifier.Meta);
    await dispatchKeyPress(KeyName.Escape);
    assert.equal((await getBadgeState()).visible, false);
}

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

function registerMultiSelectBadgeTests() {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test("test_badge_shows_the_count_while_two_nodes_are_selected", assertBadgeShowsTheCountWhileTwoNodesAreSelected);
    test("test_badge_count_follows_a_third_selected_node", assertBadgeCountFollowsAThirdSelectedNode);
    test("test_badge_is_hidden_while_one_node_is_selected", assertBadgeIsHiddenWhileOneNodeIsSelected);
    test("test_badge_is_hidden_while_no_node_is_selected", assertBadgeIsHiddenWhileNoNodeIsSelected);
    test("test_badge_goes_away_when_cmd_click_leaves_one_node", assertBadgeGoesAwayWhenCmdClickLeavesOneNode);
    test("test_badge_goes_away_on_escape", assertBadgeGoesAwayOnEscape);
    registerBadgePositionTests();
    test("test_badge_has_the_highest_z_index_on_the_page", assertBadgeHasTheHighestZIndexOnThePage);
}

describe("multi select badge", registerMultiSelectBadgeTests);
