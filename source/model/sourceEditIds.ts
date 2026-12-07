import type { EditorGraph } from './editor-types.ts';

export function getNextEditorId(prefix: string, graph: EditorGraph) {
    let n = 1;
    while (graph.nodes.has(`${prefix}_${n}`))
        n++;
    return `${prefix}_${n}`;
}

export function buildChoiceId(questionId: string, suffix: string) {
    return `Q_CHOICE_${questionId.replace(/^Q_/, '')}_${suffix}`;
}

export function getChoiceSuffixFromLabel(label: string) {
    const upperLabel = label.trim().toUpperCase();
    const underscored = upperLabel.replace(/[^A-Z0-9]+/g, '_');
    const trimmed = underscored.replace(/^_+|_+$/g, '');
    return trimmed || 'CHOICE';
}

export function replaceDeclarationInLine(line: string, id: string, newToken: string) {
    const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // A quoted label may hold "]" or "}", so a quoted shape is tried before the plain one.
    const re = new RegExp(`${escapedId}(\\{\\{"[^"]*"\\}\\}|\\{"[^"]*"\\}|\\["[^"]*"\\]|\\{\\{[^}]*\\}\\}|\\{[^}]*\\}|\\[[^\\]]*\\]|\\(\\[[^\\]]*\\]\\))`);
    return line.replace(re, newToken);
}

export function findOutgoingDestination(id: string, graph: EditorGraph) {
    // for (const edge of graph.edges) {
    for (const edge of graph.allEdges) {
        const isOutgoing = edge.from === id;
        if (isOutgoing)
            return edge.to;
    }
    return undefined;
}
