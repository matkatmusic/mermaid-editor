import type { EditorGraph } from '../../model/editor-types.ts';
import { decodeLabelQuotes } from '../../model/editorLabelText.ts';
import { getCodeBlockStyle, getCodeLineBreakPattern, getFencedCodeBlockPattern } from '../../model/labelCode.ts';

export function encodeHtml(text: string) {
    const withAmp = text.replace(/&/g, '&amp;');
    const withLt = withAmp.replace(/</g, '&lt;');
    const withGt = withLt.replace(/>/g, '&gt;');
    const withQuote = withGt.replace(/"/g, '&quot;');
    // return withQuote.replace(/&lt;br\s*\/?&gt;/gi, '<br>');
    return withQuote;
}

// A stored line break splits the text first; the codes of each line are read after it.
function buildLinesHtml(storedText: string) {
    const lines = storedText.split(getCodeLineBreakPattern());
    const encodedLines: string[] = [];
    for (const line of lines) {
        const decodedLine = decodeLabelQuotes(line);
        encodedLines.push(encodeHtml(decodedLine));
    }
    return encodedLines.join('<br>');
}

// The fences of a code block need their backticks; the other codes are read line by line.
function getLabelOf(id: string, graph: EditorGraph) {
    // return decodeLabelQuotes(graph.nodes.get(id)?.label ?? id);
    // return (graph.nodes.get(id)?.label ?? id).replace(/#96;/g, '`');
    // An empty text shows the block name.
    return (graph.nodes.get(id)?.label || id).replace(/#96;/g, '`');
}

// Single backticks show a code span. Fences of three backticks show a left-justified code block.
export function getLabelHtml(id: string, graph: EditorGraph) {
    return getTextHtml(getLabelOf(id, graph));
}

// The one drawing rule for the stored text of a block or of a note.
export function getTextHtml(storedText: string) {
    // const pieces = getLabelOf(id, graph).split(FENCED_CODE_BLOCK_PATTERN);
    const pieces = storedText.split(getFencedCodeBlockPattern());
    const htmlPieces: string[] = [];
    for (const [index, piece] of pieces.entries()) {
        const isCodeBlock = index % 2 === 1;
        if (isCodeBlock) {
            // const codeLines = piece.split(CODE_LINE_BREAK_PATTERN).map(encodeHtml);
            // htmlPieces.push(`<code class="phone-code-block" style="${CODE_BLOCK_STYLE}">${codeLines.join('<br>')}</code>`);
            htmlPieces.push(`<code class="phone-code-block" style="${getCodeBlockStyle()}">${buildLinesHtml(piece)}</code>`);
            continue;
        }
        // htmlPieces.push(encodeHtml(piece).replace(/\\n/g, '<br>').replace(/`([^`]+)`/g, '<code>$1</code>'));
        htmlPieces.push(buildLinesHtml(piece).replace(/`([^`]+)`/g, '<code>$1</code>'));
    }
    return htmlPieces.join('');
}

// The node name and its copy button, at the top left of a block.
export function buildNodeNameHtml(nodeId: string) {
    const name = encodeHtml(nodeId);
    return `<div class="phone-node-name"><div class="phone-node-id">${name}</div><button type="button" class="phone-copy-name" data-copy-name="${name}" aria-label="Copy the node name">📋</button></div>`;
}
