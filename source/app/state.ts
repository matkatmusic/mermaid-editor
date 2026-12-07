import { codeBox } from './dom.ts';
import type { PendingRemoval } from '../model/editorTypes.ts';
import { DEFAULT_DRAWER_FONT_SIZE_PX, DEFAULT_INSPECTOR_FONT_SIZE_PX } from '../model/editorTypes.ts';
import type { FilteredRouteView } from '../model/filteredRouteViewModel.ts';

// export const MAIN_ZOOM_STEP = 10;
export function getMainZoomStep(): number {
    return 10;
}
// export const MIN_MAIN_ZOOM = 20;
// export const MIN_MAIN_ZOOM = 5;
export function getMinMainZoom(): number {
    return 5;
}
// export const MAX_MAIN_ZOOM = 400;
export function getMaxMainZoom(): number {
    return 400;
}
// export const chosenAnswers = new Set();
// export const chosenAnswers = new Set<string>();
// export const phonePath: string[] = []; // decision node ids clicked in phone view, in order
// export const PHONE_INNER = { width: 327, height: 514 };
// export const NEW_STATIC_DESTINATION = 'new-static';
export function getNewStaticDestination(): string {
    return 'new-static';
}
// export const NEW_DECISION_DESTINATION = 'new-decision';
export function getNewDecisionDestination(): string {
    return 'new-decision';
}

// Retired: node color now comes only from mermaid classDef/class lines (see class-defs.ts).
// export const DEFAULT_TYPE_COLORS: Record<string, string> = {
//   decision: '#f6d365',
//   choice: '#9ed7a4',
//   static: '#9fc5e8',
//   goal: '#c9b6e4',
// };

// The one shared instance is created when the module loads, so tests can fake the page during the import.
class SharedAppState {
    private static readonly instance = new SharedAppState();

    static getInstance(): SharedAppState {
        return SharedAppState.instance;
    }

    private constructor() {}

    readonly chosenAnswers = new Set<string>();
    readonly phonePath: string[] = []; // decision node ids clicked in phone view, in order
    readonly phoneInner = { width: 327, height: 514 };
    readonly state = {
        renderId: 0,
        currentName: null as string | null,
        openedFileHandle: null as FileSystemFileHandle | null, // a disk file from File -> Open File or the Save-As dialog
        pathFolderHandle: null as FileSystemDirectoryHandle | null, // the opened file's folder, picked on the first Write chosen path
        loadedPath: null as string | null, // full path of the loaded diagram file, shown in the status box
        watcher: null as EventSource | null,
        currentBottomQ: undefined as string | undefined,
        phoneFocusNodeId: null as string | null,
        phoneFocusUsesDecisionContext: false,
        phonePreviewChoiceId: null as string | null,
        phoneStartNodeId: null as string | null, // the start node the user clicked; the phone walk begins there
        phoneClickedNodeId: null as string | null, // the last node clicked in the main view; the phone shows a border around it for a bit
        phoneClickedAtMs: 0,
        // phoneOpenSidePaths: new Set<string>(), // the side paths the phone shows open; view state only
        phoneOpenKeys: new Set<string>(), // the side paths and notes the phone shows open; view state only
        diagramScale: null as number | null,
        mainZoomPercent: 100,
        // The next three are saved in the diagram file.
        phoneViewShown: true,
        drawerFontSizePx: DEFAULT_DRAWER_FONT_SIZE_PX,
        inspectorFontSizePx: DEFAULT_INSPECTOR_FONT_SIZE_PX,
        functionsOnly: false,
        filteredRouteView: null as FilteredRouteView | null, // the main view draws one path while this is set
        selectedEditorNodeId: null as string | null,
        selectedSubgraphId: null as string | null, // selectedEditorNodeId is null while a subgraph is selected, so no block action reads it
        multiSelectedNodeIds: [] as string[], // two or more Cmd-clicked nodes; selectedEditorNodeId is null while this has entries
        isCollectingEdits: false, // while set, an edit changes the source text only: no undo step, no render, no save
        currentDecisionId: null as string | null,
        advanceAfterDecisionText: null as { decisionId: string; choiceId: string } | null,
        focusDestinationAfterTextId: null as string | null,
        pendingRemoval: null as PendingRemoval | null,
        // connectFromNodeId: null as string | null,
        editorHistory: [codeBox.value] as string[],
        editorHistoryIndex: 0,
        typingBurstTimer: undefined as ReturnType<typeof setTimeout> | undefined, // set while typed text waits to become one undo step
        // editorActionPromise: undefined as unknown as Promise<void>,
        editorActionPromise: Promise.resolve(),
        // Retired: node color now comes only from mermaid classDef/class lines (see class-defs.ts).
        // typeColors: { ...DEFAULT_TYPE_COLORS } as Record<string, string>,
        // nodeTypes: {} as Record<string, string>,
    };
}

export function getState(): SharedAppState['state'] {
    return SharedAppState.getInstance().state;
}

export function getChosenAnswers(): Set<string> {
    return SharedAppState.getInstance().chosenAnswers;
}

export function getPhonePath(): string[] {
    return SharedAppState.getInstance().phonePath;
}

export function getPhoneInner(): SharedAppState['phoneInner'] {
    return SharedAppState.getInstance().phoneInner;
}

// These were bare globals before the split; mirror each state field onto globalThis so old test evals still work.
class StateGlobalMirror {
    static {
        const state = getState();
        for (const key of Object.keys(state)) {
            Object.defineProperty(globalThis, key, {
            // get: () => (state as any)[key],
                get: () => state[key as keyof typeof state],
                // set: (value) => {
                set: (value: unknown) => {
                    // (state as any)[key] = value;
                    Object.assign(state, { [key]: value });
                },
                configurable: true,
            });
        }
    }
}
