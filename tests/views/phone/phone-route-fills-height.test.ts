import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeAndWaitForRender, executeExpression, send } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture } from "../../editor-helpers.ts";

// The blank space allowed above the first block: the margin of one block, doubled.
function getLargestGapAboveFirstBlock(): number {
    return 20;
}

function buildDiagramWithBlocksBeforeFirstQuestion(blockCount: number) {
    const lines = ["flowchart TD"];
    for (let i = 1; i <= blockCount; i++)
        lines.push(`  B_STEP_${i}["Step ${i}: read the whole task one more time and underline each word that names a change."]`);
    lines.push('  Q_ASK{"Is there a phrase that you do not understand?"}', '  Q_CHOICE_ASK_YES["Yes"]', '  Q_CHOICE_ASK_NO["No"]');
    for (let i = 1; i < blockCount; i++)
        lines.push(`  B_STEP_${i} --> B_STEP_${i + 1}`);
    lines.push(`  B_STEP_${blockCount} --> Q_ASK`, "  Q_ASK --> Q_CHOICE_ASK_YES", "  Q_ASK --> Q_CHOICE_ASK_NO");
    return lines.join("\n");
}

interface PhoneMeasure {
    gapAboveFirstBlock: number;
    areaHeight: number;
    historyHeight: number;
    footerHeight: number;
    footerScrollTop: number;
    footerScrollHeight: number;
    choiceBottom: number;
    areaBottom: number;
    historyBlockCount: number;
    footerBlockCount: number;
    footerQuestionCount: number;
    footerClientHeight: number;
}

function getPhoneMeasureSetupScript(): string {
    return `
        const rect = (id) => document.getElementById(id).getBoundingClientRect();
        const phone = rect('phoneDiagram');
        const areaTop = rect('phoneTopBar').bottom;
        const x = phone.left + phone.width / 2;
        let y = areaTop + 1;
        while (y < phone.bottom && !document.elementFromPoint(x, y)?.closest('#phoneDiagram [data-node-id]'))
            y++;
        const footer = document.getElementById('phoneFooter');`;
}

function getPhoneMeasureResultScript(): string {
    return `
        return {
            gapAboveFirstBlock: Math.round(y - areaTop), areaHeight: Math.round(phone.bottom - areaTop),
            historyHeight: Math.round(rect('phoneHistory').height), footerHeight: Math.round(rect('phoneFooter').height),
            footerScrollTop: Math.round(footer.scrollTop), footerScrollHeight: footer.scrollHeight,
            choiceBottom: Math.round(footer.querySelector('.phone-choice').getBoundingClientRect().bottom), areaBottom: Math.round(phone.bottom),
            historyBlockCount: document.querySelectorAll('#phoneHistory .phone-block').length,
            footerBlockCount: footer.querySelectorAll('.phone-block').length,
            footerQuestionCount: footer.querySelectorAll('[data-active-question]').length,
            footerClientHeight: footer.clientHeight,
        };`;
}

async function openDiagramWithBlocksBeforeFirstQuestion(blockCount: number): Promise<void> {
    const diagramText = buildDiagramWithBlocksBeforeFirstQuestion(blockCount);
    await executeExpression(`renderOpenedFile('/tmp/phone-route-height.mmd', ${JSON.stringify(diagramText)})`);
}

async function loadWithNoChoiceClick(blockCount: number): Promise<PhoneMeasure> {
    await send("Emulation.setDeviceMetricsOverride", { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
    await resetEditorFixture();
    await executeAndWaitForRender(openDiagramWithBlocksBeforeFirstQuestion.bind(null, blockCount));
    const measured = await executeExpression<PhoneMeasure>(`(() => {${getPhoneMeasureSetupScript()}${getPhoneMeasureResultScript()}
    })()`);
    console.log(`MEASURED ${blockCount} blocks: ${JSON.stringify(measured)}`);
    return measured;
}

async function test_assertRouteStartsAtTopOfPhoneView(blockCount: number): Promise<void> {
    const measured = await loadWithNoChoiceClick(blockCount);
    assert.ok(measured.gapAboveFirstBlock <= getLargestGapAboveFirstBlock(), JSON.stringify(measured));
    assert.ok(measured.choiceBottom <= measured.areaBottom, JSON.stringify(measured));
}

async function test_assertTopPartHoldsEveryBlockBeforeFirstQuestion(blockCount: number): Promise<void> {
    const measured = await loadWithNoChoiceClick(blockCount);
    assert.equal(measured.historyBlockCount, blockCount, JSON.stringify(measured));
}

async function test_assertBottomPartHoldsOnlyFirstQuestionAndChoices(blockCount: number): Promise<void> {
    const measured = await loadWithNoChoiceClick(blockCount);
    assert.equal(measured.footerBlockCount, 0, JSON.stringify(measured));
    assert.equal(measured.footerQuestionCount, 1, JSON.stringify(measured));
}

async function test_assertBottomPartIsAsTallAsContentAndTopPartHasTheRest(blockCount: number): Promise<void> {
    const measured = await loadWithNoChoiceClick(blockCount);
    assert.equal(measured.footerScrollHeight, measured.footerClientHeight, JSON.stringify(measured));
    assert.ok(Math.abs(measured.historyHeight + measured.footerHeight - measured.areaHeight) <= 1, JSON.stringify(measured));
}

function main(): void {
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    for (const blockCount of [2, 10]) {
        test(`test_with_${blockCount}_blocks_before_the_first_question_the_route_starts_at_the_top_of_the_phone_view`, test_assertRouteStartsAtTopOfPhoneView.bind(null, blockCount));
        test(`test_with_${blockCount}_blocks_the_top_part_holds_every_block_before_the_first_question`, test_assertTopPartHoldsEveryBlockBeforeFirstQuestion.bind(null, blockCount));
        test(`test_with_${blockCount}_blocks_the_bottom_part_holds_only_the_first_question_and_its_choices`, test_assertBottomPartHoldsOnlyFirstQuestionAndChoices.bind(null, blockCount));
        test(`test_with_${blockCount}_blocks_the_bottom_part_is_as_tall_as_its_content_and_the_top_part_has_the_rest`, test_assertBottomPartIsAsTallAsContentAndTopPartHasTheRest.bind(null, blockCount));
    }
}

if (import.meta.main) {
    main();
}
