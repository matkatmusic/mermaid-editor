import type { PathDiagram } from './path-diagram.ts';

// Q has two answers that loop back and one that leaves.
export function getLoopDiagram(): PathDiagram {
    return { startIds: ['S'], decisionIds: ['Q'], edges: [['S', 'Q'], ['Q', 'A'], ['Q', 'B'], ['Q', 'X'], ['A', 'Q'], ['B', 'Q'], ['X', 'E']] };
}

// Q2 is reached only by the second answer of Q1.
export function getNestedDiagram(): PathDiagram {
    return { startIds: ['S'], decisionIds: ['Q1', 'Q2'], edges: [['S', 'Q1'], ['Q1', 'A'], ['Q1', 'Q2'], ['Q2', 'B'], ['Q2', 'C']] };
}

// The file declares Q1 before Q2, but the walk from S meets Q2 first.
export function getReversedDiagram(): PathDiagram {
    return { startIds: ['S', 'T'], decisionIds: ['Q1', 'Q2'], edges: [['S', 'Q2'], ['Q2', 'A'], ['Q2', 'Q1'], ['Q1', 'B'], ['Q1', 'Q2'], ['A', 'E'], ['B', 'E'], ['T', 'Q1']] };
}

// export const LOOP_DIAGRAM: PathDiagram = { startIds: ['S'], decisionIds: ['Q'], edges: [['S', 'Q'], ['Q', 'A'], ['Q', 'B'], ['Q', 'X'], ['A', 'Q'], ['B', 'Q'], ['X', 'E']] };
// export const NESTED_DIAGRAM: PathDiagram = { startIds: ['S'], decisionIds: ['Q1', 'Q2'], edges: [['S', 'Q1'], ['Q1', 'A'], ['Q1', 'Q2'], ['Q2', 'B'], ['Q2', 'C']] };
// export const REVERSED_DIAGRAM: PathDiagram = { startIds: ['S', 'T'], decisionIds: ['Q1', 'Q2'], edges: [['S', 'Q2'], ['Q2', 'A'], ['Q2', 'Q1'], ['Q1', 'B'], ['Q1', 'Q2'], ['A', 'E'], ['B', 'E'], ['T', 'Q1']] };
