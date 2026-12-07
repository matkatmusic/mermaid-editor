import { buildSourceWithNodeProps } from './nodeProps.ts';
import type { NodeSize } from './node-size.ts';

function getSizeLinePattern() {
    return /^%% ==size==: ([A-Za-z0-9_]+) (\d+) (\d+)$/;
}

export function parseSizeLine(line: string): NodeSize | null {
    const match = line.trim().match(getSizeLinePattern());
    if (!match)
        return null;
    return { id: match[1], width: Number(match[2]), height: Number(match[3]) };
}

// export function buildSizeLine(id: string, width: number, height: number) {
//     return `${SIZE_PREFIX} ${id} ${width} ${height}`;
// }

export function buildSourceWithoutNodeSize(source: string, id: string) {
    // const keptLines: string[] = [];
    // for (const line of source.split('\n')) {
    //     const size = parseSizeLine(line);
    //     const isOldLineOfNode = size?.id === id;
    //     if (!isOldLineOfNode)
    //         keptLines.push(line);
    // }
    // return keptLines.join('\n');
    return buildSourceWithNodeProps(source, id, { width: undefined, height: undefined });
}

// The one function that sets a node's size; the drag resize of tasks 89 and 90 calls it too.
export function buildSourceWithNodeSize(source: string, id: string, width: number, height: number) {
    // const body = buildSourceWithoutNodeSize(source, id).replace(/\s+$/, '');
    // return `${body}\n${buildSizeLine(id, width, height)}`;
    return buildSourceWithNodeProps(source, id, { width, height });
}
