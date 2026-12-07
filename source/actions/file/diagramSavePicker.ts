import { getState } from '../../app/state.ts';


interface SaveFilePickerWindow extends Window {
    showSaveFilePicker(options: { suggestedName: string; types: { description: string; accept: Record<string, string[]> }[] }): Promise<FileSystemFileHandle>;
}

export function getMmdFileTypes() {
    return [{ description: 'Mermaid diagram', accept: { 'text/plain': ['.mmd'] } }];
}

// The browser refuses the window when the last click is too old: the next edit asks again.
function isMissingFileChoice(error: unknown): boolean {
    const isUserCancel = (error as DOMException).name === 'AbortError';
    const isWindowRefused = (error as DOMException).name === 'SecurityError';
    return isUserCancel || isWindowRefused;
}

export async function selectSaveFileHandle(): Promise<boolean> {
    const state = getState();
    try {
        const pickerWindow = window as unknown as SaveFilePickerWindow;
        state.openedFileHandle = await pickerWindow.showSaveFilePicker({ suggestedName: 'diagram.mmd', types: getMmdFileTypes() });
        return true;
    }
    catch (error) {
        const hasNoChosenFile = isMissingFileChoice(error);
        if (!hasNoChosenFile)
            throw error;
        console.log('No file chosen for Save');
        return false;
    }
}
