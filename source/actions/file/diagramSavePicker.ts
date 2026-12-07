// import { state } from '../../app/state.ts';
import { getState } from '../../app/state.ts';

// declare global {
//     interface Window {
//         showSaveFilePicker(options: { suggestedName: string; types: { description: string; accept: Record<string, string[]> }[] }): Promise<FileSystemFileHandle>;
//     }
// }

interface SaveFilePickerWindow extends Window {
    showSaveFilePicker(options: { suggestedName: string; types: { description: string; accept: Record<string, string[]> }[] }): Promise<FileSystemFileHandle>;
}

// export const MMD_FILE_TYPES = [{ description: 'Mermaid diagram', accept: { 'text/plain': ['.mmd'] } }];
export function getMmdFileTypes() {
    return [{ description: 'Mermaid diagram', accept: { 'text/plain': ['.mmd'] } }];
}

// The browser refuses the window when the last click is too old: the next edit asks again.
function isMissingFileChoice(error: unknown): boolean {
    const isUserCancel = (error as DOMException).name === 'AbortError';
    const isWindowRefused = (error as DOMException).name === 'SecurityError';
    return isUserCancel || isWindowRefused;
}

// state.openedFileHandle = await (window as any).showSaveFilePicker({ suggestedName: 'diagram.mmd', types: MMD_FILE_TYPES });
// if (!isUserCancel)
// console.log('User canceled Save');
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
