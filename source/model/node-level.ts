import { parsePropsLine } from './node-props.ts';
import { buildClassStyleIndex } from './class-style-index.ts';

export type Rgb = [number, number, number];

const HIGHEST_LEVEL = 5;
// A dark grey. A lighter grey puts the text of a hatched level 1 block below a contrast of 4.5.
const DILUTING_COLOR: Rgb = [38, 38, 38];
// The share of the class color at level 1; each level above adds the same step, up to all of it at level 5.
const LOWEST_LEVEL_COLOR_SHARE = 0.4;
const COLOR_SHARE_STEP = (1 - LOWEST_LEVEL_COLOR_SHARE) / (HIGHEST_LEVEL - 1);
// // The badge font at level n is this size plus n px.
// const BADGE_BASE_FONT_PX = 9;

// A quoted or plain text in [ ], { }, {{ }} or ([ ]).
const DECLARATION_PATTERN = /^(\s*)([A-Za-z0-9_]+)(\[|\{\{?|\(\[)("?)(.*?)\4(\]\)|\]|\}\}?)\s*$/;

export function computeLevelShade(color: Rgb, level: number): Rgb {
    const share = LOWEST_LEVEL_COLOR_SHARE + (level - 1) * COLOR_SHARE_STEP;
    return color.map((channel, place) => Math.round(channel * share + DILUTING_COLOR[place] * (1 - share))) as Rgb;
}

// An even mix from the level 1 color to the level 5 color. A color that the user did not pick follows the class color.
export function computeLevelFill(classColor: Rgb, level: number, levelOneColor = computeLevelShade(classColor, 1), levelFiveColor = classColor): Rgb {
    const share = (level - 1) / (HIGHEST_LEVEL - 1);
    return levelOneColor.map((channel, place) => Math.round(channel + (levelFiveColor[place] - channel) * share)) as Rgb;
}

// The relative luminance of WCAG 2.
function computeLuminance(color: Rgb) {
    const [red, green, blue] = color.map((channel) => {
        const part = channel / 255;
        return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function computeContrastRatio(first: Rgb, second: Rgb) {
    const [lighter, darker] = [computeLuminance(first), computeLuminance(second)].sort((a, b) => b - a);
    return (lighter + 0.05) / (darker + 0.05);
}

// Black or white: the one whose lowest contrast on these background colors is higher.
export function chooseLevelTextColor(backgrounds: Rgb[]): Rgb {
    const black: Rgb = [0, 0, 0];
    const white: Rgb = [255, 255, 255];
    const lowestContrast = (text: Rgb) => Math.min(...backgrounds.map((background) => computeContrastRatio(text, background)));
    return lowestContrast(black) >= lowestContrast(white) ? black : white;
}

// The look is in main-diagram-markup.ts: Mermaid reads "#fff;" in a label as an entity and cuts characters of an inline style.
function buildLevelBadge(level: number) {
    // const style = `display:block;width:fit-content;margin:0 auto 2px;padding:0 5px;border:1px solid #fff;border-radius:8px;background:#1a1a1a;color:#fff;font-size:${BADGE_BASE_FONT_PX + level}px;font-weight:bold;line-height:1.3;white-space:nowrap`;
    // return `<div class='level-badge' style='${style}'>⇧${level}</div>`;
    return `<div class='level-badge level-badge-${level}'>⇧${level}</div>`;
}

// Only the render path uses this text. The badge is part of the block text, so Mermaid makes room for it and no arrow covers it.
export function buildSourceWithLevelBadges(source: string) {
    const lines = source.split('\n');
    const levels = new Map<string, number>();
    for (const line of lines) {
        const props = parsePropsLine(line);
        if (props?.level)
            levels.set(props.blockId, props.level);
    }
    const classIndex = buildClassStyleIndex(source);
    const badgedLines: string[] = [];
    for (const line of lines) {
        const declaration = line.match(DECLARATION_PATTERN);
        const level = declaration ? levels.get(declaration[2]) : undefined;
        if (!level) {
            badgedLines.push(line);
            continue;
        }
        const [, indent, id, open, , label, close] = declaration!;
        const className = classIndex.assignments.get(id) ?? '';
        if (classIndex.defsByName.get(className)?.isLevelsOff) {
            badgedLines.push(line);
            continue;
        }
        badgedLines.push(`${indent}${id}${open}"${buildLevelBadge(level)}${label}"${close}`);
    }
    return badgedLines.join('\n');
}
