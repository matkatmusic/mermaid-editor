// Two fence lines of three backticks wrap one code block; label.split(pattern) gives text and code pieces.
// const LABEL_LINE_BREAK = String.raw`(?:<br\s*\/?>|\\n)`;
function getLabelLineBreak() {
    return String.raw`(?:<br\s*\/?>|\\n)`;
}
// export const FENCED_CODE_BLOCK_PATTERN = new RegExp('(?:^|' + getLabelLineBreak() + ')```' + getLabelLineBreak() + '([\\s\\S]*?)' + getLabelLineBreak() + '```(?:' + getLabelLineBreak() + '|$)', 'gi');
// export const CODE_LINE_BREAK_PATTERN = new RegExp(getLabelLineBreak(), 'i');
// export const CODE_BLOCK_STYLE = 'display:block;text-align:left;white-space:pre';
export function getFencedCodeBlockPattern() {
    return new RegExp('(?:^|' + getLabelLineBreak() + ')```' + getLabelLineBreak() + '([\\s\\S]*?)' + getLabelLineBreak() + '```(?:' + getLabelLineBreak() + '|$)', 'gi');
}
export function getCodeLineBreakPattern() {
    return new RegExp(getLabelLineBreak(), 'i');
}
export function getCodeBlockStyle() {
    return 'display:block;text-align:left;white-space:pre';
}

// const HTML_CHARACTER_CODES: Record<string, string> = { '&': '#amp;', '<': '#lt;', '>': '#gt;' };
function replaceLiteralTagWithCode(found: string) {
    const htmlCharacterCodes: Record<string, string> = { '&': '#amp;', '<': '#lt;', '>': '#gt;' };
    return htmlCharacterCodes[found] ?? found;
}

