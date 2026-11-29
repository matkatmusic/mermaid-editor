import type { EditorGraph } from '../../model/editor-types.ts';
import { chooseLevelTextColor, computeLevelFill, computeLevelShade } from '../../model/node-level.ts';
import type { Rgb } from '../../model/node-level.ts';
import { codeBox, diagramBox } from '../../app/dom.ts';
import { buildClassStyleIndex } from '../../model/class-style-index.ts';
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

// The browser reads every form of a CSS color: #rgb, a name, rgb().
export function readRgb(cssColor: string) {
    const probe = document.createElement('span');
    probe.style.color = cssColor;
    document.body.append(probe);
    const color = parseRgb(getComputedStyle(probe).color);
    probe.remove();
    return color;
}

// A class with its levels off draws each of its blocks in its level 5 color. With no picked color, Mermaid already draws the class fill.
function applyLevelFiveFill(nodeEl: SVGGElement, levelFiveColor: string) {
    const color = readRgb(levelFiveColor);
    for (const shape of nodeEl.querySelectorAll<SVGElement>('rect, path, polygon'))
        shape.style.setProperty('fill', buildCssColor(color), 'important');
    nodeEl.dataset.levelsOff = 'true';
    nodeEl.style.setProperty('--level-text', buildCssColor(chooseLevelTextColor([color])));
}

// Gives each block with a level its shade, its border width and a text color that stays readable.
// A block with no level is not touched, but a class with its levels off colors each of its blocks.
export function applyNodeLevelMarks(graph: EditorGraph) {
    const classIndex = buildClassStyleIndex(codeBox.value);
    for (const nodeEl of diagramBox.querySelectorAll<SVGGElement>('g.node')) {
        const nodeId = getNodeId(nodeEl);
        // const level = graph.nodes.get(getNodeId(nodeEl))?.level;
        const level = graph.nodes.get(nodeId)?.level;
        const classDef = classIndex.defsByName.get(classIndex.assignments.get(nodeId) ?? '');
        if (classDef?.isLevelsOff) {
            if (classDef.level5)
                applyLevelFiveFill(nodeEl, classDef.level5);
            continue;
        }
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
            // shades = [computeLevelShade(parseRgb(classFill), level)];
            // const classDef = classIndex.defsByName.get(classIndex.assignments.get(nodeId) ?? '');
            const levelOneColor = classDef?.level1 ? readRgb(classDef.level1) : undefined;
            const levelFiveColor = classDef?.level5 ? readRgb(classDef.level5) : undefined;
            shades = [computeLevelFill(parseRgb(classFill), level, levelOneColor, levelFiveColor)];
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
