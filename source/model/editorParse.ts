import type { EditorNode } from './editor-types.ts';

// Retired by task 87 change: both decision shapes stay valid, so nothing rewrites { } to {{ }}.
// export function buildSourceWithHexagonDecisions(source: string) {
//   return source.split('\n').map((line) => line.replace(/^(\s*Q_[A-Za-z0-9_]*)\{(?!\{)(.*)\}(\s*)$/, '$1{{$2}}$3')).join('\n');
// }

export function getDeclarationSuffix(node: EditorNode) {
    if (node.kind === 'question')
        return node.isHexagon ? `{{"${node.label}"}}` : `{"${node.label}"}`;
    if (node.kind === 'choice')
        return `["${node.label}"]`;
    return `["${node.label}"]`;
}

export function isBlockOrChoiceId(id: string) {
    const isBlock = id.startsWith('B_');
    const isChoice = id.startsWith('Q_CHOICE_');
    return isBlock || isChoice;
}

export function isDecisionId(id: string) {
    const isQuestion = id.startsWith('Q_');
    const isChoice = id.startsWith('Q_CHOICE_');
    return isQuestion && !isChoice;
}

export function findNodeLineIndex(lines: string[], id: string) {
    for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i].trim();
        const startsWithId = trimmed.startsWith(id);
        const isNodeDefinition = startsWithId && ['[', '{', '('].includes(trimmed.charAt(id.length));
        if (isNodeDefinition)
            return i;
    }
    return -1;
}
