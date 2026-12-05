import type { EditorGraph, EditorNode } from '../../model/editor-types.ts';
import { buildClassStyleIndex, findNodeStyle, type ClassStyleIndex } from '../../model/class-style-index.ts';
import { getNodeAlign } from '../../model/node-align.ts';

// Rebuilt once per renderPhone() call (see bottom of phone-html.ts) instead of per row.
class PhoneClassIndexHolder {
    private static instance: PhoneClassIndexHolder | undefined;
    public classIndex: ClassStyleIndex = { assignments: new Map(), defsByName: new Map() };

    private constructor() {}

    public static getInstance(): PhoneClassIndexHolder {
        if (!PhoneClassIndexHolder.instance)
            PhoneClassIndexHolder.instance = new PhoneClassIndexHolder();
        return PhoneClassIndexHolder.instance;
    }
}

export function refreshPhoneClassIndex(sourceText: string) {
    PhoneClassIndexHolder.getInstance().classIndex = buildClassStyleIndex(sourceText);
}

// Color now comes from the node's mermaid class, not state.typeColors/state.nodeTypes.
export function getPhoneNodeAppearance(node: EditorNode, graph: EditorGraph) {
    const unclassedPhoneStyle = 'background:repeating-linear-gradient(45deg, #f4b4b4 0 8px, #fde8e8 8px 16px)';
    const classStyle = findNodeStyle(PhoneClassIndexHolder.getInstance().classIndex, node.id);
    const textAlignStyle = `;text-align:${getNodeAlign(graph.lines, node.id).justification}`;
    if (!classStyle)
        return { boxStyle: unclassedPhoneStyle + textAlignStyle, labelStyle: '' };
    return { boxStyle: `background:${classStyle.fill};border:2px solid ${classStyle.stroke}${textAlignStyle}`, labelStyle: '' };
}
