import { buildSourceWithAssignedClass } from './classAssignment.ts';
import { buildSourceWithCreatedClass } from './classDefLines.ts';
import { getDefaultClassLines, parseClassDefs } from './classLines.ts';
import { findClassDef } from './classLookup.ts';
import { parseEditorGraph } from './editorGraphParse.ts';

export enum AddedNodeClassName {
    Decision = 'Decision',
    YesPath = 'Yes-path',
    NoPath = 'No-path',
    Information = 'information',
}

export function listMissingDefaultClassNames(source: string) {
    const missingNames: string[] = [];
    for (const name of Object.values(AddedNodeClassName)) {
        const isMissing = !findClassDef(source, name);
        if (isMissing)
            missingNames.push(name);
    }
    return missingNames;
}

export function buildSourceWithDefaultClassDefs(source: string, names: string[]) {
    let result = source;
    for (const def of parseClassDefs(getDefaultClassLines().join('\n'))) {
        const isWanted = names.includes(def.name);
        if (isWanted)
            result = buildSourceWithCreatedClass(result, def.name, def.fill, def.stroke);
    }
    return result;
}

function listClassNamesOfNewNodePatterns() {
    return [
        { pattern: /^Q_CHOICE_.+_Y$/, className: AddedNodeClassName.YesPath },
        { pattern: /^Q_CHOICE_.+_N$/, className: AddedNodeClassName.NoPath },
        { pattern: /^Q_NEW_\d+$/, className: AddedNodeClassName.Decision },
        { pattern: /^B_NEW_\d+$/, className: AddedNodeClassName.Information },
    ];
}

function getClassNameOfNewNode(nodeId: string) {
    for (const { pattern, className } of listClassNamesOfNewNodePatterns()) {
        const isMatch = pattern.test(nodeId);
        if (isMatch)
            return className;
    }
    return null;
}

export function buildSourceWithAddedNodeClasses(sourceBefore: string, sourceAfter: string) {
    const idsBefore = parseEditorGraph(sourceBefore).graph.nodes;
    let result = sourceAfter;
    for (const nodeId of parseEditorGraph(sourceAfter).graph.nodes.keys()) {
        const isNewNode = !idsBefore.has(nodeId);
        if (!isNewNode)
            continue;
        const className = getClassNameOfNewNode(nodeId);
        if (className)
            result = buildSourceWithAssignedClass(result, nodeId, className);
    }
    return result;
}
