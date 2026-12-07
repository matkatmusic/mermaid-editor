/* eslint-disable check-file/filename-naming-convention -- many files import node-name.ts by this name, and a rename would edit files outside this job */
import { listSubgraphIds } from './editorSubgraphLine.ts';
import type { EditorGraph, EditorNode } from './editor-types.ts';
import { findSubgraphPrefixRenames } from './subgraphPrefix.ts';
import { getChoicePrefix, getKindPrefixes } from './nodeNamePrefixes.ts';
import { buildRenamePlan } from './nodeRenamePlan.ts';

export function getParentQuestionId(graph: EditorGraph, choiceId: string) {
    for (const edge of graph.edges) {
        const isFromQuestion = edge.to === choiceId && graph.nodes.get(edge.from)?.kind === 'question';
        if (isFromQuestion)
            return edge.from;
    }
    return undefined;
}

// The part of the id the user edits: no kind prefix and, for a choice, no parent name.
export function getNodeNamePart(graph: EditorGraph, node: EditorNode) {
    if (node.kind !== 'choice')
        return node.id.slice(getKindPrefixes()[node.kind].length);
    const parentId = getParentQuestionId(graph, node.id);
    if (parentId === undefined)
        return node.id.slice(getChoicePrefix().length);
    const parentPrefix = `${getChoicePrefix()}${parentId.slice(getKindPrefixes().question.length)}_`;
    const startsWithParentPrefix = node.id.startsWith(parentPrefix);
    return node.id.slice(startsWithParentPrefix ? parentPrefix.length : getChoicePrefix().length);
}

function buildFullId(graph: EditorGraph, node: EditorNode, name: string) {
    if (node.kind !== 'choice')
        return `${getKindPrefixes()[node.kind]}${name}`;
    const parentId = getParentQuestionId(graph, node.id);
    if (parentId === undefined)
        return `${getChoicePrefix()}${name}`;
    return `${getChoicePrefix()}${parentId.slice(getKindPrefixes().question.length)}_${name}`;
}

export type NameCheck = { fullId: string } | { error: string };

// The refusal for a name that is empty or has a character that is not allowed.
function findNameCharacterError(name: string) {
    if (name === '')
        return 'error: node name cannot be empty';
    const illegalCharacters = new Set<string>();
    for (const character of name) {
        const isLegal = /[A-Za-z0-9_]/.test(character);
        const label = character === ' ' ? 'space' : character;
        if (!isLegal)
            illegalCharacters.add(label);
    }
    if (illegalCharacters.size > 0)
        return `error: node names cannot contain ${[...illegalCharacters].join(', ')}`;
    return undefined;
}

// The part of a subgraph id the user edits: no SG_ prefix.
export function getSubgraphNamePart(id: string) {
    const hasSubgraphPrefix = id.startsWith(getKindPrefixes().subgraph);
    if (hasSubgraphPrefix)
        return id.slice(getKindPrefixes().subgraph.length);
    return id;
}

// // A subgraph id needs no Q_ or B_ prefix.
// export function checkSubgraphId(graph: EditorGraph, oldId: string, newId: string): NameCheck {
//     const characterError = findNameCharacterError(newId);
//     if (characterError)
//         return { error: characterError };
//     if (newId === oldId)
//         return { fullId: newId };
//     const isUsedByBlock = graph.nodes.has(newId);
//     const isUsedBySubgraph = listSubgraphIds(graph.lines).has(newId);
//     if (isUsedByBlock || isUsedBySubgraph)
//         return { error: `error: ${newId} is already used` };
//     return { fullId: newId };
// }
// const characterError = findNameCharacterError(name);
// if (characterError)
//     return { error: characterError };
// An unchanged name gives the id that the next save gives. It can hold a "-" from the file, so it comes first.
export function validateSubgraphId(graph: EditorGraph, oldId: string, name: string): NameCheck {
    const isNameUnchanged = name === getSubgraphNamePart(oldId);
    if (isNameUnchanged)
        return { fullId: findSubgraphPrefixRenames(graph.lines).get(oldId) ?? oldId };
    const characterError = findNameCharacterError(name);
    if (characterError)
        return { error: characterError };
    const fullId = `${getKindPrefixes().subgraph}${name}`;
    const isUsedWithPrefix = listSubgraphIds(graph.lines).has(fullId);
    const isUsedWithoutPrefix = listSubgraphIds(graph.lines).has(name);
    const isUsed = isUsedWithPrefix || isUsedWithoutPrefix;
    if (isUsed)
        return { error: `error: ${fullId} is already used` };
    return { fullId };
}

export function validateNodeName(graph: EditorGraph, node: EditorNode, name: string): NameCheck {
    // if (name === '')
    //   return { error: 'error: node name cannot be empty' };
    // const illegalCharacters: string[] = [];
    // for (const character of name) {
    //   const isLegal = /[A-Za-z0-9_]/.test(character);
    //   const label = character === ' ' ? 'space' : character;
    //   if (!isLegal && !illegalCharacters.includes(label))
    //     illegalCharacters.push(label);
    // }
    // if (illegalCharacters.length > 0)
    //   return { error: `error: node names cannot contain ${illegalCharacters.join(', ')}` };
    const characterError = findNameCharacterError(name);
    if (characterError)
        return { error: characterError };
    const fullId = buildFullId(graph, node, name);
    if (fullId === node.id)
        return { fullId };
    const isFullIdUsed = graph.nodes.has(fullId);
    if (isFullIdUsed)
        return { error: `error: ${fullId} is already used` };
    const plan = buildRenamePlan(graph, node.id, fullId);
    if ('error' in plan)
        return { error: `error: ${plan.error}` };
    return { fullId };
}
