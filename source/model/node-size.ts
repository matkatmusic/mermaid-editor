import { getNodeAlign } from './node-align.ts';
import { getCodeBlockStyle } from './labelCode.ts';
import { parsePropsLine } from './nodeProps.ts';
import type { Alignment, Justification, NodeAlign } from './node-align.ts';
import type { NodeProps } from './nodeProps.ts';

// Mermaid (neo look) draws a rectangle 16 px wider and 12 px higher per side.
// It draws a hexagon 16 px wider and 35 px higher per side.
// Each label gets a negative margin that takes it all back except the text padding.
// Hexagon label margin: 11 px per side keeps a one-line label at 2 px or more.
function getBlockPaddings() {
    return { textPadding: 4, mermaidPaddingX: 16, mermaidRectPaddingY: 12, mermaidHexagonPaddingY: 35, hexagonLabelMarginY: 11 };
}
export function getLabelMarginX() {
    return getBlockPaddings().mermaidPaddingX - getBlockPaddings().textPadding;
}
function getRectLabelMargin() {
    return `-${getBlockPaddings().mermaidRectPaddingY - getBlockPaddings().textPadding}px -${getLabelMarginX()}px`;
}
function getHexagonLabelMargin() {
    return `-${getBlockPaddings().hexagonLabelMarginY}px -${getLabelMarginX()}px`;
}
// The outer box of a block is its text box plus this much; both test files pin both numbers.
export function getNodePaddingWidth() {
    return 2 * getBlockPaddings().textPadding;
}
export function getNodePaddingHeight() {
    return 2 * getBlockPaddings().textPadding;
}
// A hexagon is drawn this much higher than its text box.
// Its points add this fraction of the outer height to the width.
export function getHexagonPaddingHeight() {
    return 2 * (getBlockPaddings().mermaidHexagonPaddingY - getBlockPaddings().hexagonLabelMarginY);
}
export function getHexagonPointsWidthRatio() {
    return 4 / 7;
}

export interface NodeSize { id: string; width: number; height: number }

function getFlexJustifyContent(): Record<Justification, string> {
    return { left: 'flex-start', center: 'center', right: 'flex-end' };
}
function getFlexAlignItems(): Record<Alignment, string> {
    return { top: 'flex-start', center: 'center', bottom: 'flex-end' };
}

function getDeclarationPattern() {
    return /^(\s*)([A-Za-z0-9_]+)(\[|\{\{)"(.*)"(\]|\}\})\s*$/;
}
function getDiamondDeclarationPattern() {
    return /^(\s*[A-Za-z0-9_]+)\{"(.*)"\}\s*$/;
}

// Mermaid cuts the spaces at both ends of a label.
// A diamond has no size wrapper, so a div keeps them.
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
    const hasCodeBlock = label.includes(getCodeBlockStyle());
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
        const width = Number((size.width - getNodePaddingWidth() - getHexagonPointsWidthRatio() * size.height).toFixed(2));
        return { width, height: size.height - getHexagonPaddingHeight() };
    }
    return { width: size.width - getNodePaddingWidth(), height: size.height - getNodePaddingHeight() };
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

// Only the render path uses this text.
// Each size wrapper has a width of at least 25 "0" characters.
// It also has a height of at least 2 text rows.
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
