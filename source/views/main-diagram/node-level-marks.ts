import type { EditorGraph } from '../../model/editor-types.ts';
import { chooseLevelTextColor, computeLevelShade } from '../../model/node-level.ts';
import type { Rgb } from '../../model/node-level.ts';
import { diagramBox } from '../../app/dom.ts';
import { getNodeId } from './render-helpers.ts';
import { UNCLASSED_STRIPE_COLORS, addStripePattern } from './node-type-colors.ts';

// A level 1 block has a 2 px border; each level adds 1 px.
const LEVEL_BORDER_BASE_PX = 1;

function parseRgb(color: string) {
    return color.match(/\d+/g)!.slice(0, 3).map(Number) as Rgb;
}

function buildCssColor(color: Rgb) {
    return `rgb(${color.join(', ')})`;
}

// Gives each block with a level its shade, its border width and a text color that stays readable.
// A block with no level is not touched.
export function applyNodeLevelMarks(graph: EditorGraph) {
    for (const nodeEl of diagramBox.querySelectorAll<SVGGElement>('g.node')) {
        const level = graph.nodes.get(getNodeId(nodeEl))?.level;
        if (!level)
            continue;
        const shapes = nodeEl.querySelectorAll<SVGElement>('rect, path, polygon');
        const classFill = getComputedStyle(shapes[0]).fill;
        const isHatched = classFill.startsWith('url(');
        let shades: Rgb[];
        let fill: string;
        if (isHatched) {
            shades = UNCLASSED_STRIPE_COLORS.map((color) => computeLevelShade(color, level));
            fill = addStripePattern(diagramBox.querySelector('svg')!, `unclassed-stripe-pattern-level-${level}`, shades.map(buildCssColor));
        }
        else {
            shades = [computeLevelShade(parseRgb(classFill), level)];
            fill = buildCssColor(shades[0]);
        }
        // Inline and important: the class style of Mermaid is inline and important too.
        for (const shape of shapes)
            shape.style.setProperty('fill', fill, 'important');
        nodeEl.dataset.level = String(level);
        nodeEl.style.setProperty('--level-border', `${LEVEL_BORDER_BASE_PX + level}px`);
        nodeEl.style.setProperty('--level-text', buildCssColor(chooseLevelTextColor(shades)));
    }
}
