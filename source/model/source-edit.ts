import { parsePropsLine } from './node-props.ts';
import type { EditorEdge, EditorGraph } from './editor-types.ts';
import { getDeclarationSuffix } from './editor-parse.ts';
import { CLASS_LINE_RE } from './class-lines.ts';
import { parseEditorGraph } from './editor-graph-parse.ts';

// New nodes go before the class block; mermaid drops classes stated before a node's declaration.
export function buildSourceWithLinesReplaced(graph: EditorGraph, removedLineIndexes: Set<number>, newLines: string[]) {
  // const removedWithNotes = new Set(removedLineIndexes);
  // for (const removedIndex of removedLineIndexes) {
  //   for (let i = removedIndex - 1; i >= 0 && graph.lines[i].trim().startsWith(NOTE_PREFIX); i--)
  //     removedWithNotes.add(i);
  // }
  const removedNodeIds = new Set<string>();
  for (const node of graph.nodes.values()) {
    if (removedLineIndexes.has(node.lineIndex))
      removedNodeIds.add(node.id);
  }
  // A removed definition line can hold a node that stays: an inline `A --> B["x"]` whose B is declared again in newLines or used by a kept edge.
  const deletedNodeIds = new Set<string>();
  for (const id of removedNodeIds) {
    const idPattern = new RegExp(`(?<!\\w)${id}(?!\\w)`);
    const isDeclaredAgain = newLines.some((line) => idPattern.test(line));
    // const isUsedByKeptEdge = graph.edges.some((edge) => !removedLineIndexes.has(edge.lineIndex) && (edge.from === id || edge.to === id));
    const isUsedByKeptEdge = graph.allEdges.some((edge) => !removedLineIndexes.has(edge.lineIndex) && (edge.from === id || edge.to === id));
    if (!isDeclaredAgain && !isUsedByKeptEdge)
      deletedNodeIds.add(id);
  }
  const kept: string[] = [];
  for (let lineIndex = 0; lineIndex < graph.lines.length; lineIndex++) {
    const isRemoved = removedLineIndexes.has(lineIndex);
    if (isRemoved)
      continue;
    // const note = parseNoteLine(graph.lines[lineIndex]);
    // const isNoteOfRemovedNode = !!note && deletedNodeIds.has(note.id);
    // if (isNoteOfRemovedNode)
    //   continue;
    // const size = parseSizeLine(graph.lines[lineIndex]);
    // const isSizeOfRemovedNode = !!size && deletedNodeIds.has(size.id);
    // if (isSizeOfRemovedNode)
    //   continue;
    // const align = parseAlignLine(graph.lines[lineIndex]);
    // const isAlignOfRemovedNode = !!align && deletedNodeIds.has(align.id);
    // if (isAlignOfRemovedNode)
    //   continue;
    const props = parsePropsLine(graph.lines[lineIndex]);
    const isPropsOfRemovedNode = !!props && deletedNodeIds.has(props.blockId);
    if (isPropsOfRemovedNode)
      continue;
    // A line that holds only the name of a removed block would draw the block again.
    const isBareNameOfRemovedNode = deletedNodeIds.has(graph.lines[lineIndex].trim().replace(/;$/, ''));
    if (isBareNameOfRemovedNode)
      continue;
    const classMatch = graph.lines[lineIndex].match(CLASS_LINE_RE);
    if (!classMatch) {
      kept.push(graph.lines[lineIndex]);
      continue;
    }
    const namedIds = classMatch[2].split(',');
    const remainingIds = namedIds.filter((id) => !deletedNodeIds.has(id));
    if (remainingIds.length === namedIds.length) {
      kept.push(graph.lines[lineIndex]);
      continue;
    }
    if (remainingIds.length > 0)
      kept.push(`${classMatch[1]}class ${remainingIds.join(',')} ${classMatch[3]}`);
  }
  let classBlockStart = -1;
  for (let i = 0; i < kept.length; i++) {
    const trimmed = kept[i].trim();
    const isClassDef = trimmed.startsWith('classDef');
    const isClassAssignment = trimmed.startsWith('class ');
    const isClassLine = isClassDef || isClassAssignment;
    if (isClassLine) {
      classBlockStart = i;
      break;
    }
  }
  if (classBlockStart === -1)
    return [...kept, ...newLines].join('\n');
  return [...kept.slice(0, classBlockStart), ...newLines, ...kept.slice(classBlockStart)].join('\n');
}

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

