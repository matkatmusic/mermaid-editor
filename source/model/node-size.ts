import { getNodeAlign } from './node-align.ts';
import { CODE_BLOCK_STYLE } from './label-code.ts';
import { buildSourceWithNodeProps, parsePropsLine } from './node-props.ts';
import type { Alignment, Justification, NodeAlign } from './node-align.ts';
import type { NodeProps } from './node-props.ts';

// Mermaid (neo look) draws a rectangle 16 px wider and 12 px higher per side, a hexagon 16 and 35.  Each label gets a negative margin that takes it all back except the text padding.  Hexagon label margin: 11 px per side keeps a one-line label at 2 px or more.
function getBlockPaddings() {
    return { textPadding: 4, mermaidPaddingX: 16, mermaidRectPaddingY: 12, mermaidHexagonPaddingY: 35, hexagonLabelMarginY: 11 };
}
export const LABEL_MARGIN_X = getBlockPaddings().mermaidPaddingX - getBlockPaddings().textPadding;
function getRectLabelMargin() {
    return `-${getBlockPaddings().mermaidRectPaddingY - getBlockPaddings().textPadding}px -${LABEL_MARGIN_X}px`;
}
function getHexagonLabelMargin() {
    return `-${getBlockPaddings().hexagonLabelMarginY}px -${LABEL_MARGIN_X}px`;
}
// The outer box of a block is its text box plus this much; both test files pin both numbers.
export const NODE_PADDING_WIDTH = 2 * getBlockPaddings().textPadding;
export const NODE_PADDING_HEIGHT = 2 * getBlockPaddings().textPadding;
// A hexagon is drawn this much higher than its text box; its points add this fraction of the outer height to the width.
export const HEXAGON_PADDING_HEIGHT = 2 * (getBlockPaddings().mermaidHexagonPaddingY - getBlockPaddings().hexagonLabelMarginY);
export const HEXAGON_POINTS_WIDTH_RATIO = 4 / 7;

export interface NodeSize { id: string; width: number; height: number }

function getFlexJustifyContent(): Record<Justification, string> {
    return { left: 'flex-start', center: 'center', right: 'flex-end' };
}
function getFlexAlignItems(): Record<Alignment, string> {
    return { top: 'flex-start', center: 'center', bottom: 'flex-end' };
}

function getSizeLinePattern() {
    return /^%% ==size==: ([A-Za-z0-9_]+) (\d+) (\d+)$/;
}
function getDeclarationPattern() {
    return /^(\s*)([A-Za-z0-9_]+)(\[|\{\{)"(.*)"(\]|\}\})\s*$/;
}
function getDiamondDeclarationPattern() {
    return /^(\s*[A-Za-z0-9_]+)\{"(.*)"\}\s*$/;
}

// Mermaid cuts the spaces at both ends of a label. A diamond has no size wrapper, so a div keeps them.
function buildDiamondLineKeepingSpaces(line: string) {
    const diamond = line.match(getDiamondDeclarationPattern());
    if (!diamond)
        return line;
    const [, declarationStart, label] = diamond;
    const labelHasNoEdgeSpaces = label === label.trim();
    if (labelHasNoEdgeSpaces)
        return line;
    return `${declarationStart}{"<div>${label}</div>"}`;
}

export function parseSizeLine(line: string): NodeSize | null {
    const match = line.trim().match(getSizeLinePattern());
    if (!match)
        return null;
    return { id: match[1], width: Number(match[2]), height: Number(match[3]) };
}

// export function buildSizeLine(id: string, width: number, height: number) {
//     return `${SIZE_PREFIX} ${id} ${width} ${height}`;
// }

export function buildSourceWithoutNodeSize(source: string, id: string) {
    // const keptLines: string[] = [];
    // for (const line of source.split('\n')) {
    //     const size = parseSizeLine(line);
    //     const isOldLineOfNode = size?.id === id;
    //     if (!isOldLineOfNode)
    //         keptLines.push(line);
    // }
    // return keptLines.join('\n');
    return buildSourceWithNodeProps(source, id, { width: undefined, height: undefined });
}

// The one function that sets a node's size; the drag resize of tasks 89 and 90 calls it too.
export function buildSourceWithNodeSize(source: string, id: string, width: number, height: number) {
    // const body = buildSourceWithoutNodeSize(source, id).replace(/\s+$/, '');
    // return `${body}\n${buildSizeLine(id, width, height)}`;
    return buildSourceWithNodeProps(source, id, { width, height });
}

