// A hyphen joins id characters only between two of them, so "a-->b" ends the id.
export function getIdPattern() {
    return '[A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)*';
}

export function parseSubgraphLine(line: string) {
    // Only "subgraph id" and "subgraph id [title]" give an id.
    const subgraphLinePattern = new RegExp(`^\\s*subgraph\\s+(${getIdPattern()})\\s*(?:\\[(.*)\\])?\\s*;?\\s*$`);
    const match = line.match(subgraphLinePattern);
    if (!match)
        return undefined;
    return { id: match[1], title: match[2] };
}

export function listSubgraphIds(lines: string[]) {
    const subgraphIds = new Set<string>();
    for (const line of lines) {
        // const match = line.match(/^\s*subgraph\s+([A-Za-z0-9_]+)/);
        // if (match)
        //     subgraphIds.add(match[1]);
        const subgraphLine = parseSubgraphLine(line);
        if (subgraphLine)
            subgraphIds.add(subgraphLine.id);
    }
    return subgraphIds;
}
