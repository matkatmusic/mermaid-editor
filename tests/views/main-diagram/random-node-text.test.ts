import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { computeExpectedDrawnText, getNodeTextFieldText } from "../../../source/model/block-text.ts";
import { encodeLabelLineBreaks, encodeLabelQuotes } from "../../../source/model/editor-label-text.ts";

function getRandomTextSettings() {
    return {
        seed: 180,
        textCount: 300,
        blocksPerDiagram: 50,
        longestTextInPieces: 16,
        riskyPieces: getRiskyPieces(),
    };
}

function getRiskyPieces() {
    return [
        ";", "#", "&", "<", ">", '"', "'", "`", ":", "%", "|", "(", ")", "[", "]", "{", "}", " ", "  ", "\n", "\\", "/", "-", "=", ".", "*", "_", "~", "$", "!", "@", "^", "+", ",", "?",
        "n", "a", "x", "1", "br", "quot", "amp", "96", "35", "#fff;", "#quot;", "&amp;", "<br/>", "<b>", "</b>", "\\n", "```", "```\n", "-->", "%%", ":#", "style ", "classDef ", "click ", "subgraph ", "end", "**", "__", "$$", "fa:fa-car", "é", "漢", "🚀",
    ];
}

interface RandomText {
    index: number;
    typed: string;
}

interface Difference extends RandomText {
    problem: string;
}

// The same numbers come from the same seed, so a failure can be repeated (mulberry32).
function createRandomNumbers(seed: number) {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
}

function generateRandomTexts(seed: number) {
    const { textCount, longestTextInPieces, riskyPieces } = getRandomTextSettings();
    const nextNumber = createRandomNumbers(seed);
    const texts: RandomText[] = [];
    for (let index = 0; index < textCount; index++) {
        const pieceCount = 1 + Math.floor(nextNumber() * longestTextInPieces);
        let typed = "";
        for (let place = 0; place < pieceCount; place++)
            typed += riskyPieces[Math.floor(nextNumber() * riskyPieces.length)];
        texts.push({ index, typed });
    }
    return texts;
}

// The label that the Node text field writes for the typed text.
function buildLabel(typed: string) {
    return encodeLabelLineBreaks(encodeLabelQuotes(typed));
}

// One chain of blocks, so the phone view shows each of them. Each third block has a level.
function buildDiagram(texts: RandomText[]) {
    const lines = ["flowchart TD"];
    for (const text of texts) {
        if (text.index % 3 === 0)
            lines.push(`  %% ==props==: {"blockId":"B_${text.index}","level":2}`);
        lines.push(`  B_${text.index}["${buildLabel(text.typed)}"]`);
    }
    for (let place = 1; place < texts.length; place++)
        lines.push(`  B_${texts[place - 1].index} --> B_${texts[place].index}`);
    return lines.join("\n");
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
