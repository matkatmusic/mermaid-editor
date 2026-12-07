export function trimEditorQuotes(text: string) {
    return text.replace(/^"(.*)"$/, '$1');
}

// A typed quote or backtick breaks the Mermaid label, so each is stored as a Mermaid code.
export function encodeLabelQuotes(text: string) {
    // return text.replace(/"/g, '#quot;').replace(/`/g, '#96;');
    // A typed "#" that starts one of the label codes is stored as #35;, so the code name comes back as typed.
    // const withLiteralCodeNames = text.replace(/#(?=(?:quot|96|35);)/g, '#35;');
    // return withLiteralCodeNames.replace(/"/g, '#quot;').replace(/`/g, '#96;');
    // const withLiteralCodeNames = text.replace(/#(?=(?:quot|96|35|92);)/g, '#35;');
    const withLiteralCodeNames = text.replace(/#(?=(?:quot|96|35|92|60);)/g, '#35;');
    // A typed backslash before an "n" would read back as a line break.
    const withLiteralBackslashes = withLiteralCodeNames.replace(/\\(?=n)/g, '#92;');
    // And so would a typed line break tag.
    const withLiteralBreakTags = withLiteralBackslashes.replace(/<(?=br\s*\/?>)/gi, '#60;');
    // return withLiteralBackslashes.replace(/"/g, '#quot;').replace(/`/g, '#96;');
    return withLiteralBreakTags.replace(/"/g, '#quot;').replace(/`/g, '#96;');
}

// const LABEL_CODE_CHARACTERS: Record<string, string> = { quot: '"', '96': '`', '35': '#', '92': '\\' };
function getLabelCodeCharacters(): Record<string, string> {
    return { quot: '"', '96': '`', '35': '#', '92': '\\', '60': '<' };
}

function decodeLabelCode(_code: string, codeName: string) {
    return getLabelCodeCharacters()[codeName];
}

// Decode the line breaks first: a decoded backslash before an "n" is not one.
export function decodeLabelQuotes(label: string) {
    // return label.replace(/#quot;/g, '"').replace(/#96;/g, '`');
    // return label.replace(/#quot;/g, '"').replace(/#96;/g, '`').replace(/#35;/g, '#');
    // One pass: the text that a code uncovers is not a code.
    // return label.replace(/#(quot|96|35|92);/g, (_code, codeName: string) => LABEL_CODE_CHARACTERS[codeName]);
    return label.replace(/#(quot|96|35|92|60);/g, decodeLabelCode);
}

// A typed line break is stored as <br/>, or as \n when the previous label used only \n.
export function encodeLabelLineBreaks(text: string, previousLabel = '') {
    const breakTagPattern = /<br\s*\/?>/i;
    const previousLabelHasBreakTag = breakTagPattern.test(previousLabel);
    const usesBackslashN = previousLabel.includes('\\n') && !previousLabelHasBreakTag;
    return text.replace(/\n/g, usesBackslashN ? '\\n' : '<br/>');
}

// Reads <br>, <br/>, <br /> in any case, and a literal \n, as line breaks.
export function decodeLabelLineBreaks(label: string) {
    return label.replace(/<br\s*\/?>/gi, '\n').replace(/\\n/g, '\n');
}

// For one-line lists: a quote shows as a quote and every line break shows as a space.
export function getOneLineLabel(label: string) {
    // return decodeLabelQuotes(label).replace(/<br\s*\/?>/gi, ' ').replace(/\\n/g, ' ');
    return decodeLabelQuotes(label.replace(/<br\s*\/?>/gi, ' ').replace(/\\n/g, ' '));
}
