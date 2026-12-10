import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browserHarness.ts";
import { executeExpression, waitForEditorAction, waitForExpression } from "../../cdp.ts";
import { dispatchMouseClickOnNode, Modifier } from "../../realInput.ts";
import { dispatchClickOnActionMenuItemByAction, moveMouseOntoActionMenuItem, readActionMenuItemState, triggerRightClickOnNodeWithMouse } from "../../actionMenuHelpers.ts";
import { FilteredRouteViewChoice, getFilteredRouteViewSource, loadFilteredRouteViewSource, selectFilteredRouteView } from "../../filteredRouteViewHelpers.ts";
import { loadSourceIntoEditor } from "./actionMenuSourceHelpers.ts";

interface RuleCase {
    action: string;
    source: string;
    // The blocks to select, in order, for a result that breaks the rule and for a valid result.
    refusedIds: string[];
    allowedIds: string[];
}

function getRuleRefusalState() {
    return { isDisabled: true, title: "action would produce an invalid diagram: Decision --> Block. Violated Rule: A Choice block must always follow a Decision block" };
}

function getDecisionChainSource(): string {
    return [
        "flowchart TD",
        '  Q_A{"A?"}',
        '  Q_B{"B?"}',
        '  Q_CHOICE_B_Y["yes"]',
        '  B_END["End"]',
        "  Q_A --> Q_B",
        "  Q_B --> Q_CHOICE_B_Y",
        "  Q_CHOICE_B_Y --> B_END",
    ].join("\n");
}

function getSpliceSource(): string {
    return [
        "flowchart TD",
        '  Q_A{"A?"}',
        '  Q_C{"C?"}',
        '  B_M["M"]',
        "  Q_A --> Q_C",
        "  B_M --> Q_C",
    ].join("\n");
}

function getRuleCases(): RuleCase[] {
    return [
        { action: "remove", source: getDecisionChainSource(), refusedIds: ["Q_B"], allowedIds: ["B_END"] },
        { action: "insert-static-before", source: getDecisionChainSource(), refusedIds: ["Q_B"], allowedIds: ["Q_A"] },
        // The block selected second of the two without a parent goes into the middle.
        { action: "merge-node", source: getSpliceSource(), refusedIds: ["Q_A", "B_M", "Q_C"], allowedIds: ["B_M", "Q_A", "Q_C"] },
    ];
}

async function openMenuOnSelectedBlocks(source: string, ids: string[]) {
    await loadSourceIntoEditor(source);
    await dispatchMouseClickOnNode(ids[0]);
    for (const id of ids.slice(1))
        await dispatchMouseClickOnNode(id, Modifier.Meta);
    await triggerRightClickOnNodeWithMouse(ids[ids.length - 1]);
}

async function assertRefusedItemIsDisabledWithTheRuleReason(ruleCase: RuleCase) {
    await openMenuOnSelectedBlocks(ruleCase.source, ruleCase.refusedIds);
    assert.deepEqual(await readActionMenuItemState(ruleCase.action), getRuleRefusalState());
}

async function assertClickOnRefusedItemLeavesTheTextUnchanged(ruleCase: RuleCase) {
    await openMenuOnSelectedBlocks(ruleCase.source, ruleCase.refusedIds);
    const sourceBefore = await executeExpression<string>("codeBox.value");
    await dispatchClickOnActionMenuItemByAction(ruleCase.action);
    assert.equal(await executeExpression<string>("codeBox.value"), sourceBefore);
}

async function assertAllowedItemIsEnabledWithNoTitle(ruleCase: RuleCase) {
    await openMenuOnSelectedBlocks(ruleCase.source, ruleCase.allowedIds);
    assert.deepEqual(await readActionMenuItemState(ruleCase.action), { isDisabled: false, title: "" });
}

async function assertHoverOnRefusedItemThrowsNothing(ruleCase: RuleCase) {
    await openMenuOnSelectedBlocks(ruleCase.source, ruleCase.refusedIds);
    // Step: the page keeps each error that nothing catches.
    await executeExpression("window.menuErrors = []; window.addEventListener('error', (event) => window.menuErrors.push(event.message))");
    await moveMouseOntoActionMenuItem(ruleCase.action);
    await executeExpression("new Promise((resolve) => requestAnimationFrame(() => resolve(true)))");
    assert.deepEqual(await executeExpression("window.menuErrors"), []);
}

