import { buildSourceWithNodeProps } from './nodeProps.ts';
import type { NodeSize } from './nodeSize.ts';

function getSizeLinePattern() {
    return /^%% ==size==: ([A-Za-z0-9_]+) (\d+) (\d+)$/;
}

export function parseSizeLine(line: string): NodeSize | null {
    const match = line.trim().match(getSizeLinePattern());
    if (!match)
        return null;
    return { id: match[1], width: Number(match[2]), height: Number(match[3]) };
}


export function buildSourceWithoutNodeSize(source: string, id: string) {
    return buildSourceWithNodeProps(source, id, { width: undefined, height: undefined });
}

// The one function that sets a node's size; the drag resize of tasks 89 and 90 calls it too.
export function buildSourceWithNodeSize(source: string, id: string, width: number, height: number) {
    return buildSourceWithNodeProps(source, id, { width, height });
}
