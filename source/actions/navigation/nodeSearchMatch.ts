import { parseEditorGraph } from '../../model/editorGraphParse.ts';
import { codeBox } from '../../app/dom.ts';
import { selectMatchInSourceEditor } from '../../views/editor-drawer/sourceLines.ts';
import { findNodeIdAtMatch } from '../../model/sourceSearch.ts';
import { findNoBlockReason } from '../../model/notInDiagramReason.ts';
import type { SearchMatch } from '../../model/sourceSearch.ts';
import { hideNotInDiagramPopup, openNotInDiagramPopup } from '../../views/main-diagram/notInDiagramPopup.ts';

// Retired: the search is now a plain text search of the source editor, so a parse error cannot break it.

export function findNodeIdOfSearchMatch(match: SearchMatch) {
    hideNotInDiagramPopup();
    selectMatchInSourceEditor(match);
    const { graph, problems } = parseEditorGraph(codeBox.value);
    const hasParseError = problems.length > 0;
    if (hasParseError)
        return undefined;
    const id = findNodeIdAtMatch(codeBox.value, graph, match);
    if (!id)
        openNotInDiagramPopup(findNoBlockReason(codeBox.value, match));
    return id;
}
