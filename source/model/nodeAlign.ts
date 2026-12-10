import { buildSourceWithNodeProps, getNodeProps } from './nodeProps.ts';
import { decodeLabelQuotes } from './editorLabelText.ts';
import { getFencedCodeBlockPattern } from './labelCode.ts';

export type Justification = 'left' | 'center' | 'right';
export type Alignment = 'top' | 'center' | 'bottom';
export interface NodeAlign { id: string; justification: Justification; alignment: Alignment }

export function parseAlignLine(line: string): NodeAlign | null {
    const alignLinePattern = /^%% ==align==: ([A-Za-z0-9_]+) (left|center|right) (top|center|bottom)$/;
    const match = line.trim().match(alignLinePattern);
    if (!match)
        return null;
    return { id: match[1], justification: match[2] as Justification, alignment: match[3] as Alignment };
}

export function getNodeAlign(lines: string[], id: string): NodeAlign {
    const props = getNodeProps(lines, id);
    return { id, justification: props.justification ?? getDefaultJustification(lines, id), alignment: props.alignment ?? 'center' };
}

// The justification a block shows when its props line sets none: left for a block with a code fence.
export function getDefaultJustification(lines: string[], id: string): Justification {
    const labelPattern = new RegExp(`(?<![A-Za-z0-9_])${id}(?:\\[|\\{\\{)"([^"]*)"`);
    for (const line of lines) {
        const isCommentLine = line.trim().startsWith('%%');
        if (isCommentLine)
            continue;
        const declaration = line.match(labelPattern);
        if (!declaration)
            continue;
        const hasCodeFence = decodeLabelQuotes(declaration[1]).search(getFencedCodeBlockPattern()) !== -1;
        return hasCodeFence ? 'left' : 'center';
    }
    return 'center';
}


export function buildSourceWithoutNodeAlign(source: string, id: string) {
    return buildSourceWithNodeProps(source, id, { alignment: undefined, justification: undefined });
}

// Sets a node's text alignment; centre and centre is the default, so it has no fields.
export function buildSourceWithNodeAlign(source: string, id: string, justification: Justification, alignment: Alignment) {
    // A code fence block writes each value only when it differs from what the block shows without it.
    const isCodeFenceBlock = getDefaultJustification(source.split('\n'), id) === 'left';
    if (isCodeFenceBlock) {
        const writtenJustification = justification === 'left' ? undefined : justification;
        const writtenAlignment = alignment === 'center' ? undefined : alignment;
        return buildSourceWithNodeProps(source, id, { justification: writtenJustification, alignment: writtenAlignment });
    }
    const isDefault = justification === 'center' && alignment === 'center';
    if (isDefault)
        return buildSourceWithoutNodeAlign(source, id);
    return buildSourceWithNodeProps(source, id, { justification, alignment });
}