interface NodeLayoutProps {
    sizes: Map<string, NodeSize>;
    aligns: Map<string, NodeAlign>;
    storedJustifications: Map<string, Justification | undefined>;
}

function addNodeSizeIfComplete(sizes: Map<string, NodeSize>, props: NodeProps) {
    if (props.width === undefined)
        return;
    if (props.height === undefined)
        return;
    sizes.set(props.blockId, { id: props.blockId, width: props.width, height: props.height });
}

function collectNodeLayoutProps(lines: string[]): NodeLayoutProps {
    const sizes = new Map<string, NodeSize>();
    const aligns = new Map<string, NodeAlign>();
    const storedJustifications = new Map<string, Justification | undefined>();
    for (const line of lines) {
        const props = parsePropsLine(line);
        if (!props)
            continue;
        storedJustifications.set(props.blockId, props.justification);
        addNodeSizeIfComplete(sizes, props);
        aligns.set(props.blockId, getNodeAlign([line], props.blockId));
    }
    return { sizes, aligns, storedJustifications };
}

function getLabelJustification(label: string, storedJustification: Justification | undefined): Justification {
    // This label comes after buildSourceWithCodeTags, so a code fence is a code tag here.
    const hasCodeBlock = label.includes(CODE_BLOCK_STYLE);
    const defaultJustification = hasCodeBlock ? 'left' : 'center';
    return storedJustification ?? defaultJustification;
}

function buildUnsizedLabelLine(declaration: RegExpMatchArray, labelMargin: string, justification: Justification) {
    const [, indent, id, open, label, close] = declaration;
    // Without a size line the label is as big as its text; only its line justification shows.
    let style = `margin:${labelMargin}`;
    // if (align) {
    //     if (align.justification !== 'center')
    //         style += `;text-align:${align.justification}`;
    // }
    if (justification !== 'center')
        style += `;text-align:${justification}`;
    return `${indent}${id}${open}"<div style='${style}'>${label}</div>"${close}`;
}

function getWrapperSize(size: NodeSize, isHexagon: boolean) {
    if (isHexagon) {
        const width = Number((size.width - NODE_PADDING_WIDTH - HEXAGON_POINTS_WIDTH_RATIO * size.height).toFixed(2));
        return { width, height: size.height - HEXAGON_PADDING_HEIGHT };
    }
    return { width: size.width - NODE_PADDING_WIDTH, height: size.height - NODE_PADDING_HEIGHT };
}

function buildSizedLabelLine(declaration: RegExpMatchArray, size: NodeSize, align: NodeAlign | undefined, labelMargin: string, justification: Justification) {
    const [, indent, id, open, label, close] = declaration;
    const wrapperSize = getWrapperSize(size, open === '{{');
    // const justification = align?.justification ?? 'center';
    const alignment = align?.alignment ?? 'center';
    const style = `display:flex;align-items:${getFlexAlignItems()[alignment]};justify-content:${getFlexJustifyContent()[justification]};width:max(${wrapperSize.width}px,25ch);min-height:max(${wrapperSize.height}px,2lh);white-space:normal;margin:${labelMargin}`;
    const labelOpen = justification === 'center' ? '<div>' : `<div style='text-align:${justification}'>`;
    return `${indent}${id}${open}"<div style='${style}'>${labelOpen}${label}</div></div>"${close}`;
}

function buildWrappedLine(line: string, layoutProps: NodeLayoutProps) {
    const declaration = line.match(getDeclarationPattern());
    if (!declaration) {
        // wrappedLines.push(line);
        return buildDiamondLineKeepingSpaces(line);
    }
    const [, , id, open, label] = declaration;
    const labelMargin = open === '{{' ? getHexagonLabelMargin() : getRectLabelMargin();
    const justification = getLabelJustification(label, layoutProps.storedJustifications.get(id));
    const size = layoutProps.sizes.get(id);
    if (!size)
        return buildUnsizedLabelLine(declaration, labelMargin, justification);
    return buildSizedLabelLine(declaration, size, layoutProps.aligns.get(id), labelMargin, justification);
}

// Only the render path uses this text. Each size wrapper has a width of at least 25 "0" characters and a height of at least 2 text rows.
export function buildSourceWithSizeWrappers(source: string) {
    const lines = source.split('\n');
    // if (sizes.size === 0 && aligns.size === 0)
    //     return source;
    const layoutProps = collectNodeLayoutProps(lines);
    const wrappedLines: string[] = [];
    for (const line of lines)
        wrappedLines.push(buildWrappedLine(line, layoutProps));
    return wrappedLines.join('\n');
}