export function buildSourceWithOutgoingChanged(id: string, destination: string | undefined, graph: EditorGraph) {
  const removedLineIndexes = new Set<number>();
  const restoredIds = new Set<string>();
  const newLines: string[] = [];
  // for (const edge of graph.edges) {
  for (const edge of graph.allEdges) {
    if (edge.from !== id)
      continue;
    removedLineIndexes.add(edge.lineIndex);
    for (const endpointId of [edge.from, edge.to]) {
      const endpoint = graph.nodes.get(endpointId);
      const isOnEdgeLine = endpoint?.lineIndex === edge.lineIndex;
      const isNotRestored = !restoredIds.has(endpointId);
      const shouldRestore = isOnEdgeLine && isNotRestored;
      if (shouldRestore) {
        restoredIds.add(endpointId);
        newLines.push(`  ${endpointId}${getDeclarationSuffix(endpoint!)}`);
      }
    }
  }
  // for (const edge of graph.edges) {
  for (const edge of graph.allEdges) {
    const isOnRemovedLine = removedLineIndexes.has(edge.lineIndex);
    const isKept = isOnRemovedLine && edge.from !== id;
    if (isKept) {
      const arrow = edge.label ? `-- "${edge.label}" -->` : '-->';
      newLines.push(`  ${edge.from} ${arrow} ${edge.to}`);
    }
  }
  if (destination)
    newLines.push(`  ${id} --> ${destination}`);
  return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

export function replaceOutgoing(id: string, destination: string, graph: EditorGraph) {
  return buildSourceWithOutgoingChanged(id, destination, graph);
}

export function removeOutgoing(id: string, graph: EditorGraph) {
  return buildSourceWithOutgoingChanged(id, undefined, graph);
}

export function appendInlineDecl(edge: EditorEdge, keepEndpointId: string, graph: EditorGraph, newLines: string[]) {
  const node = graph.nodes.get(keepEndpointId);
  const isOnEdgeLine = node?.lineIndex === edge.lineIndex;
  if (isOnEdgeLine)
    newLines.push(`  ${keepEndpointId}${getDeclarationSuffix(node!)}`);
}

export function appendInlineDeclaration(newLines: string[], restoredIds: Set<string>, graph: EditorGraph, edge: EditorEdge, endpointId: string) {
  const node = graph.nodes.get(endpointId);
  const isOnEdgeLine = node?.lineIndex === edge.lineIndex;
  const isNotRestored = !restoredIds.has(endpointId);
  const shouldRestore = isOnEdgeLine && isNotRestored;
  if (shouldRestore) {
    restoredIds.add(endpointId);
    newLines.push(`  ${endpointId}${getDeclarationSuffix(node!)}`);
  }
}

// The new block goes between the selected block and every block above it.
export function buildStaticInsertedBeforeSource(graph: EditorGraph, nodeId: string) {
  const selectedNode = graph.nodes.get(nodeId)!;
  const removedLineIndexes = new Set<number>();
  const predecessors: EditorEdge[] = [];
  for (const edge of graph.allEdges) {
    if (edge.to !== nodeId)
      continue;
    predecessors.push(edge);
    removedLineIndexes.add(edge.lineIndex);
  }
  const staticId = getNextEditorId('B_NEW', graph);
  const newLines: string[] = [`  ${staticId}["New static block"]`];
  const restoredIds = new Set<string>();
  const isSelectedOnRemovedLine = removedLineIndexes.has(selectedNode.lineIndex);
  if (isSelectedOnRemovedLine)
    newLines.push(`  ${nodeId}${getDeclarationSuffix(selectedNode)}`);
  restoredIds.add(nodeId);
  for (const edge of predecessors)
    appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.from);
  for (const edge of predecessors)
    newLines.push(edge.label ? `  ${edge.from} -- "${edge.label}" --> ${staticId}` : `  ${edge.from} --> ${staticId}`);
  newLines.push(`  ${staticId} --> ${nodeId}`);
  // Removing one segment drops the whole chained line, so recreate its other segments and their inline declarations.
  for (const edge of graph.allEdges) {
    const isOnRemovedLine = removedLineIndexes.has(edge.lineIndex);
    const isIntoSelected = edge.to === nodeId;
    const shouldKeep = isOnRemovedLine && !isIntoSelected;
    if (!shouldKeep)
      continue;
    appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.from);
    appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.to);
    newLines.push(edge.label ? `  ${edge.from} -- "${edge.label}" --> ${edge.to}` : `  ${edge.from} --> ${edge.to}`);
  }
  return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

