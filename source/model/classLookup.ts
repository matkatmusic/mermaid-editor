import { getClassLinePattern, isCommented, parseClassDefs } from './classLines.ts';

export function findClassDef(source: string, name: string) {
    for (const def of parseClassDefs(source)) {
        const isNamedClass = def.name === name;
        if (isNamedClass)
            return def;
    }
    return undefined;
}

// A node's class is the last `class` line (in source order) that lists its id.
export function findClassOfNode(source: string, nodeId: string): string | null {
    for (const line of source.split('\n').reverse()) {
        const isLineCommented = isCommented(line);
        if (isLineCommented)
            continue;
        const match = line.match(getClassLinePattern());
        if (!match)
            continue;
        const ids = match[2].split(',');
        const listsNode = ids.includes(nodeId);
        if (listsNode)
            return match[3];
    }
    return null;
}

// null when the node has no class, or its class's classDef was deleted (commented out).
export function findClassStyleOfNode(source: string, nodeId: string): { name: string; fill: string; stroke: string } | null {
    const name = findClassOfNode(source, nodeId);
    if (!name)
        return null;
    const def = findClassDef(source, name);
    if (!def)
        return null;
    return { name, fill: def.fill, stroke: def.stroke };
}
