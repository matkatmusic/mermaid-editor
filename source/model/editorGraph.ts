import { EditorValidationError } from './editorTypes.ts';
import type { EditorGraph } from './editorTypes.ts';
import { codeBox } from '../app/dom.ts';
import { reportEditorValidationError } from '../views/main-diagram/renderHelpers.ts';
import { parseEditorGraph } from './editorGraphParse.ts';

// Retired old-name aliases: every caller now imports from editor-parse.ts, editor-metadata.ts and getEditorGraph.

// Moved to editor-graph-parse.ts so the command-line checker can run without the DOM.

export function getEditorGraph(): EditorGraph {
    const { graph, problems } = parseEditorGraph(codeBox.value);
    if (problems.length) {
        const error = new EditorValidationError(problems);
        reportEditorValidationError(error);
        throw error;
    }
    return graph;
}

