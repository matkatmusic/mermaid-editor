export let lastSavedDiagramText: string | null = null;
// let pendingSaveCount = 0;
export let pendingSaveCount = 0;
export let saveVersion = 0;

export function setLastSavedDiagramText(text: string) {
    lastSavedDiagramText = text;
}

export function addPendingSave() {
    pendingSaveCount++;
    saveVersion++;
}

export function removePendingSave() {
    pendingSaveCount--;
}
