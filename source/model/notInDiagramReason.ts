import { getClassDefLinePattern, getClassLinePattern, isCommented } from './classLines.ts';
import type { SearchMatch } from './sourceSearch.ts';

// Why the diagram draws no block for a search match. Static members, because erasableSyntaxOnly refuses enum syntax.
export class NotInDiagramReason {
    private static instance = new NotInDiagramReason();
    public static readonly Comment = "comment";
    public static readonly HiddenByViewType = "hidden by view type";
    public static readonly ClassLine = "class line";
    public static readonly StyleLine = "style line";
    public static readonly SubgraphLine = "subgraph line";
    public static readonly NotABlock = "not a block";

    private constructor() {}

    public static getInstance(): NotInDiagramReason {
        return NotInDiagramReason.instance;
    }
}

function getTrimmedLineAtMatch(source: string, match: SearchMatch) {
    const lineIndex = source.slice(0, match.start).split('\n').length - 1;
    const lines = source.split('\n');
    return lines[lineIndex].trim();
}

function findClassLineReason(line: string) {
    const isClassLine = getClassLinePattern().test(line);
    if (isClassLine)
        return NotInDiagramReason.ClassLine;
    const isClassDefLine = getClassDefLinePattern().test(line);
    if (isClassDefLine)
        return NotInDiagramReason.ClassLine;
    return undefined;
}

function findStyleOrSubgraphLineReason(line: string) {
    const isStyleLine = line.startsWith('style ');
    if (isStyleLine)
        return NotInDiagramReason.StyleLine;
    const isSubgraphLine = line.startsWith('subgraph ');
    if (isSubgraphLine)
        return NotInDiagramReason.SubgraphLine;
    return undefined;
}

// For a match that names no block.
export function findNoBlockReason(source: string, match: SearchMatch) {
    const line = getTrimmedLineAtMatch(source, match);
    const isLineCommented = isCommented(line);
    if (isLineCommented)
        return NotInDiagramReason.Comment;
    const classLineReason = findClassLineReason(line);
    if (classLineReason)
        return classLineReason;
    const styleOrSubgraphReason = findStyleOrSubgraphLineReason(line);
    if (styleOrSubgraphReason)
        return styleOrSubgraphReason;
    return NotInDiagramReason.NotABlock;
}
