import { buildPropsLine, parsePropsLine } from './node-props.ts';
import { listSubgraphIds } from './editor-parse.ts';
import type { EditorGraph, EditorNode, EditorNodeKind } from './editor-types.ts';
import { findSubgraphPrefixRenames, SUBGRAPH_PREFIX } from './subgraph.ts';

// const KIND_PREFIXES: Record<EditorNodeKind, string> = { question: 'Q_', block: 'B_', choice: 'Q_CHOICE_' };
const KIND_PREFIXES: Record<EditorNodeKind | 'subgraph', string> = { question: 'Q_', block: 'B_', choice: 'Q_CHOICE_', subgraph: SUBGRAPH_PREFIX };
const CHOICE_PREFIX = KIND_PREFIXES.choice;

type RenamePlan = { error: string } | { renames: Map<string, string> };

// The kind prefix stays; a question also renames its own choices Q_CHOICE_<old>_<answer>.
export function buildRenamePlan(graph: EditorGraph, oldId: string, newId: string): RenamePlan {
  const node = graph.nodes.get(oldId)!;
  if (newId === '')
    return { error: 'The identifier can not be empty.' };
  if (!/^[A-Za-z0-9_]+$/.test(newId))
    return { error: 'Use only letters, digits and _ in the identifier.' };
  const prefix = KIND_PREFIXES[node.kind];
  const isQuestionWithChoicePrefix = node.kind === 'question' && newId.startsWith(CHOICE_PREFIX);
  if (!newId.startsWith(prefix) || isQuestionWithChoicePrefix)
    return { error: `The identifier must start with ${prefix}` };
  if (newId === prefix)
    return { error: `Add a name after ${prefix}` };
  const renames = new Map<string, string>();
  if (newId === oldId)
    return { renames };
  renames.set(oldId, newId);
  if (node.kind === 'question') {
    const oldChoicePrefix = `${CHOICE_PREFIX}${oldId.slice(prefix.length)}_`;
    const newChoicePrefix = `${CHOICE_PREFIX}${newId.slice(prefix.length)}_`;
    for (const edge of graph.edges) {
      const isChoiceOfQuestion = edge.from === oldId && edge.to.startsWith(oldChoicePrefix);
      if (isChoiceOfQuestion)
        renames.set(edge.to, newChoicePrefix + edge.to.slice(oldChoicePrefix.length));
    }
  }
  for (const to of renames.values()) {
    const isUsed = graph.nodes.has(to);
    if (isUsed)
      return { error: `The identifier ${to} is already used.` };
  }
  return { renames };
}

// Whole words only, so renaming Q_MOOD leaves Q_MOODY alone. Note text is the user's own words, so a props line changes only its blockId.
export function buildRenamedSource(source: string, renames: Map<string, string>) {
  const names = [...renames.keys()].map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const wordPattern = new RegExp(`(?<![A-Za-z0-9_])(?:${names.join('|')})(?![A-Za-z0-9_])`, 'g');
  const lines = source.split('\n');
  const renamedLines: string[] = [];
  for (const line of lines) {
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
      renamedLines.push(`${indent}${buildPropsLine({ ...props, blockId })}`);
      continue;
    }
    renamedLines.push(line.replace(wordPattern, (word) => renames.get(word)!));
  }
  return renamedLines.join('\n');
}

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
    return node.id.slice(KIND_PREFIXES[node.kind].length);
  const parentId = getParentQuestionId(graph, node.id);
  if (parentId === undefined)
    return node.id.slice(CHOICE_PREFIX.length);
  const parentPrefix = `${CHOICE_PREFIX}${parentId.slice(KIND_PREFIXES.question.length)}_`;
  const startsWithParentPrefix = node.id.startsWith(parentPrefix);
  return node.id.slice(startsWithParentPrefix ? parentPrefix.length : CHOICE_PREFIX.length);
}

function buildFullId(graph: EditorGraph, node: EditorNode, name: string) {
  if (node.kind !== 'choice')
    return `${KIND_PREFIXES[node.kind]}${name}`;
  const parentId = getParentQuestionId(graph, node.id);
  if (parentId === undefined)
    return `${CHOICE_PREFIX}${name}`;
  return `${CHOICE_PREFIX}${parentId.slice(KIND_PREFIXES.question.length)}_${name}`;
}

export type NameCheck = { fullId: string } | { error: string };

// The refusal for a name that is empty or has a character that is not allowed.
function findNameCharacterError(name: string) {
    if (name === '')
        return 'error: node name cannot be empty';
    const illegalCharacters: string[] = [];
    for (const character of name) {
        const isLegal = /[A-Za-z0-9_]/.test(character);
        const label = character === ' ' ? 'space' : character;
        if (!isLegal && !illegalCharacters.includes(label))
            illegalCharacters.push(label);
    }
    if (illegalCharacters.length > 0)
        return `error: node names cannot contain ${illegalCharacters.join(', ')}`;
    return undefined;
}

// The part of a subgraph id the user edits: no SG_ prefix. A file can still hold an id with no prefix until its next save.
export function getSubgraphNamePart(id: string) {
    if (id.startsWith(KIND_PREFIXES.subgraph))
        return id.slice(KIND_PREFIXES.subgraph.length);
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
export function checkSubgraphId(graph: EditorGraph, oldId: string, name: string): NameCheck {
    // const characterError = findNameCharacterError(name);
    // if (characterError)
    //     return { error: characterError };
    // An unchanged name gives the id that the next save gives. It can hold a "-" from the file, so it comes first.
    if (name === getSubgraphNamePart(oldId))
        return { fullId: findSubgraphPrefixRenames(graph.lines).get(oldId) ?? oldId };
    const characterError = findNameCharacterError(name);
    if (characterError)
        return { error: characterError };
    const fullId = `${KIND_PREFIXES.subgraph}${name}`;
    const subgraphIds = listSubgraphIds(graph.lines);
    const isUsedWithPrefix = subgraphIds.has(fullId);
    const isUsedWithoutPrefix = subgraphIds.has(name);
    if (isUsedWithPrefix || isUsedWithoutPrefix)
        return { error: `error: ${fullId} is already used` };
    return { fullId };
}

export function checkNodeName(graph: EditorGraph, node: EditorNode, name: string): NameCheck {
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
  if (graph.nodes.has(fullId))
    return { error: `error: ${fullId} is already used` };
  const plan = buildRenamePlan(graph, node.id, fullId);
  if ('error' in plan)
    return { error: `error: ${plan.error}` };
  return { fullId };
}