function replaceFencedBlockWithCodeTag(_block: string, codeText: string) {
    const codeLines = codeText.split(getCodeLineBreakPattern());
    const escapedCodeLines: string[] = [];
    for (const codeLine of codeLines)
        escapedCodeLines.push(codeLine.replace(/`/g, '#96;'));
    return `<code style='${getCodeBlockStyle()}'>${escapedCodeLines.join('<br/>')}</code>`;
}

// Mermaid cannot read an empty block text, so Mermaid gets the block name as the text.
export function buildSourceWithEmptyTextsNamed(source: string) {
    return source.replace(/^([ \t]*([A-Za-z0-9_]+)(?:\[|\{\{?|\(\[))""/gm, '$1"$2"');
}

function replaceQuotedTextWithCodeTags(quoted: string) {
    const startsWithQuote = quoted.startsWith('"');
    if (!startsWithQuote)
        return quoted;
    const withBackticks = quoted.slice(1, -1).replace(/#96;/g, '`');
    // Mermaid reads "#word;" as a code. The Node text field reads only #quot; as one, so each other "#" is drawn as typed.
    // const withLiteralNumberSigns = withBackticks.replace(/#(?!quot;)(?=\w+;)/g, '#35;');
    // The field also reads #35; as "#".
    // const withLiteralNumberSigns = withBackticks.replace(/#(?!quot;|35;)(?=\w+;)/g, '#35;');
    // And #92; as a backslash.
    // const withLiteralNumberSigns = withBackticks.replace(/#(?!quot;|35;|92;)(?=\w+;)/g, '#35;');
    // And #60; as a less than sign.
    const withLiteralNumberSigns = withBackticks.replace(/#(?!quot;|35;|92;|60;)(?=\w+;)/g, '#35;');
    // Mermaid reads "&", "<" and ">" as HTML, so they are coded.
    // Only a line break tag stays a tag.
    const withLiteralTags = withLiteralNumberSigns.replace(/<br\s*\/?>|[&<>]/gi, replaceLiteralTagWithCode);
    // const withCodeBlocks = withBackticks.replace(FENCED_CODE_BLOCK_PATTERN, (_block, codeText: string) => {
    // const withCodeBlocks = withLiteralNumberSigns.replace(FENCED_CODE_BLOCK_PATTERN, (_block, codeText: string) => {
    // const codeLines = codeText.split(CODE_LINE_BREAK_PATTERN).map((codeLine: string) => codeLine.replace(/&/g, '#amp;').replace(/</g, '#lt;').replace(/>/g, '#gt;').replace(/`/g, '#96;'));
    const withCodeBlocks = withLiteralTags.replace(getFencedCodeBlockPattern(), replaceFencedBlockWithCodeTag);
    // const withCodeTags = withCodeBlocks.replace(/`([^`]+)`/g, (_span, codeText: string) => '<code>' + codeText.replace(/&/g, '#amp;').replace(/</g, '#lt;').replace(/>/g, '#gt;') + '</code>');
    const withCodeTags = withCodeBlocks.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Mermaid reads the codes first, then a backslash and "n" as a line break: an empty span keeps the two apart.
    // const withBackslashesApart = withCodeTags.replace(/#92;(?=n)/g, '#92;<span></span>');
    // It also reads "fa:fa-car" as an icon and the text between "$$" and "$$" as a formula.
    // const withPartsApart = withCodeTags.replace(/#92;(?=n)|:(?=fa-)|\$(?=\$)/g, '$&<span></span>');
    // And "%%{" as the start of a setting line, which it cuts out of the diagram.
    const withPartsApart = withCodeTags.replace(/#92;(?=n)|:(?=fa-)|\$(?=\$)|%(?=%\{)/g, '$&<span></span>');
    // return '"' + withCodeTags.replace(/`/g, '#96;') + '"';
    // return '"' + withBackslashesApart.replace(/`/g, '#96;') + '"';
    return '"' + withPartsApart.replace(/`/g, '#96;') + '"';
}

// Mermaid sizes nodes before the page can change their text, so code tags go into the render source only.
export function buildSourceWithCodeTags(source: string) {
    // The first alternative takes a whole comment line, so the JSON of a props line stays as it is.
    // A click line holds a web address and no block text.
    // return source.replace(/^[ \t]*%%.*$|"[^"\n]*"/gm, (quoted) => {
    // return source.replace(/^[ \t]*(?:%%|click ).*$|"[^"\n]*"/gm, (quoted) => {
    return buildSourceWithEmptyTextsNamed(source).replace(/^[ \t]*(?:%%|click ).*$|"[^"\n]*"/gm, replaceQuotedTextWithCodeTags);
}

// Mermaid cuts the last ";" of a "style" or "classDef" line, so a label line needs a spare ";".
export function buildSourceWithSpareSemicolons(source: string) {
    const withClassDefSpares = source.replace(/^(?![ \t]*(?:classDef|style) ).*classDef.*:\S*#.*;/gm, '$&;');
    return withClassDefSpares.replace(/^(?![ \t]*(?:classDef|style) ).*style.*:\S*#.*;/gm, '$&;');
}

// Retired by task 76: this ran after Mermaid had sized the node, so the wider fixed-width text overflowed the box.
// export function applyCodeSpans(diagram: Element) {
//   for (const label of diagram.querySelectorAll('.nodeLabel')) {
//     const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
//     const textNodes: Text[] = [];
//     for (let current = walker.nextNode(); current; current = walker.nextNode())
//       textNodes.push(current as Text);
//     for (const textNode of textNodes) {
//       const parts = textNode.data.split(/`([^`]+)`/);
//       const hasCodeSpan = parts.length > 1;
//       if (!hasCodeSpan)
//         continue;
//       const pieces: (string | HTMLElement)[] = [];
//       for (let i = 0; i < parts.length; i++) {
//         const isCodeText = i % 2 === 1;
//         if (isCodeText) {
//           const code = document.createElement('code');
//           code.textContent = parts[i];
//           pieces.push(code);
//         }
//         else if (parts[i] !== '')
//           pieces.push(parts[i]);
//       }
//       textNode.replaceWith(...pieces);
//     }
//   }
// }
