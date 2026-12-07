import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { computeExpectedDrawnText, getNodeTextFieldText } from "../../../source/model/blockText.ts";
import { buildDiagram, buildLabel, generateRandomTexts, getRandomTextSettings, type RandomText } from "./randomNodeTextHelpers.ts";

interface Difference extends RandomText {
    problem: string;
}

function compareText(text: RandomText, main: string | null, phone: string | null) {
    const label = buildLabel(text.typed);
    const expected = computeExpectedDrawnText(label);
    const problems: string[] = [];
    const fieldText = getNodeTextFieldText(label);
    if (fieldText !== text.typed)
        problems.push(`field ${JSON.stringify(fieldText)}`);
    if (main !== expected)
        problems.push(`main ${JSON.stringify(main)}`);
    if (phone !== expected)
        problems.push(`phone ${JSON.stringify(phone)}`);
    return problems.join(", ");
}

function buildReadDrawnTextsExpression(texts: RandomText[]) {
    const blockIds: string[] = [];
    for (const text of texts)
        blockIds.push("B_" + text.index);
    return `${JSON.stringify(blockIds)}.map((id) => {
        const mainBlock = document.querySelector('#diagram g.node[id*="flowchart-' + id + '-"]');
        const phoneBlock = document.querySelector('#phoneDiagram [data-node-id="' + id + '"]');
        return [mainBlock ? readMainDrawnText(mainBlock) : null, phoneBlock ? readPhoneDrawnText(phoneBlock) : null];
    })`;
}

function listDifferencesInShownTexts(texts: RandomText[], shown: [string | null, string | null][]) {
    const differences: Difference[] = [];
    for (const [place, text] of texts.entries()) {
        const problem = compareText(text, shown[place][0], shown[place][1]);
        if (problem)
            differences.push({ ...text, problem });
    }
    return differences;
}

async function listDifferencesOfRefusedDiagram(texts: RandomText[], error: string): Promise<Difference[]> {
    if (texts.length === 1)
        return [{ ...texts[0], problem: error }];
    const half = Math.ceil(texts.length / 2);
    const firstDifferences = await listDifferences(texts.slice(0, half));
    return firstDifferences.concat(await listDifferences(texts.slice(half)));
}

// A diagram that the editor refuses is cut in two, until the refused text stands alone.
async function listDifferences(texts: RandomText[]): Promise<Difference[]> {
    await resetEditorFixture();
    await setEditorSource(buildDiagram(texts));
    const error = await executeExpression<string>("document.getElementById('error').textContent");
    if (error)
        return listDifferencesOfRefusedDiagram(texts, error);
    const shown = await executeExpression<[string | null, string | null][]>(buildReadDrawnTextsExpression(texts));
    return listDifferencesInShownTexts(texts, shown);
}

function formatDifferenceReport(differences: Difference[]) {
    const reportLines: string[] = [];
    for (const difference of differences)
        reportLines.push(`text ${difference.index}: typed ${JSON.stringify(difference.typed)}, ${difference.problem}`);
    return reportLines.join("\n");
}

async function assertBothViewsShowRandomTextsAsTyped() {
    const { seed, textCount, blocksPerDiagram } = getRandomTextSettings();
    console.log(`Random Node text seed: ${seed}`);
    const texts = generateRandomTexts(seed);
    const differences: Difference[] = [];
    for (let start = 0; start < texts.length; start += blocksPerDiagram)
        differences.push(...await listDifferences(texts.slice(start, start + blocksPerDiagram)));
    const report = formatDifferenceReport(differences);
    assert.equal(differences.length, 0, `seed ${seed}, ${differences.length} of ${textCount} texts differ:\n${report}`);
}

function registerRandomNodeTextTests() {
    const { seed, textCount } = getRandomTextSettings();
    registerBrowserHooks(import.meta.url, openEditorDrawer);
    test(`test_both_views_show_${textCount}_random_texts_of_seed_${seed}_as_typed`, assertBothViewsShowRandomTextsAsTyped);
}

describe("random node text", registerRandomNodeTextTests);
