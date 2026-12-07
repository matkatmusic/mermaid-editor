function findNodeDeclarationLine(id: string, source: string) {
    const shapePattern = /^[\[{(]/;
    // for (const s of codeBox.value.split('\n')) {
    for (const rawLine of source.split('\n')) {
        const s = rawLine.trim();
        const startsWithId = s.startsWith(id);
        const looksLikeNode = shapePattern.test(s.slice(id.length));
        const isMatch = startsWithId && looksLikeNode;
        if (isMatch)
            return s;
    }
    return undefined;
}

// export function labelOf(id: string) {
export function getNodeLabel(id: string, source: string) {
    const line = findNodeDeclarationLine(id, source);
    if (!line)
        return id;
    const withoutId = line.slice(id.length);
    const withoutBrackets = withoutId.replace(/^[\[{(]+|[\]})]+$/g, '');
    return withoutBrackets.replace(/"/g, '');
}
