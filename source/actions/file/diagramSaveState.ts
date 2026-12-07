// export let lastSavedDiagramText: string | null = null;
// let pendingSaveCount = 0;
// export let pendingSaveCount = 0;
// export let saveVersion = 0;

export class DiagramSaveState {
    private static instance: DiagramSaveState | undefined;
    public lastSavedDiagramText: string | null = null;
    public pendingSaveCount = 0;
    public saveVersion = 0;

    private constructor() {}

    public static getInstance(): DiagramSaveState {
        if (!DiagramSaveState.instance)
            DiagramSaveState.instance = new DiagramSaveState();
        return DiagramSaveState.instance;
    }
}

export function setLastSavedDiagramText(text: string) {
    DiagramSaveState.getInstance().lastSavedDiagramText = text;
}

export function addPendingSave() {
    const diagramSaveState = DiagramSaveState.getInstance();
    diagramSaveState.pendingSaveCount++;
    diagramSaveState.saveVersion++;
}

export function removePendingSave() {
    DiagramSaveState.getInstance().pendingSaveCount--;
}
