import { parsePropsLine } from './node-props.ts';
import { buildClassStyleIndex } from './class-style-index.ts';

export type Rgb = [number, number, number];

function getHighestLevel() {
    return 5;
}

// A dark grey: a lighter grey drops the text of a hatched level 1 block below contrast 4.5.
function getDilutingColor(): Rgb {
    return [38, 38, 38];
}

// The share of the class color at level 1.
function getLowestLevelColorShare() {
    return 0.4;
}

// Each level above level 1 adds the same share, up to all of it at level 5.
function getColorShareStep() {
    return (1 - getLowestLevelColorShare()) / (getHighestLevel() - 1);
}
// // The badge font at level n is this size plus n px.
// const BADGE_BASE_FONT_PX = 9;

// A quoted or plain text in [ ], { }, {{ }} or ([ ]).
function getDeclarationPattern() {
    return /^(\s*)([A-Za-z0-9_]+)(\[|\{\{?|\(\[)("?)(.*?)\4(\]\)|\]|\}\}?)\s*$/;
}

export function computeLevelShade(color: Rgb, level: number): Rgb {
    const dilutingColor = getDilutingColor();
    const share = getLowestLevelColorShare() + (level - 1) * getColorShareStep();
    const shade: number[] = [];
    for (const [place, channel] of color.entries()) {
        shade.push(Math.round(channel * share + dilutingColor[place] * (1 - share)));
    }
    return shade as Rgb;
}

// An even mix from the level 1 color to the level 5 color.
export function computeLevelFill(classColor: Rgb, level: number, levelOneColor = computeLevelShade(classColor, 1), levelFiveColor = classColor): Rgb {
    const share = (level - 1) / (getHighestLevel() - 1);
    const fill: number[] = [];
    for (const [place, channel] of levelOneColor.entries()) {
        fill.push(Math.round(channel + (levelFiveColor[place] - channel) * share));
    }
    return fill as Rgb;
}

function computeLinearChannel(channel: number) {
    const part = channel / 255;
    return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
}

// The relative luminance of WCAG 2.
function computeLuminance(color: Rgb) {
    const linearChannels: number[] = [];
    for (const channel of color) {
        linearChannels.push(computeLinearChannel(channel));
    }
    const [red, green, blue] = linearChannels;
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function computeContrastRatio(first: Rgb, second: Rgb) {
    const firstLuminance = computeLuminance(first);
    const secondLuminance = computeLuminance(second);
    const lighter = Math.max(firstLuminance, secondLuminance);
    const darker = Math.min(firstLuminance, secondLuminance);
    return (lighter + 0.05) / (darker + 0.05);
}

function computeLowestContrast(text: Rgb, backgrounds: Rgb[]) {
    let lowestContrast = Infinity;
    for (const background of backgrounds) {
        lowestContrast = Math.min(lowestContrast, computeContrastRatio(text, background));
    }
    return lowestContrast;
}

// Black or white: the one with the higher lowest contrast on these backgrounds.
export function selectLevelTextColor(backgrounds: Rgb[]): Rgb {
    const black: Rgb = [0, 0, 0];
    const white: Rgb = [255, 255, 255];
    return computeLowestContrast(black, backgrounds) >= computeLowestContrast(white, backgrounds) ? black : white;
}

// The look is in main-diagram-markup.ts: Mermaid reads "#fff;" in a label as an entity.
function buildLevelBadge(level: number) {
    // const style = `display:block;width:fit-content;margin:0 auto 2px;padding:0 5px;border:1px solid #fff;border-radius:8px;background:#1a1a1a;color:#fff;font-size:${BADGE_BASE_FONT_PX + level}px;font-weight:bold;line-height:1.3;white-space:nowrap`;
    // return `<div class='level-badge' style='${style}'>⇧${level}</div>`;
    return `<div class='level-badge level-badge-${level}'>⇧${level}</div>`;
}

function collectBlockLevels(lines: string[]) {
    const levels = new Map<string, number>();
    for (const line of lines) {
        const props = parsePropsLine(line);
        if (props?.level)
            levels.set(props.blockId, props.level);
    }
    return levels;
}

function buildBadgedLine(line: string, levels: Map<string, number>, classIndex: ReturnType<typeof buildClassStyleIndex>) {
    const declaration = line.match(getDeclarationPattern());
    if (!declaration)
        return line;
    const level = levels.get(declaration[2]);
    if (!level)
        return line;
    const [, indent, id, open, , label, close] = declaration;
    const className = classIndex.assignments.get(id) ?? '';
    const classDefinition = classIndex.defsByName.get(className);
    if (classDefinition?.isLevelsOff)
        return line;
    return `${indent}${id}${open}"${buildLevelBadge(level)}${label}"${close}`;
}

// Only the render path uses this text: the badge is block text, so no arrow covers it.
export function buildSourceWithLevelBadges(source: string) {
    const lines = source.split('\n');
    const levels = collectBlockLevels(lines);
    const classIndex = buildClassStyleIndex(source);
    const badgedLines: string[] = [];
    for (const line of lines) {
        badgedLines.push(buildBadgedLine(line, levels, classIndex));
    }
    return badgedLines.join('\n');
}
