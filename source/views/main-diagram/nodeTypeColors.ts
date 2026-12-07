import type { EditorGraph } from '../../model/editorTypes.ts';
import { codeBox, diagramBox } from '../../app/dom.ts';
import { getNodeId } from './renderHelpers.ts';
import { buildClassStyleIndex, findNodeStyle } from '../../model/classStyleIndex.ts';
import { getUnclassedStripeColors, addStripePattern } from './stripePattern.ts';

// Retired: colors used to come from state.typeColors/state.nodeTypes metadata (a second system
// that fought mermaid's own `classDef`/`class` lines). Color now comes only from those lines.

// Dead code: no caller.





function getStripeColorStrings() {
    const colorStrings: string[] = [];
    for (const color of getUnclassedStripeColors())
        colorStrings.push(`rgb(${color.join(', ')})`);
    return colorStrings;
}

function fillNodeShapesWithStripes(svg: SVGSVGElement, nodeEl: Element) {
    const unclassedStripePatternId = 'unclassed-stripe-pattern';
    const stripeFill = addStripePattern(svg, unclassedStripePatternId, getStripeColorStrings());
    for (const shape of nodeEl.querySelectorAll('rect, path, polygon'))
        (shape as SVGElement).style.fill = stripeFill;
}

// Unclassed nodes get pale red stripes in the main view instead of a flat fill.
export function applyNodeTypeColors(graph: EditorGraph) {
    const svg = diagramBox.querySelector('svg');
    if (!svg)
        return;
    const classIndex = buildClassStyleIndex(codeBox.value);
    for (const nodeEl of diagramBox.querySelectorAll('g.node')) {
        const node = graph.nodes.get(getNodeId(nodeEl));
        if (!node)
            continue; // Slice stubs and stale metadata entries are intentionally ignored.
        const isClassed = !!findNodeStyle(classIndex, node.id);
        if (isClassed)
            continue;
        fillNodeShapesWithStripes(svg, nodeEl);
        // (shape as SVGElement).style.fill = `url(#${UNCLASSED_STRIPE_PATTERN_ID})`;
    }
}




