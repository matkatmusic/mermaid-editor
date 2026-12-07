function replaceQuotedTextWithUnderscores(quotedText: string) {
    return '"' + '_'.repeat(quotedText.length - 2) + '"';
}

// A block text arrow is not a diagram arrow. The result keeps the line length.
export function replaceBlockTextsWithUnderscores(line: string) {
    return line.replace(/(?<=[\[{(])"[^"]*"/g, replaceQuotedTextWithUnderscores);
}

function splitLineAtArrows(line: string) {
    // Mermaid allows several edge segments per line (`A --> B --> C`); split them to match its render.
    // const separator = /\s--\s(?:"([^"]*)"|(.+?))\s-->\s|\s-->/g;
    // The label forms are `-- label -->` and `-->|label|`.
    const separator = /(?<!-)--\s+(?:"([^"]*)"|(.+?))\s*-->|\s*-->\s*\|(?:"([^"]*)"|([^|]*))\||\s-->/g;
    const tokens: string[] = [];
    const labels: (string | undefined)[] = [];
    let tokenStart = 0;
    const maskedLine = replaceBlockTextsWithUnderscores(line);
    // for (let match; (match = separator.exec(line));) {
    for (let match; (match = separator.exec(maskedLine));) {
        tokens.push(line.slice(tokenStart, match.index).trim());
        // labels.push(match[1] ?? match[2]?.trim());
        labels.push(match[1] ?? match[2]?.trim() ?? match[3] ?? match[4]?.trim());
        tokenStart = match.index + match[0].length;
    }
    tokens.push(line.slice(tokenStart).trim());
    return { tokens, labels };
}

function containsEmptyToken(tokens: string[]) {
    for (const token of tokens) {
        const isEmpty = !token;
        if (isEmpty)
            return true;
    }
    return false;
}

export function parseEditorEdgeLine(line: string) {
    const { tokens, labels } = splitLineAtArrows(line);
    const hasNoArrow = tokens.length === 1;
    if (hasNoArrow)
        return null;
    const hasEmptyToken = containsEmptyToken(tokens);
    if (hasEmptyToken)
        return null;
    const segments: { fromToken: string; label: string | undefined; toToken: string }[] = [];
    for (let index = 0; index < tokens.length - 1; index++)
        segments.push({ fromToken: tokens[index], label: labels[index], toToken: tokens[index + 1] });
    return segments;
}
