import { codeBox, outputBox } from '../../app/dom.ts';
import { getEditorGraph } from '../../model/editorGraph.ts';
import { updateDecisionCounter } from '../../actions/navigation/decisionNav.ts';
import { clearInvalidPhonePreview } from '../../actions/navigation/phonePathSelection.ts';
import { parseEdges } from '../../model/diagramSource.ts';
import { filterToFunctions } from '../../model/functionRouting.ts';
import { moveClassLinesToEnd } from '../../model/classLines.ts';
import { getSliceIds } from '../../model/graphSlice.ts';
// import { phonePath, state } from '../../app/state.ts';
import { getPhonePath, getState } from '../../app/state.ts';
// import { buildSourceWithCodeTags } from '../../model/labelCode.ts';
import { buildSourceWithCodeTags, buildSourceWithSpareSemicolons } from '../../model/labelCode.ts';
// import { buildSourceWithSizeWrappers } from '../../model/node-size.ts';
import { buildSourceWithSizeWrappers } from '../../model/nodeSize.ts';
import { isDarkTheme } from './mermaidOptions.ts';
import { clearStalePhonePath, findBottomQuestionId } from './phonePathBottomQuestion.ts';
import { buildSourceWithLevelBadges } from '../../model/nodeLevel.ts';
// import { buildSourceWithoutClassLevelColors } from '../../model/class-source.ts';
import { buildSourceWithoutClassLevelKeys } from '../../model/classDefStyles.ts';
import { buildMainViewSource } from '../../actions/navigation/filteredRouteViewSource.ts';
import { splitEditorMetadata } from '../../model/editorMetadata.ts';

export interface DiagramDraw {
    graph: ReturnType<typeof getEditorGraph>;
    phoneEdges: ReturnType<typeof parseEdges>;
    mainSource: string;
    sourceKey: string;
    isKeptDrawing: boolean;
    renderId: number;
    viewport: { left: number; top: number };
}

// What the diagram on screen is drawn from, and its SVG text.
export class RenderedDiagramMemory {
    private static instance: RenderedDiagramMemory | null = null;
    public drawnKey = '';
    public drawnSvg = '';
    public isStarted = false;

    private constructor() {}

    public static getInstance(): RenderedDiagramMemory {
        if (RenderedDiagramMemory.instance === null) {
            RenderedDiagramMemory.instance = new RenderedDiagramMemory();
        }
        return RenderedDiagramMemory.instance;
    }
}

function updatePhoneStateAndGetEdges(graph: ReturnType<typeof getEditorGraph>) {
    clearInvalidPhonePreview(graph);
    updateDecisionCounter(graph);
    const edges = parseEdges(codeBox.value);
    const phonePath = getPhonePath();
    clearStalePhonePath(phonePath, edges);
    return edges;
}

function updateBottomQuestion(graph: ReturnType<typeof getEditorGraph>, edges: ReturnType<typeof parseEdges>) {
    // state.currentBottomQ is kept for the main-view decision-focus and preview (decision-nav.ts, editor-events.ts).
    // const ids = edges.length > 0 ? sliceIds(edges) : [];
    const state = getState();
    const phonePath = getPhonePath();
    const ids = edges.length > 0 ? getSliceIds(edges, state, phonePath) : [];
    state.currentBottomQ = findBottomQuestionId(graph, edges, ids, state.phoneFocusNodeId);
}

function buildMainSource(viewSource: string) {
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithCodeTags(moveClassLinesToEnd(state.functionsOnly ? filterToFunctions(codeBox.value) : codeBox.value)));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithCodeTags(moveClassLinesToEnd(buildMainViewSource(graph))));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource)));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource))));
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(buildSourceWithoutClassLevelColors(viewSource)))));
    // The keys come out after the badges: the badges read the levels toggle of each class.
    // const mainSource = buildSourceWithSizeWrappers(buildSourceWithoutClassLevelKeys(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource)))));
    const mainSource = buildSourceWithSpareSemicolons(buildSourceWithSizeWrappers(buildSourceWithoutClassLevelKeys(buildSourceWithLevelBadges(buildSourceWithCodeTags(moveClassLinesToEnd(viewSource))))));
    return mainSource;
}

function computeSourceKey(mainSource: string) {
    // Click view lines are cut off. codeBox is in the key too: the marks read keys that mainSource lacks.
    return JSON.stringify([isDarkTheme(), splitEditorMetadata(codeBox.value).source, splitEditorMetadata(mainSource).source]);
}

export function createDiagramDraw(): DiagramDraw {
    const graph = getEditorGraph();
    const edges = updatePhoneStateAndGetEdges(graph);
    // A view sets the phone path here, so this runs before sliceIds reads it.
    const viewSource = buildMainViewSource(graph);
    updateBottomQuestion(graph, edges);
    const mainSource = buildMainSource(viewSource);
    const state = getState();
    const phoneEdges = state.functionsOnly ? parseEdges(filterToFunctions(codeBox.value)) : edges;
    const viewport = { left: outputBox.scrollLeft, top: outputBox.scrollTop };
    const sourceKey = computeSourceKey(mainSource);
    const isKeptDrawing = sourceKey === RenderedDiagramMemory.getInstance().drawnKey;
    // A kept drawing takes a render id too, so that an older draw that is not done is dropped.
    const renderId = state.renderId++;
    return { graph, phoneEdges, mainSource, sourceKey, isKeptDrawing, renderId, viewport };
}
