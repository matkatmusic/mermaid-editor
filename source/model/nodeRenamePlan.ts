import { buildPropsLine, parsePropsLine } from './nodeProps.ts';
import type { EditorGraph, EditorNode } from './editor-types.ts';
import { getChoicePrefix, getKindPrefixes } from './nodeNamePrefixes.ts';

export type RenamePlan = { error: string } | { renames: Map<string, string> };

function findCharacterError(newId: string): string | null {
    if (newId === '')
        return 'The identifier can not be empty.';
    const identifierPattern = /^[A-Za-z0-9_]+$/;
    const hasOnlyAllowedCharacters = identifierPattern.test(newId);
    if (!hasOnlyAllowedCharacters)
        return 'Use only letters, digits and _ in the identifier.';
    return null;
}

function findPrefixError(node: EditorNode, newId: string): string | null {
    const prefix = getKindPrefixes()[node.kind];
    const startsWithPrefix = newId.startsWith(prefix);
    const isQuestionWithChoicePrefix = node.kind === 'question' && newId.startsWith(getChoicePrefix());
    const hasWrongPrefix = !startsWithPrefix || isQuestionWithChoicePrefix;
    if (hasWrongPrefix)
        return `The identifier must start with ${prefix}`;
    if (newId === prefix)
        return `Add a name after ${prefix}`;
    return null;
}

function findIdentifierError(node: EditorNode, newId: string): string | null {
    const characterError = findCharacterError(newId);
    if (characterError)
        return characterError;
    return findPrefixError(node, newId);
}

function collectChoiceRenames(graph: EditorGraph, oldId: string, newId: string, renames: Map<string, string>): void {
    const node = graph.nodes.get(oldId)!;
    if (node.kind !== 'question')
        return;
    const prefix = getKindPrefixes()[node.kind];
    const oldChoicePrefix = `${getChoicePrefix()}${oldId.slice(prefix.length)}_`;
    const newChoicePrefix = `${getChoicePrefix()}${newId.slice(prefix.length)}_`;
    for (const edge of graph.edges) {
        const isChoiceOfQuestion = edge.from === oldId && edge.to.startsWith(oldChoicePrefix);
        if (isChoiceOfQuestion)
            renames.set(edge.to, newChoicePrefix + edge.to.slice(oldChoicePrefix.length));
    }
}

function findUsedIdentifierError(graph: EditorGraph, renames: Map<string, string>): string | null {
    for (const to of renames.values()) {
        const isUsed = graph.nodes.has(to);
        if (isUsed)
            return `The identifier ${to} is already used.`;
    }
    return null;
}

// The kind prefix stays; a question also renames its own choices Q_CHOICE_<old>_<answer>.
export function buildRenamePlan(graph: EditorGraph, oldId: string, newId: string): RenamePlan {
    const identifierError = findIdentifierError(graph.nodes.get(oldId)!, newId);
    if (identifierError)
        return { error: identifierError };
    const renames = new Map<string, string>();
    if (newId === oldId)
        return { renames };
    renames.set(oldId, newId);
    collectChoiceRenames(graph, oldId, newId, renames);
    const usedIdentifierError = findUsedIdentifierError(graph, renames);
    if (usedIdentifierError)
        return { error: usedIdentifierError };
    return { renames };
}

function encodeRegexCharacters(name: string): string {
    return name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildWordPattern(renames: Map<string, string>): RegExp {
    const names: string[] = [];
    for (const name of renames.keys())
        names.push(encodeRegexCharacters(name));
    return new RegExp(`(?<![A-Za-z0-9_])(?:${names.join('|')})(?![A-Za-z0-9_])`, 'g');
}

function renameSourceLine(line: string, renames: Map<string, string>, wordPattern: RegExp): string {
    // const isNoteLine = line.trimStart().startsWith(NOTE_PREFIX);
    // renamedLines.push(isNoteLine ? line : line.replace(wordPattern, (word) => renames.get(word)!));
    // const note = parseNoteLine(line);
    // if (note) {
    //   renamedLines.push(line.replace(`[${note.id}]`, `[${renames.get(note.id) ?? note.id}]`));
    //   continue;
    // }
    const props = parsePropsLine(line);
    if (props) {
        const indent = line.match(/^\s*/)![0];
        const blockId = renames.get(props.blockId) ?? props.blockId;
        return `${indent}${buildPropsLine({ ...props, blockId })}`;
    }
    const getRenamedWord = (word: string) => renames.get(word)!;
    return line.replace(wordPattern, getRenamedWord);
}

// Whole words only, so renaming Q_MOOD leaves Q_MOODY alone. A props line changes only its blockId.
export function buildRenamedSource(source: string, renames: Map<string, string>) {
    const wordPattern = buildWordPattern(renames);
    const lines = source.split('\n');
    const renamedLines: string[] = [];
    for (const line of lines)
        renamedLines.push(renameSourceLine(line, renames, wordPattern));
    return renamedLines.join('\n');
}
