import { encodeLabelLineBreaks, encodeLabelQuotes } from "../../../source/model/editorLabelText.ts";

export function getRandomTextSettings() {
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

export interface RandomText {
    index: number;
    typed: string;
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

export function generateRandomTexts(seed: number) {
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
export function buildLabel(typed: string) {
    return encodeLabelLineBreaks(encodeLabelQuotes(typed));
}

// One chain of blocks, so the phone view shows each of them. Each third block has a level.
export function buildDiagram(texts: RandomText[]) {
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