// An item that a view refuses shows its preview too.
async function assertHoverOnRefusedItemShowsThePreview() {
    // Insert Block Before leaves two drawn blocks alone, so the preview has blocks to dim.
    const ruleCase = getRuleCases()[1];
    await openMenuOnSelectedBlocks(ruleCase.source, ruleCase.refusedIds);
    await moveMouseOntoActionMenuItem(ruleCase.action);
    await waitForExpression("!document.getElementById('actionMenuPicture').hidden && document.querySelectorAll('#diagram g.node.menu-dimmed').length > 0");
}

// The first path keeps the decision Q_C, so the menu item is enabled. The next path keeps the block B_END.
async function assertConfirmOfAPathThatBreaksTheRuleLeavesTheTextUnchanged() {
    const source = [
        "flowchart TD",
        '  Q_A{"A?"}',
        '  Q_B{"B?"}',
        '  Q_CHOICE_B_Y["yes"]',
        '  Q_CHOICE_B_N["no"]',
        '  Q_C{"C?"}',
        '  B_END["End"]',
        "  Q_A --> Q_B",
        "  Q_B --> Q_CHOICE_B_Y --> Q_C",
        "  Q_B --> Q_CHOICE_B_N --> B_END",
    ].join("\n");
    await openMenuOnSelectedBlocks(source, ["Q_B"]);
    await dispatchClickOnActionMenuItemByAction("remove");
    const sourceBefore = await executeExpression<string>("codeBox.value");
    await executeExpression("document.getElementById('inspectorNotice').textContent = ''");
    await executeExpression("document.getElementById('nextRemovalPathBtn').click();document.getElementById('confirmRemoveQuestionBtn').click()");
    await waitForEditorAction();
    assert.equal(await executeExpression<string>("codeBox.value"), sourceBefore);
    assert.equal(await executeExpression("document.getElementById('inspectorNotice').textContent"), getRuleRefusalState().title);
}

async function assertViewReasonWinsOverTheRuleReason() {
    await loadFilteredRouteViewSource(getFilteredRouteViewSource());
    await selectFilteredRouteView(FilteredRouteViewChoice.OnePath);
    await triggerRightClickOnNodeWithMouse("B_END");
    assert.deepEqual(await readActionMenuItemState("add-leading-static"), { isDisabled: true, title: "Show the full diagram to make this change." });
}

function registerRuleCaseTests(ruleCase: RuleCase) {
    test(`test_the_${ruleCase.action}_item_that_breaks_the_rule_is_disabled_with_the_reason`, () => assertRefusedItemIsDisabledWithTheRuleReason(ruleCase));
    test(`test_a_click_on_the_refused_${ruleCase.action}_item_leaves_the_text_unchanged`, () => assertClickOnRefusedItemLeavesTheTextUnchanged(ruleCase));
    test(`test_the_${ruleCase.action}_item_with_a_valid_result_is_enabled_with_no_title`, () => assertAllowedItemIsEnabledWithNoTitle(ruleCase));
    test(`test_a_hover_on_the_refused_${ruleCase.action}_item_throws_nothing`, () => assertHoverOnRefusedItemThrowsNothing(ruleCase));
}

function registerActionMenuRuleRefusalTests() {
    registerBrowserHooks(import.meta.url);
    for (const ruleCase of getRuleCases())
        registerRuleCaseTests(ruleCase);
    test("test_a_hover_on_a_refused_item_shows_its_preview", assertHoverOnRefusedItemShowsThePreview);
    test("test_confirm_of_a_removal_path_that_breaks_the_rule_leaves_the_text_unchanged", assertConfirmOfAPathThatBreaksTheRuleLeavesTheTextUnchanged);
    test("test_an_item_that_the_view_refuses_keeps_the_view_reason",assertViewReasonWinsOverTheRuleReason);
}

describe("action menu rule refusal", registerActionMenuRuleRefusalTests);