// A new block above the selected block; every old arrow stays.
export function buildLeadingStaticAddedSource(graph: EditorGraph, nodeId: string) {
  const staticId = getNextEditorId('B_NEW', graph);
  return buildSourceWithLinesReplaced(graph, new Set(), [`  ${staticId}["New static block"]`, `  ${staticId} --> ${nodeId}`]);
}

export function buildDecisionInsertedBeforeSource(graph: EditorGraph, nodeId: string) {
  const selectedNode = graph.nodes.get(nodeId)!;
  const removedLineIndexes = new Set<number>();
  const predecessors: EditorEdge[] = [];
  for (const edge of graph.allEdges) {
    if (edge.to !== nodeId)
      continue;
    predecessors.push(edge);
    removedLineIndexes.add(edge.lineIndex);
  }
  const decisionId = getNextEditorId('Q_NEW', graph);
  const newChoiceId = buildChoiceId(decisionId, 'NEW');
  const newLines: string[] = [
    `  ${decisionId}{{"New Decision"}}`,
    `  ${newChoiceId}["New choice"]`,
    `  ${decisionId} --> ${newChoiceId}`,
  ];
  const isSelectedOnRemovedLine = removedLineIndexes.has(selectedNode.lineIndex);
  if (isSelectedOnRemovedLine)
    newLines.push(`  ${nodeId}${getDeclarationSuffix(selectedNode)}`);
  for (const edge of predecessors)
    appendInlineDecl(edge, edge.from, graph, newLines);
  for (const edge of predecessors)
    newLines.push(edge.label ? `  ${edge.from} -- "${edge.label}" --> ${decisionId}` : `  ${edge.from} --> ${decisionId}`);
  newLines.push(`  ${newChoiceId} --> ${nodeId}`);
  return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

// The decision goes before the selected block: every block above leads to it, Yes leads to the selected block, No leads nowhere.
export function buildDecisionWithTwoChoicesInsertedBeforeSource(graph: EditorGraph, nodeId: string) {
  const selectedNode = graph.nodes.get(nodeId)!;
  const removedLineIndexes = new Set<number>();
  const predecessors: EditorEdge[] = [];
  for (const edge of graph.allEdges) {
    if (edge.to !== nodeId)
      continue;
    predecessors.push(edge);
    removedLineIndexes.add(edge.lineIndex);
  }
  const decisionId = getNextEditorId('Q_NEW', graph);
  const yesId = buildChoiceId(decisionId, 'Y');
  const noId = buildChoiceId(decisionId, 'N');
  const newLines: string[] = [
    `  ${decisionId}{{"New Decision"}}`,
    `  ${yesId}["Yes"]`,
    `  ${noId}["No"]`,
    `  ${decisionId} --> ${yesId}`,
    `  ${decisionId} --> ${noId}`,
  ];
  const isSelectedOnRemovedLine = removedLineIndexes.has(selectedNode.lineIndex);
  if (isSelectedOnRemovedLine)
    newLines.push(`  ${nodeId}${getDeclarationSuffix(selectedNode)}`);
  for (const edge of predecessors)
    appendInlineDecl(edge, edge.from, graph, newLines);
  for (const edge of predecessors)
    newLines.push(edge.label ? `  ${edge.from} -- "${edge.label}" --> ${decisionId}` : `  ${edge.from} --> ${decisionId}`);
  newLines.push(`  ${yesId} --> ${nodeId}`);
  return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

export function buildStaticInsertedAfterSource(graph: EditorGraph, nodeId: string) {
  const staticId = getNextEditorId('B_NEW', graph);
  // const oldDestination = findOutgoingDestination(nodeId, graph);
  const newLines = [`  ${staticId}["New static block"]`];
  // if (oldDestination)
  //   newLines.push(`  ${staticId} --> ${oldDestination}`);
  // Every block that was below the selected block hangs below the new block, and each arrow keeps its text.
  for (const edge of graph.allEdges) {
    if (edge.from !== nodeId)
      continue;
    newLines.push(edge.label ? `  ${staticId} -- "${edge.label}" --> ${edge.to}` : `  ${staticId} --> ${edge.to}`);
  }
  return `${replaceOutgoing(nodeId, staticId, graph)}\n${newLines.join('\n')}`;
}

// isViewOn: a filtered route view keeps the old end point, so the new decision gets one choice there.
export function buildDecisionInsertedAfterSource(graph: EditorGraph, nodeId: string, isViewOn: boolean) {
  const removedLineIndexes = new Set<number>();
  const successors: EditorEdge[] = [];
  for (const edge of graph.allEdges) {
    if (edge.from !== nodeId)
      continue;
    successors.push(edge);
    removedLineIndexes.add(edge.lineIndex);
  }
  const decisionId = getNextEditorId('Q_NEW', graph);
  const yesId = buildChoiceId(decisionId, 'Y');
  const noId = buildChoiceId(decisionId, 'N');
  const newLines = [`  ${decisionId}{{"New Decision"}}`, `  ${yesId}["Yes"]`];
  if (!isViewOn)
    newLines.push(`  ${noId}["No"]`);
  newLines.push(`  ${nodeId} --> ${decisionId}`, `  ${decisionId} --> ${yesId}`);
  if (!isViewOn)
    newLines.push(`  ${decisionId} --> ${noId}`);
  const restoredIds = new Set<string>();
  for (const edge of successors) {
    appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.to);
    newLines.push(`  ${yesId} --> ${edge.to}`);
  }
  // Replacing one edge segment removes the whole line; restore every other segment so only nodeId's tail changes.
  for (const edge of graph.allEdges) {
    const isOnRemovedLine = removedLineIndexes.has(edge.lineIndex);
    const isFromSource = edge.from === nodeId;
    const shouldKeep = isOnRemovedLine && !isFromSource;
    if (!shouldKeep)
      continue;
    appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.from);
    appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.to);
    newLines.push(edge.label ? `  ${edge.from} -- "${edge.label}" --> ${edge.to}` : `  ${edge.from} --> ${edge.to}`);
  }
  return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

