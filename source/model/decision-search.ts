import type { EditorGraph, EditorNode } from './editor-types.ts';
// import type { Edge } from '../app/dom.ts';
import type { Edge } from './editor-types.ts';

function compareLineIndex(a: EditorNode, b: EditorNode) {
  return a.lineIndex - b.lineIndex;
}

export function listDecisionNodes(graph: EditorGraph) {
  // editorGraph only exposes validated, standalone declarations. A question is therefore exactly a standalone brace-shaped decision for navigation.
  const decisions: EditorNode[] = [];
  for (const node of graph.nodes.values()) {
    const isQuestion = node.kind === 'question';
    if (isQuestion)
      decisions.push(node);
  }
  decisions.sort(compareLineIndex);
  return decisions;
}

export function findNearestDecision(id: string, step: 1 | -1, graph: EditorGraph) {
  const visited = new Set([id]);
  let frontier = [id];
  while (frontier.length) {
    const nextFrontier: string[] = [];
    for (const nodeId of frontier) {
      for (const edge of graph.edges) {
        const neighbor = step === 1
          ? edge.from === nodeId ? edge.to : null
          : edge.to === nodeId ? edge.from : null;
        const isMissing = !neighbor;
        const isVisited = visited.has(neighbor as string);
        const shouldSkip = isMissing || isVisited;
        if (shouldSkip)
          continue;
        visited.add(neighbor!);
        const isQuestion = graph.nodes.get(neighbor!)?.kind === 'question';
        if (isQuestion)
          return graph.nodes.get(neighbor!);
        nextFrontier.push(neighbor!);
      }
    }
    frontier = nextFrontier;
  }
}

export function findNearestFeedingChoice(id: string, graph: EditorGraph) {
  const visited = new Set([id]);
  let frontier = [id];
  while (frontier.length) {
    const nextFrontier: string[] = [];
    for (const nodeId of frontier) {
      const node = graph.nodes.get(nodeId);
      const isChoice = node?.kind === 'choice';
      const isQuestion = node?.kind === 'question';
      const isAnswerKind = isChoice || isQuestion;
      let isFedByDecision = false;
      for (const edge of graph.edges) {
        const targetsNode = edge.to === nodeId;
        const isFromDecision = graph.nodes.get(edge.from)?.kind === 'question';
        const isFeeder = targetsNode && isFromDecision;
        if (isFeeder) {
          isFedByDecision = true;
          break;
        }
      }
      const isChoiceFedByDecision = isAnswerKind && isFedByDecision;
      if (isChoiceFedByDecision)
        return nodeId;
      for (const edge of graph.edges) {
        const isOtherNode = edge.to !== nodeId;
        const isVisited = visited.has(edge.from);
        const shouldSkip = isOtherNode || isVisited;
        if (shouldSkip)
          continue;
        visited.add(edge.from);
        nextFrontier.push(edge.from);
      }
    }
    frontier = nextFrontier;
  }
  return null;
}

// export function findTrail(edges: Edge[]) {
export function findTrail(edges: Edge[], chosenAnswers: Set<string>) {
  const bright = new Set<string>();
  const visited = new Set<string>();
  let node: string | undefined = edges[0][0];
  for (;;) {
    const hasNode = !!node;
    if (!hasNode)
      break;
    const notVisited = !visited.has(node!);
    if (!notVisited)
      break;
    visited.add(node!);
    bright.add(node!);
    const nextNodes = [];
    for (const [from, to] of edges) {
      if (from === node)
        nextNodes.push(to);
    }
    if (nextNodes.length <= 1) {
      node = nextNodes[0];
      continue;
    }
    let chosen: string | undefined;
    for (const option of nextNodes) {
      const isChosen = chosenAnswers.has(option);
      if (isChosen) {
        chosen = option;
        break;
      }
    }
    node = chosen;
    if (!node)
      for (const option of nextNodes)
        bright.add(option);
  }
  return bright;
}
