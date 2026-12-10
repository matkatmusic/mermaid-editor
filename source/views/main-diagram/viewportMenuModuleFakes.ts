import { fakeDocument, fakeOutputBox, fakeViewportMenu } from "./viewportMenuTestFakes.ts";

export class MenuTestMemory {
    private static instance: MenuTestMemory | null = null;
    public selectedNodeIds: string[] = [];
    public clickedNodeSelections: string[] = [];
    public ranActions: string[] = [];
    public openMenuContexts: unknown[] = [];
    public clearHoverCount = 0;
    public readonly fakeGraph = { nodes: new Set(["A", "B"]) };

    private constructor() {}

    public static getInstance(): MenuTestMemory {
        if (MenuTestMemory.instance === null) {
            MenuTestMemory.instance = new MenuTestMemory();
        }
        return MenuTestMemory.instance;
    }

    public static resetInstance(): void {
        MenuTestMemory.instance = null;
    }
}

export function createFakeDomModule() {
    return { outputBox: fakeOutputBox, viewportMenu: fakeViewportMenu };
}

export function createFakeStateModule() {
    const fakeState = { filteredRouteView: null };
    function getFakeState() {
        return fakeState;
    }
    return { getState: getFakeState };
}

function selectFakeClickedNode(event: { nodeId: string }) {
    const memory = MenuTestMemory.getInstance();
    memory.clickedNodeSelections.push(event.nodeId);
    memory.selectedNodeIds = [event.nodeId];
}

export function createFakeEditorEventsModule() {
    return { selectClickedNode: selectFakeClickedNode };
}

function getFakeSelectedNodeIds() {
    return MenuTestMemory.getInstance().selectedNodeIds;
}

export function createFakeEditorMultiselectModule() {
    return { getSelectedNodeIds: getFakeSelectedNodeIds };
}

function getFakeEditorGraph() {
    return MenuTestMemory.getInstance().fakeGraph;
}

export function createFakeEditorGraphModule() {
    return { getEditorGraph: getFakeEditorGraph };
}

function findFakeViewEditRefusal() {
    return "";
}

export function createFakeFilteredRouteViewModelModule() {
    return { findViewEditRefusal: findFakeViewEditRefusal };
}

export function createFakeNodeInspectorActionsModule() {
    return { VIEW_EDIT_BY_ACTION: {} };
}

function getFakeNodeId(nodeEl: { id: string }) {
    return nodeEl.id;
}

export function createFakeRenderHelpersModule() {
    return { getNodeId: getFakeNodeId };
}

function clearFakeMenuHover() {
    MenuTestMemory.getInstance().clearHoverCount++;
}

function setFakeOpenMenuContext(context: unknown) {
    MenuTestMemory.getInstance().openMenuContexts.push(context);
}

function applyFakeMenuHover() {}

export function createFakeViewportMenuHoverModule() {
    return { clearMenuHover: clearFakeMenuHover, setOpenMenuContext: setFakeOpenMenuContext, applyMenuHover: applyFakeMenuHover };
}

function isFakeItemShown() {
    return true;
}

function isFakeItemHidden() {
    return false;
}

function executeShownFakeAction() {
    MenuTestMemory.getInstance().ranActions.push("shownAction");
}

function executeHiddenFakeAction() {
    MenuTestMemory.getInstance().ranActions.push("hiddenAction");
}

function buildFakeSourceAfter() {
    return "flowchart TD";
}

function getFakeMenuItems() {
    return [
        { action: "shownAction", text: "Shown", isShown: isFakeItemShown, run: executeShownFakeAction, buildSourceAfter: buildFakeSourceAfter },
        { action: "hiddenAction", text: "Hidden", isShown: isFakeItemHidden, run: executeHiddenFakeAction, buildSourceAfter: buildFakeSourceAfter },
    ];
}

export function createFakeViewportMenuItemsModule() {
    return { getMenuItems: getFakeMenuItems };
}

export async function registerMenuListenersWithFakes() {
    const globalScope = globalThis as unknown as Record<string, unknown>;
    globalScope.document = fakeDocument;
    const { registerViewportMenuListeners } = await import("./viewportMenu.ts");
    registerViewportMenuListeners();
}

export function resetMenuTestState() {
    fakeViewportMenu.hidden = true;
    fakeViewportMenu.children = [];
    MenuTestMemory.resetInstance();
}
