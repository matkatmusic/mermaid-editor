import { parseEditorGraph } from '../../model/editorGraphParse.ts';
import { codeBox } from '../../app/dom.ts';
import { selectMatchInSourceEditor } from '../../views/editor-drawer/sourceLines.ts';
// import { findNodeIdAtMatch, findShownMatchIndex, findSourceMatches } from '../../model/sourceSearch.ts';
import { findNodeIdAtMatch } from '../../model/sourceSearch.ts';
import { findNoBlockReason } from '../../model/not-in-diagram-reason.ts';
import type { SearchMatch } from '../../model/sourceSearch.ts';
import { hideNotInDiagramPopup, openNotInDiagramPopup } from '../../views/main-diagram/notInDiagramPopup.ts';

// Retired: the search is now a plain text search of the source editor, so a parse error cannot break it.
// function findMatchingNodes(graph: EditorGraph, query: string) {
//   const matches: EditorNode[] = [];
//   if (query === '')
//     return matches;
//   const needle = query.toLowerCase();
//   for (const node of graph.nodes.values()) {
//     const idMatches = node.id.toLowerCase().includes(needle);
//     const labelMatches = node.label.toLowerCase().includes(needle);
//     const isMatch = idMatches || labelMatches;
//     if (isMatch)
//       matches.push(node);
//   }
//   matches.sort(compareNodesByLine);
//   return matches;
// }

export function findNodeIdOfSearchMatch(match: SearchMatch) {
    hideNotInDiagramPopup();
    selectMatchInSourceEditor(match);
    const { graph, problems } = parseEditorGraph(codeBox.value);
    const hasParseError = problems.length > 0;
    if (hasParseError)
        return undefined;
    // const id = findNodeIdAtMatch(graph, match);
    const id = findNodeIdAtMatch(codeBox.value, graph, match);
    if (!id)
        openNotInDiagramPopup(findNoBlockReason(codeBox.value, match));
    return id;
}
