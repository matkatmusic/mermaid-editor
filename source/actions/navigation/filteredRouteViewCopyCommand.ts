import { copyPathCommandBtn, copyDownstreamCommandBtn } from '../../app/dom.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { buildPathDiagram, formatPathNumber } from '../../model/path-diagram.ts';
import { findRouteDigits, listViewDigits } from '../../model/pathPrintedRoute.ts';
import { state } from '../../app/state.ts';

// Copies the command that prints the path on screen with print-path.ts.
async function copyPrintCommand(pathNumber: string, options: string) {
    await navigator.clipboard.writeText(`bun mermaid-editor/source/command-line/printPath.ts "${state.loadedPath}" --path ${pathNumber}${options}`);
}

function copyOnePathCommand() {
    const view = state.filteredRouteView!;
    const diagram = buildPathDiagram(getEditorGraph());
    copyPrintCommand(formatPathNumber(listViewDigits(view, diagram)), '');
}

function copyDownstreamCommand() {
    const view = state.filteredRouteView!;
    const diagram = buildPathDiagram(getEditorGraph());
    const latestId = view.clickedIds[view.clickedIds.length - 1];
    // copyPrintCommand(formatPathNumber(findRouteDigits(diagram, view.protectedIds)), ` --to ${latestId} --includeAfter`);
    // The button is disabled when no path number draws the route.
    copyPrintCommand(formatPathNumber(findRouteDigits(diagram, view.protectedIds)!), ` --to ${latestId} --includeAfter`);
}

export function registerFilteredRouteViewCopyCommandListeners() {
    copyPathCommandBtn.addEventListener('click', copyOnePathCommand);
    copyDownstreamCommandBtn.addEventListener('click', copyDownstreamCommand);
}
