import type { Edge } from './editor-types.ts';
import { replaceBlockTextsWithUnderscores } from './editorEdgeLine.ts';

export interface ChunkContext {
    shown: Set<string>;
    siblings: string[];
    edges: Edge[];
    initiallyHidden: Set<string>;
}

export function collectInitiallyHiddenIds(shown: Set<string>, edges: Edge[]): Set<string> {
    const hiddenIds: string[] = [];
    for (const [a, b] of edges) {
        const aShown = shown.has(a);
        const bShown = shown.has(b);
        if (aShown !== bShown)
            hiddenIds.push(aShown ? b : a);
    }
    return new Set(hiddenIds);
}

function isDashedPair(a: string, b: string, context: ChunkContext): boolean {
    const isASibling = context.siblings.includes(a);
    const isBSibling = context.siblings.includes(b);
    const isAHidden = context.initiallyHidden.has(a);
    const isBHidden = context.initiallyHidden.has(b);
    return isASibling || isBSibling || isAHidden || isBHidden;
}

function existsShownPredecessor(id: string, context: ChunkContext): boolean {
    for (const [from, to] of context.edges) {
        const matchesTarget = to === id;
        const fromShown = context.shown.has(from);
        const isPredecessor = matchesTarget && fromShown;
        if (isPredecessor)
            return true;
    }
    return false;
}

function getLineId(line: string): string {
    return line.split(/[\[{(\s]/)[0];
}

function isHeaderLine(line: string): boolean {
    const isFlowchart = line.startsWith('flowchart');
    const isClassDef = line.startsWith('classDef');
    return isFlowchart || isClassDef;
}

function appendKeptClassLine(line: string, context: ChunkContext, lines: string[]) {
    const [, list, name] = line.split(' ');
    const kept: string[] = [];
    for (const id of list.split(',')) {
        const isShown = context.shown.has(id);
        const isSibling = context.siblings.includes(id);
        const keepId = isShown && !isSibling;
        if (keepId)
            kept.push(id);
    }
    if (kept.length)
        lines.push(`class ${kept.join(',')} ${name}`);
}

function appendKeptArrowPair(a: string, b: string, context: ChunkContext, lines: string[], keptPairs: Edge[]) {
    const aShown = context.shown.has(a);
    const bShown = context.shown.has(b);
    const eitherShown = aShown || bShown;
    if (!eitherShown)
        return;
    const bHasShownPredecessor = existsShownPredecessor(b, context);
    const dropForPredecessor = !aShown && bHasShownPredecessor;
    if (dropForPredecessor)
        return;
    const isDashed = isDashedPair(a, b, context);
    const arrow = isDashed ? '-.->' : '-->';
    lines.push(`${a} ${arrow} ${b}`);
    keptPairs.push([a, b]);
}

function appendKeptArrowLines(line: string, context: ChunkContext, lines: string[], keptPairs: Edge[]) {
    const chain: string[] = [];
    for (const s of line.split('-->'))
        chain.push(s.trim());
    for (let i = 0; i + 1 < chain.length; i++)
        appendKeptArrowPair(chain[i], chain[i + 1], context, lines, keptPairs);
}

export function appendChunkLines(line: string, context: ChunkContext, lines: string[], keptPairs: Edge[]) {
    const isHeader = isHeaderLine(line);
    const isClassLine = line.startsWith('class ');
    const isArrowLine = replaceBlockTextsWithUnderscores(line).includes('-->');
    const isLineShown = context.shown.has(getLineId(line));
    if (isHeader)
        lines.push(line);
    else if (isClassLine)
        appendKeptClassLine(line, context, lines);
    else if (isArrowLine)
        appendKeptArrowLines(line, context, lines, keptPairs);
    else if (isLineShown)
        lines.push(line);
}

export function appendStubLines(lines: string[], shown: Set<string>, keptPairs: Edge[]) {
    const notShown: string[] = [];
    for (const id of keptPairs.flat()) {
        const isShown = shown.has(id);
        if (!isShown)
            notShown.push(id);
    }
    const hidden = new Set(notShown);
    for (const id of hidden)
        lines.push(`${id}[" "]`);
    if (hidden.size) {
        lines.push('classDef stub fill:transparent,stroke:transparent,color:transparent');
        lines.push(`class ${[...hidden].join(',')} stub`);
    }
}

export function appendUnchosenLines(lines: string[], siblings: string[]) {
    if (siblings.length) {
        // lines.push('classDef unchosen fill:#eee,stroke:#bbb,color:#999');
        // lines.push(darkModeToggle.checked ? 'classDef unchosen fill:#3a3a3a,stroke:#666,color:#777' : 'classDef unchosen fill:#eee,stroke:#bbb,color:#999');
        lines.push('classDef unchosen fill:#eee,stroke:#bbb,color:#999');
        lines.push(`class ${siblings.join(',')} unchosen`);
    }
}
