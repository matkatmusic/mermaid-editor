import type { EditorGraph } from '../../model/editor-types.ts';
import type { ClassDef } from '../../model/class-lines.ts';
import { selectLevelTextColor,computeLevelFill, computeLevelShade } from '../../model/node-level.ts';
import type { Rgb } from '../../model/node-level.ts';
import { codeBox, diagramBox } from '../../app/dom.ts';
import { buildClassStyleIndex } from '../../model/class-style-index.ts';
import type { ClassStyleIndex } from '../../model/class-style-index.ts';
import { getNodeId } from './render-helpers.ts';
import { UNCLASSED_STRIPE_COLORS, addStripePattern } from './stripe-pattern.ts';

// A level 1 block has a 2 px border; each level adds 1 px.
function getLevelBorderBasePx() {
    return 1;
}

function parseRgb(color: string) {
    const channels: number[] = [];
    for (const digits of color.match(/\d+/g)!.slice(0, 3))
        channels.push(Number(digits));
    return channels as Rgb;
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

// A class with its levels off paints each block in its level 5 color.
function applyLevelFiveFill(nodeEl: SVGGElement, levelFiveColor: string) {
    const color = readRgb(levelFiveColor);
    for (const shape of nodeEl.querySelectorAll<SVGElement>('rect, path, polygon'))
        shape.style.setProperty('fill', buildCssColor(color), 'important');
    nodeEl.dataset.levelsOff = 'true';
    nodeEl.style.setProperty('--level-text', buildCssColor(selectLevelTextColor([color])));
}

function buildHatchedFill(level: number) {
    const shades: Rgb[] = [];
    const cssShades: string[] = [];
    for (const color of UNCLASSED_STRIPE_COLORS) {
        const shade = computeLevelShade(color, level);
        shades.push(shade);
        cssShades.push(buildCssColor(shade));
    }
    const fill = addStripePattern(diagramBox.querySelector('svg')!, `unclassed-stripe-pattern-level-${level}`, cssShades);
    return { shades, fill };
}

function buildPlainFill(classFill: string, level: number, classDef: ClassDef | undefined) {
    // shades = [computeLevelShade(parseRgb(classFill), level)];
    const levelOneColor = classDef?.level1 ? readRgb(classDef.level1) : undefined;
    const levelFiveColor = classDef?.level5 ? readRgb(classDef.level5) : undefined;
    const shades = [computeLevelFill(parseRgb(classFill), level, levelOneColor, levelFiveColor)];
    return { shades, fill: buildCssColor(shades[0]) };
}

function markLeveledNode(nodeEl: SVGGElement, level: number, classDef: ClassDef | undefined) {
    const shapes = nodeEl.querySelectorAll<SVGElement>('rect, path, polygon');
    const classFill = getComputedStyle(shapes[0]).fill;
    const isHatched = classFill.startsWith('url(');
    const { shades, fill } = isHatched ? buildHatchedFill(level) : buildPlainFill(classFill, level, classDef);
    // Inline and important: the class style of Mermaid is inline and important too.
    for (const shape of shapes)
        shape.style.setProperty('fill', fill, 'important');
    nodeEl.dataset.level = String(level);
    nodeEl.style.setProperty('--level-border', `${getLevelBorderBasePx() + level}px`);
    nodeEl.style.setProperty('--level-text', buildCssColor(selectLevelTextColor(shades)));
}

function markNode(nodeEl: SVGGElement, graph: EditorGraph, classIndex: ClassStyleIndex) {
    const nodeId = getNodeId(nodeEl);
    // const level = graph.nodes.get(getNodeId(nodeEl))?.level;
    const level = graph.nodes.get(nodeId)?.level;
    const classDef = classIndex.defsByName.get(classIndex.assignments.get(nodeId) ?? '');
    if (classDef?.isLevelsOff) {
        if (classDef.level5)
            applyLevelFiveFill(nodeEl, classDef.level5);
        return;
    }
    if (!level)
        return;
    markLeveledNode(nodeEl, level, classDef);
}

// Gives each leveled block its shade, border width, and readable text color.
export function applyNodeLevelMarks(graph: EditorGraph) {
    const classIndex = buildClassStyleIndex(codeBox.value);
    for (const nodeEl of diagramBox.querySelectorAll<SVGGElement>('g.node'))
        markNode(nodeEl, graph, classIndex);
}
