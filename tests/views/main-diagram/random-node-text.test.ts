import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../../browser-harness.ts";
import { executeExpression } from "../../cdp.ts";
import { openEditorDrawer, resetEditorFixture, setEditorSource } from "../../editor-helpers.ts";
import { computeExpectedDrawnText, getNodeTextFieldText } from "../../../source/model/block-text.ts";
import { encodeLabelLineBreaks, encodeLabelQuotes } from "../../../source/model/editor-parse.ts";

registerBrowserHooks(import.meta.url, openEditorDrawer);

const SEED = 180;
const TEXT_COUNT = 300;
const BLOCKS_PER_DIAGRAM = 50;
const LONGEST_TEXT_IN_PIECES = 16;
const RISKY_PIECES = [
    ";", "#", "&", "<", ">", '"', "'", "`", ":", "%", "|", "(", ")", "[", "]", "{", "}", " ", "  ", "\n", "\\", "/", "-", "=", ".", "*", "_", "~", "$", "!", "@", "^", "+", ",", "?",
    "n", "a", "x", "1", "br", "quot", "amp", "96", "35", "#fff;", "#quot;", "&amp;", "<br/>", "<b>", "</b>", "\\n", "```", "```\n", "-->", "%%", ":#", "style ", "classDef ", "click ", "subgraph ", "end", "**", "__", "$$", "fa:fa-car", "é", "漢", "🚀",
];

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
    const nextNumber = createRandomNumbers(seed);
    const texts: RandomText[] = [];
    for (let index = 0; index < TEXT_COUNT; index++) {
        const pieceCount = 1 + Math.floor(nextNumber() * LONGEST_TEXT_IN_PIECES);
        let typed = "";
        for (let place = 0; place < pieceCount; place++)
            typed += RISKY_PIECES[Math.floor(nextNumber() * RISKY_PIECES.length)];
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
    if (getNodeTextFieldText(label) !== text.typed)
        problems.push(`field ${JSON.stringify(getNodeTextFieldText(label))}`);
    if (main !== expected)
        problems.push(`main ${JSON.stringify(main)}`);
    if (phone !== expected)
        problems.push(`phone ${JSON.stringify(phone)}`);
    return problems.join(", ");
}

// A diagram that the editor refuses is cut in two, until the refused text stands alone.
async function listDifferences(texts: RandomText[]): Promise<Difference[]> {
    await resetEditorFixture();
    await setEditorSource(buildDiagram(texts));
    const error = await executeExpression<string>("document.getElementById('error').textContent");
    if (error) {
        if (texts.length === 1)
            return [{ ...texts[0], problem: error }];
        const half = Math.ceil(texts.length / 2);
        const firstDifferences = await listDifferences(texts.slice(0, half));
        return firstDifferences.concat(await listDifferences(texts.slice(half)));
    }
    const shown = await executeExpression<[string | null, string | null][]>(`${JSON.stringify(texts.map((text) => "B_" + text.index))}.map((id) => {
        const mainBlock = document.querySelector('#diagram g.node[id*="flowchart-' + id + '-"]');
        const phoneBlock = document.querySelector('#phoneDiagram [data-node-id="' + id + '"]');
        return [mainBlock ? readMainDrawnText(mainBlock) : null, phoneBlock ? readPhoneDrawnText(phoneBlock) : null];
    })`);
    const differences: Difference[] = [];
    for (const [place, text] of texts.entries()) {
        const problem = compareText(text, shown[place][0], shown[place][1]);
        if (problem)
            differences.push({ ...text, problem });
    }
    return differences;
}

test(`test_both_views_show_${TEXT_COUNT}_random_texts_of_seed_${SEED}_as_typed`, async () => {
    console.log(`Random Node text seed: ${SEED}`);
    const texts = generateRandomTexts(SEED);
    const differences: Difference[] = [];
    for (let start = 0; start < texts.length; start += BLOCKS_PER_DIAGRAM)
        differences.push(...await listDifferences(texts.slice(start, start + BLOCKS_PER_DIAGRAM)));
    const report = differences.map((difference) => `text ${difference.index}: typed ${JSON.stringify(difference.typed)}, ${difference.problem}`).join("\n");
    assert.equal(differences.length, 0, `seed ${SEED}, ${differences.length} of ${TEXT_COUNT} texts differ:\n${report}`);
});
