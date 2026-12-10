import { getIdPattern } from './editorSubgraphLine.ts';
import { parseEditorToken } from './editorDeclarationRules.ts';

// parseEditorToken ends an id at a hyphen, so a subgraph id with a hyphen is read here.
export function parseEdgeEnd(token: string, subgraphIds: Set<string>): ReturnType<typeof parseEditorToken> {
    const leadingIdPattern = new RegExp(`^${getIdPattern()}`);
    const leadingIdMatch = token.match(leadingIdPattern);
    const leadingId = leadingIdMatch?.[0] ?? '';
    const leadingIdHasHyphen = leadingId.includes('-');
    if (leadingIdHasHyphen) {
        const leadingIdIsSubgraph = subgraphIds.has(leadingId);
        if (leadingIdIsSubgraph)
            return { id: leadingId, shape: null, label: '' };
    }
    return parseEditorToken(token);
}

export interface DeclarationLine { shape: 'brace' | 'hexagon' | 'rect' | 'other'; label: string; lineIndex: number }

export function buildDuplicateIdProblem(id: string, lineIndex: number, firstLineIndex: number) {
    return `Line ${lineIndex + 1}: id "${id}" is declared two times, first on line ${firstLineIndex + 1}.`;
}

export function storeDeclaration(declLines: Map<string, DeclarationLine>, token: ReturnType<typeof parseEditorToken>, lineIndex: number, problems: string[]) {
    if (!token.shape)
        return;
    const firstDeclaration = declLines.get(token.id);
    if (firstDeclaration) {
        problems.push(buildDuplicateIdProblem(token.id, lineIndex, firstDeclaration.lineIndex));
        return;
    }
    declLines.set(token.id, { shape: token.shape, label: token.label, lineIndex });
}
