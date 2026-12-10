import { installOffscreenArrowHeads } from '../views/main-diagram/offscreenArrowHeads.ts';
import { registerNodeNameFormatListener } from '../views/inspector/nodeInspectorNameCheck.ts';
import { registerDiagramSaveListeners } from '../actions/file/diagramSave.ts';
import { registerDiagramLoadListeners } from '../actions/file/diagramNew.ts';
import { registerOpenFileListeners } from '../actions/file/openFile.ts';
import { registerInspectorPositionListeners } from '../views/inspector/nodeInspectorFocus.ts';
import { registerWalkBackEvents } from '../actions/edit/editorWalkBackEvents.ts';
import { installNodeDoubleClickListeners } from '../actions/edit/editorNodeDoubleClick.ts';
import { addNodeTextEventListeners } from '../actions/edit/editorNodeTextEvents.ts';
import { addNodeNameEventListeners } from '../actions/edit/editorNodeNameEvents.ts';
import { registerNodeNoteEvents } from '../actions/edit/editorNodeNoteEvents.ts';
import { registerPhoneChoiceEvents } from '../actions/edit/editorPhoneChoiceEvents.ts';
import { registerPhoneRowEvents } from '../actions/edit/editorPhoneRowEvents.ts';
import { registerEditorEvents } from '../actions/edit/editorEvents.ts';
import { installPhoneResizeHandle } from '../views/phone/phoneResize.ts';
import { initKeysPopup } from '../views/header-bar/keysPopup.ts';
import { registerFilteredRouteViewListeners } from '../actions/navigation/filteredRouteView.ts';
import { registerFilteredRouteViewClickListeners } from '../actions/navigation/filteredRouteViewClicks.ts';
import { registerExportAllPathsListeners } from '../actions/file/pathExportAll.ts';
import { initDecisionNavKeyListeners } from '../actions/navigation/decisionNavKeys.ts';
import { registerMultiNodeEvents } from '../actions/edit/editorMultiNode.ts';
import { registerViewportMenuListeners } from '../views/main-diagram/viewportMenu.ts';
import { registerFilteredRouteViewCopyCommandListeners } from '../actions/navigation/filteredRouteViewCopyCommand.ts';
import { registerSourceClickListeners } from '../actions/navigation/sourceClick.ts';

// A module registers no listener from these functions by itself: the page entry calls each one once.
function listFileAndInspectorRegistrations() {
    return [
        installOffscreenArrowHeads,
        registerNodeNameFormatListener,
        registerDiagramSaveListeners,
        registerDiagramLoadListeners,
        registerOpenFileListeners,
        registerInspectorPositionListeners,
    ];
}

function listEditorRegistrations() {
    return [
        registerWalkBackEvents,
        installNodeDoubleClickListeners,
        addNodeTextEventListeners,
        addNodeNameEventListeners,
        registerNodeNoteEvents,
        registerPhoneChoiceEvents,
        registerPhoneRowEvents,
        initDecisionNavKeyListeners,
        registerEditorEvents,
        registerMultiNodeEvents,
    ];
}

function listViewAndNavigationRegistrations() {
    return [
        registerViewportMenuListeners,
        installPhoneResizeHandle,
        initKeysPopup,
        registerFilteredRouteViewListeners,
        registerFilteredRouteViewClickListeners,
        registerFilteredRouteViewCopyCommandListeners,
        registerSourceClickListeners,
        registerExportAllPathsListeners,
    ];
}

function listPageListenerRegistrations() {
    return [
        ...listFileAndInspectorRegistrations(),
        ...listEditorRegistrations(),
        ...listViewAndNavigationRegistrations(),
    ];
}

export function registerPageListeners() {
    for (const register of listPageListenerRegistrations()) {
        register();
    }
}
