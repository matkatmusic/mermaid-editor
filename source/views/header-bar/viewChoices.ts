// The phone button and the two font size pickers: choices that each diagram file saves.
import { getState } from '../../app/state.ts';
import { DEFAULT_DRAWER_FONT_SIZE_PX, DEFAULT_INSPECTOR_FONT_SIZE_PX } from '../../model/editorTypes.ts';
import type { EditorMetadata } from '../../model/editorTypes.ts';

export function renderViewChoices() {
    const state = getState();
    document.getElementById('phoneWorkspace')!.hidden = !state.phoneViewShown;
    document.getElementById('phoneViewBtn')!.setAttribute('aria-pressed', String(state.phoneViewShown));
    document.documentElement.style.setProperty('--drawer-font-size', state.drawerFontSizePx + 'px');
    document.documentElement.style.setProperty('--inspector-font-size', state.inspectorFontSizePx + 'px');
    (document.getElementById('drawerFontSizeSelect') as HTMLSelectElement).value = String(state.drawerFontSizePx);
    (document.getElementById('inspectorFontSizeSelect') as HTMLSelectElement).value = String(state.inspectorFontSizePx);
}

// A file with no saved choice shows the phone view and uses the first font sizes.
export function setViewChoicesFromMetadata(metadata: EditorMetadata | null) {
    const state = getState();
    state.phoneViewShown = metadata?.phoneViewShown ?? true;
    state.drawerFontSizePx = metadata?.drawerFontSizePx ?? DEFAULT_DRAWER_FONT_SIZE_PX;
    state.inspectorFontSizePx = metadata?.inspectorFontSizePx ?? DEFAULT_INSPECTOR_FONT_SIZE_PX;
    state.isDefaultClassDefPromptDisabled = metadata?.isDefaultClassDefPromptDisabled ?? false;
    renderViewChoices();
}