export function buildStaticAddedAfterSource(graph: EditorGraph, nodeId: string) {
  const staticId = getNextEditorId('B_NEW', graph);
  return `${replaceOutgoing(nodeId, staticId, graph)}\n  ${staticId}["New static block"]`;
}

export function buildChoiceAddedSource(graph: EditorGraph, nodeId: string) {
  const removedLineIndexes = new Set<number>();
  let suffix = 'NEW';
  let n = 1;
  while (graph.nodes.has(buildChoiceId(nodeId, suffix)))
    suffix = 'NEW' + (++n);
  const choiceId = buildChoiceId(nodeId, suffix);
  const newLines = [`  ${choiceId}["New choice"]`, `  ${nodeId} --> ${choiceId}`];
  return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

// // A choice cannot be removed alone.
// Removes one choice and its arrows; the blocks after it stay.
export function buildChoiceRemovedSource(graph: EditorGraph, id: string) {
  const node = graph.nodes.get(id);
  const removedLineIndexes = new Set<number>();
  const newLines: string[] = [];
  if (node)
    removedLineIndexes.add(node.lineIndex);
  // for (const edge of graph.edges) {
  for (const edge of graph.allEdges) {
    const touchesRemoved = edge.from === id || edge.to === id;
    if (!touchesRemoved)
      continue;
    removedLineIndexes.add(edge.lineIndex);
    const otherEndpoint = edge.from === id ? edge.to : edge.from;
    if (otherEndpoint !== id)
      appendInlineDecl(edge, otherEndpoint, graph, newLines);
  }
  // An arrow that shares a removed line and does not touch the removed node stays.
  for (const edge of graph.allEdges) {
    if (!removedLineIndexes.has(edge.lineIndex))
      continue;
    if (edge.from === id)
      continue;
    if (edge.to === id)
      continue;
    const arrow = edge.label ? `-- "${edge.label}" -->` : '-->';
    newLines.push(`  ${edge.from} ${arrow} ${edge.to}`);
  }
  return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

export function buildBlockRemovedSource(graph: EditorGraph, id: string) {
  const node = graph.nodes.get(id);
  const removedLineIndexes = new Set<number>();
  const newLines: string[] = [];
  // const predecessors: string[] = [];
  const incomingEdges: EditorEdge[] = [];
  // const successors: string[] = [];
  const outgoingEdges: EditorEdge[] = [];
  if (node)
    removedLineIndexes.add(node.lineIndex);
  // for (const edge of graph.edges) {
  for (const edge of graph.allEdges) {
    const touchesRemoved = edge.from === id || edge.to === id;
    if (!touchesRemoved)
      continue;
    removedLineIndexes.add(edge.lineIndex);
    // An arrow from the block to itself gives no parent and no child.
    if (edge.from === edge.to)
      continue;
    if (edge.from === id) {
      // successors.push(edge.to);
      outgoingEdges.push(edge);
      appendInlineDecl(edge, edge.to, graph, newLines);
    }
    else {
      // predecessors.push(edge.from);
      incomingEdges.push(edge);
      appendInlineDecl(edge, edge.from, graph, newLines);
    }
  }
  // for (const predecessor of predecessors)
  //   for (const successor of successors)
  //     newLines.push(`  ${predecessor} --> ${successor}`);
  // for (const incoming of incomingEdges) {
  //   const arrow = incoming.label ? `-- "${incoming.label}" -->` : '-->';
  //   for (const successor of successors)
  //     newLines.push(`  ${incoming.from} ${arrow} ${successor}`);
  // }
  for (const incoming of incomingEdges) {
    for (const outgoing of outgoingEdges) {
      // The text of the arrow in wins over the text of the arrow out.
      const text = incoming.label || outgoing.label;
      const arrow = text ? `-- "${text}" -->` : '-->';
      newLines.push(`  ${incoming.from} ${arrow} ${outgoing.to}`);
    }
  }
  // An arrow that shares a removed line and does not touch the removed node stays.
  for (const edge of graph.allEdges) {
    if (!removedLineIndexes.has(edge.lineIndex))
      continue;
    if (edge.from === id)
      continue;
    if (edge.to === id)
      continue;
    const arrow = edge.label ? `-- "${edge.label}" -->` : '-->';
    newLines.push(`  ${edge.from} ${arrow} ${edge.to}`);
  }
  return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

export function buildQuestionRemovedSource(graph: EditorGraph, questionId: string, choices: string[], index: number) {
  const removedLineIndexes = new Set<number>();
  const newLines: string[] = [];
  const qNode = graph.nodes.get(questionId);
  if (qNode)
    removedLineIndexes.add(qNode.lineIndex);
  // const predecessors: string[] = [];
  const incomingEdges: EditorEdge[] = [];
  // for (const edge of graph.edges) {
  for (const edge of graph.allEdges) {
    if (edge.to !== questionId)
      continue;
    // predecessors.push(edge.from);
    // An arrow from the decision to itself gives no parent.
    if (edge.from !== questionId)
      incomingEdges.push(edge);
    removedLineIndexes.add(edge.lineIndex);
    appendInlineDecl(edge, edge.from, graph, newLines);
  }
  let keepSuccessor = choices[index];
  // The text of the last arrow on the kept path.
  let keptOutgoingText: string | undefined;
  // for (const edge of graph.edges) {
  for (const edge of graph.allEdges) {
    if (edge.from !== questionId)
      continue;
    removedLineIndexes.add(edge.lineIndex);
    const targetNode = graph.nodes.get(edge.to);
    const isImmediateChoice = targetNode?.kind === 'choice';
    if (!isImmediateChoice) {
      if (edge.to === keepSuccessor)
        keptOutgoingText = edge.label;
      appendInlineDecl(edge, edge.to, graph, newLines);
      continue;
    }
    removedLineIndexes.add(targetNode!.lineIndex);
    // for (const inner of graph.edges) {
    for (const inner of graph.allEdges) {
      if (inner.from !== edge.to)
        continue;
      removedLineIndexes.add(inner.lineIndex);
      if (edge.to === keepSuccessor) {
        appendInlineDecl(inner, inner.to, graph, newLines);
        keepSuccessor = inner.to;
        // keptOutgoingText = inner.label;
        // The arrow to the kept choice gives its text if the arrow out of that choice has none.
        keptOutgoingText = inner.label || edge.label;
      }
    }
  }
  // // A kept choice with no child is removed too, so the parents have nothing to join.
  // if (graph.nodes.get(keepSuccessor)?.kind === 'choice') {
  //   if (keepSuccessor === choices[index])
  //     keepSuccessor = '';
  // }
  const removedIds = listIdsWithChoices(graph, [questionId]);
  // An arrow into a removed choice goes with it.
  for (const edge of graph.allEdges) {
    if (removedIds.has(edge.to))
      removedLineIndexes.add(edge.lineIndex);
  }
  // A kept path that ends on a removed node leaves the parents nothing to join.
  if (removedIds.has(keepSuccessor))
    keepSuccessor = '';
  if (keepSuccessor) {
    // for (const predecessor of predecessors)
    //   newLines.push(`  ${predecessor} --> ${keepSuccessor}`);
    for (const incoming of incomingEdges) {
      if (removedIds.has(incoming.from))
        continue;
      // const arrow = incoming.label ? `-- "${incoming.label}" -->` : '-->';
      // The text of the arrow in wins over the text of the arrow out.
      const text = incoming.label || keptOutgoingText;
      const arrow = text ? `-- "${text}" -->` : '-->';
      newLines.push(`  ${incoming.from} ${arrow} ${keepSuccessor}`);
    }
  }
  // An arrow that shares a removed line and does not touch a removed node stays.
  for (const edge of graph.allEdges) {
    if (!removedLineIndexes.has(edge.lineIndex))
      continue;
    if (removedIds.has(edge.from))
      continue;
    if (removedIds.has(edge.to))
      continue;
    const arrow = edge.label ? `-- "${edge.label}" -->` : '-->';
    newLines.push(`  ${edge.from} ${arrow} ${edge.to}`);
  }
  return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

export function buildChoicesRemovedSource(graph: EditorGraph, questionId: string) {
  const removedLineIndexes = new Set<number>();
  const newLines: string[] = [];
  const removedChoiceIds = new Set<string>();
  // for (const edge of graph.edges) {
  for (const edge of graph.allEdges) {
    if (edge.from !== questionId)
      continue;
    removedLineIndexes.add(edge.lineIndex);
    const targetNode = graph.nodes.get(edge.to);
    const isImmediateChoice = targetNode?.kind === 'choice';
    if (!isImmediateChoice) {
      appendInlineDecl(edge, edge.to, graph, newLines);
      continue;
    }
    const choiceNodeId = edge.to;
    removedChoiceIds.add(choiceNodeId);
    removedLineIndexes.add(targetNode!.lineIndex);
    // for (const inner of graph.edges) {
    for (const inner of graph.allEdges) {
      if (inner === edge)
        continue;
      const touchesChoice = inner.from === choiceNodeId || inner.to === choiceNodeId;
      if (!touchesChoice)
        continue;
      removedLineIndexes.add(inner.lineIndex);
      const otherEndpoint = inner.from === choiceNodeId ? inner.to : inner.from;
      if (otherEndpoint !== choiceNodeId)
        appendInlineDecl(inner, otherEndpoint, graph, newLines);
    }
  }
  // const removedIds = listIdsWithChoices(graph, [questionId]);
  // removedIds.delete(questionId);
  // An arrow that shares a removed line stays, if it does not leave the decision and does not touch a removed choice.
  for (const edge of graph.allEdges) {
    if (!removedLineIndexes.has(edge.lineIndex))
      continue;
    if (edge.from === questionId)
      continue;
    // if (removedIds.has(edge.from))
    if (removedChoiceIds.has(edge.from))
      continue;
    // if (removedIds.has(edge.to))
    if (removedChoiceIds.has(edge.to))
      continue;
    const arrow = edge.label ? `-- "${edge.label}" -->` : '-->';
    newLines.push(`  ${edge.from} ${arrow} ${edge.to}`);
  }
  return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

// A decision goes with its choices.
function listIdsWithChoices(graph: EditorGraph, ids: string[]) {
    const removedIds = new Set(ids);
    for (const edge of graph.allEdges) {
        if (!ids.includes(edge.from))
            continue;
        if (graph.nodes.get(edge.from)?.kind !== 'question')
            continue;
        if (graph.nodes.get(edge.to)?.kind === 'choice')
            removedIds.add(edge.to);
    }
    return removedIds;
}

// Removes the blocks and every arrow into them and out of them. No arrow is added.
export function buildSourceWithNodesDisconnected(graph: EditorGraph, ids: string[]) {
    const removedIds = listIdsWithChoices(graph, ids);
    const removedLineIndexes = new Set<number>();
    for (const id of removedIds)
        removedLineIndexes.add(graph.nodes.get(id)!.lineIndex);
    for (const edge of graph.allEdges) {
        if (removedIds.has(edge.from))
            removedLineIndexes.add(edge.lineIndex);
        if (removedIds.has(edge.to))
            removedLineIndexes.add(edge.lineIndex);
    }
    const newLines: string[] = [];
    const restoredIds = new Set<string>(removedIds);
    for (const edge of graph.allEdges) {
        if (!removedLineIndexes.has(edge.lineIndex))
            continue;
        appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.from);
        appendInlineDeclaration(newLines, restoredIds, graph, edge, edge.to);
    }
    // An arrow that shares a removed line and touches no removed block stays.
    for (const edge of graph.allEdges) {
        if (!removedLineIndexes.has(edge.lineIndex))
            continue;
        if (removedIds.has(edge.from))
            continue;
        if (removedIds.has(edge.to))
            continue;
        const arrow = edge.label ? `-- "${edge.label}" -->` : '-->';
        newLines.push(`  ${edge.from} ${arrow} ${edge.to}`);
    }
    return buildSourceWithLinesReplaced(graph, removedLineIndexes, newLines);
}

// The odd parts of a split arrow line are the arrows with their texts.
const ARROW_PARTS_PATTERN = /(\s--\s(?:"[^"]*"|.+?)\s-->\s|\s-->)/;

// Each of the two blocks takes the arrows of the other one. Declaration, props and class lines stay with their ids.
export function buildSourceWithNodesSwapped(graph: EditorGraph, firstId: string, secondId: string) {
    const lines = graph.lines.slice();
    const swappedIdPattern = new RegExp(`(?<![\\w-])(${firstId}|${secondId})(?![\\w-])`, 'g');
    function chooseOtherId(id: string) {
        return id === firstId ? secondId : firstId;
    }
    const arrowLineIndexes = new Set(graph.allEdges.map((edge) => edge.lineIndex));
    for (const lineIndex of arrowLineIndexes) {
        const parts = lines[lineIndex].split(ARROW_PARTS_PATTERN);
        for (let partIndex = 0; partIndex < parts.length; partIndex += 2)
            parts[partIndex] = parts[partIndex].replace(swappedIdPattern, chooseOtherId);
        lines[lineIndex] = parts.join('');
    }
    return lines.join('\n');
}

// function buildSourceWithNodesRemoved(ids: string[]) {
export function buildSourceWithNodesRemoved(source: string, ids: string[]): string {
  // let source = codeBox.value;
  for (const id of ids) {
    const { graph, problems } = parseEditorGraph(source);
    if (problems.length)
      throw new Error(problems.join('; '));
    const node = graph.nodes.get(id);
    // An earlier removal in this same delete can already have taken this node away.
    if (!node)
      continue;
    if (node.kind === 'question') {
      // const choices = graph.edges.filter((edge) => edge.from === id).map((edge) => edge.to);
      // An arrow from the decision to itself is not a choice.
      const choices = graph.edges.filter((edge) => edge.from === id && edge.to !== id).map((edge) => edge.to);
      source = buildQuestionRemovedSource(graph, id, choices, 0);
    }
    // else if (node.kind === 'choice')
    //   source = buildChoiceRemovedSource(graph, id);
    else
      source = buildBlockRemovedSource(graph, id);
  }
  return source;
}
