// Two fence lines of three backticks wrap one code block; label.split(pattern) gives text and code pieces.
function getLabelLineBreak() {
    return String.raw`(?:<br\s*\/?>|\\n)`;
}
export function getFencedCodeBlockPattern() {
    return new RegExp('(?:^|' + getLabelLineBreak() + ')```' + getLabelLineBreak() + '([\\s\\S]*?)' + getLabelLineBreak() + '```(?:' + getLabelLineBreak() + '|$)', 'gi');
}
export function getCodeLineBreakPattern() {
    return new RegExp(getLabelLineBreak(), 'i');
}
export function getCodeBlockStyle() {
    return 'display:block;text-align:left;white-space:pre';
}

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
    // And #60; as a less than sign.
    const withLiteralNumberSigns = withBackticks.replace(/#(?!quot;|35;|92;|60;)(?=\w+;)/g, '#35;');
    // Mermaid reads "&", "<" and ">" as HTML, so they are coded. Only a line break tag stays.
    const withLiteralTags = withLiteralNumberSigns.replace(/<br\s*\/?>|[&<>]/gi, replaceLiteralTagWithCode);
    const withCodeBlocks = withLiteralTags.replace(getFencedCodeBlockPattern(), replaceFencedBlockWithCodeTag);
    const withCodeTags = withCodeBlocks.replace(/`([^`]+)`/g, '<code>$1</code>');
    // Mermaid reads the codes first, then a backslash and "n" as a line break: an empty span keeps the two apart.
    // And "%%{" as the start of a setting line, which it cuts out of the diagram.
    const withPartsApart = withCodeTags.replace(/#92;(?=n)|:(?=fa-)|\$(?=\$)|%(?=%\{)/g, '$&<span></span>');
    return '"' + withPartsApart.replace(/`/g, '#96;') + '"';
}

// Mermaid sizes nodes before the page can change their text, so code tags go into the render source only.
export function buildSourceWithCodeTags(source: string) {
    // The first alternative takes a whole comment line, so the JSON of a props line stays as it is.
    // A click line holds a web address and no block text.
    return buildSourceWithEmptyTextsNamed(source).replace(/^[ \t]*(?:%%|click ).*$|"[^"\n]*"/gm, replaceQuotedTextWithCodeTags);
}

// Mermaid cuts the last ";" of a "style" or "classDef" line, so a label line needs a spare ";".
export function buildSourceWithSpareSemicolons(source: string) {
    const withClassDefSpares = source.replace(/^(?![ \t]*(?:classDef|style) ).*classDef.*:\S*#.*;/gm, '$&;');
    return withClassDefSpares.replace(/^(?![ \t]*(?:classDef|style) ).*style.*:\S*#.*;/gm, '$&;');
}

// Retired by task 76: this ran after Mermaid had sized the node, so the wider fixed-width text overflowed the box.
