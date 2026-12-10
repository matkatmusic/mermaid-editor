interface FakeNodeElement { id: string; classes: Set<string>; classList: { add: (name: string) => void; remove: (name: string) => void } }

export type HoverModule = typeof import("./viewportMenuHover.ts");

export class HoverFakes {
    private static instance: HoverFakes | null = null;
    public nodeElements: FakeNodeElement[] = [];
    public actionMenuPicture = { hidden: false, innerHTML: "", style: { left: "", top: "" } };
    public menuBox = { left: 100, right: 200 };
    public buttonBox = { top: 50 };
    public changedBlockIds: string[] = [];
    public hoverModule: HoverModule | null = null;

    private constructor() {}

    public static getInstance(): HoverFakes {
        if (HoverFakes.instance === null) {
            HoverFakes.instance = new HoverFakes();
        }
        return HoverFakes.instance;
    }
}

function getFakeMenuBox() {
    return HoverFakes.getInstance().menuBox;
}

function getFakeButtonBox() {
    return HoverFakes.getInstance().buttonBox;
}

function getFakeChangedBlockIds(): string[] {
    return HoverFakes.getInstance().changedBlockIds;
}

function getFakeActionMenuPictures() {
    return { fakeAction: "<svg>fake</svg>" };
}

function getFakeNodeId(nodeEl: { id: string }): string {
    return nodeEl.id;
}

function buildFakeSourceAfter(): string {
    return "fake source";
}

function getFakeMenuItems() {
    return [{ action: "fakeAction", buildSourceAfter: buildFakeSourceAfter }];
}

function findFakeNodeElements(selector: string): FakeNodeElement[] {
    const fakes = HoverFakes.getInstance();
    if (selector === "g.node") {
        return fakes.nodeElements;
    }
    const dimmedNodeElements: FakeNodeElement[] = [];
    for (const nodeEl of fakes.nodeElements) {
        const isDimmed = nodeEl.classes.has("menu-dimmed");
        if (isDimmed) {
            dimmedNodeElements.push(nodeEl);
        }
    }
    return dimmedNodeElements;
}

export function createFakeDomModule() {
    const fakes = HoverFakes.getInstance();
    return {
        actionMenuPicture: fakes.actionMenuPicture,
        viewportMenu: { getBoundingClientRect: getFakeMenuBox },
        diagramBox: { querySelectorAll: findFakeNodeElements },
    };
}

export function createFakeChangedBlocksModule() {
    return { findChangedBlockIds: getFakeChangedBlockIds };
}

export function createFakeActionMenuPicturesModule() {
    return { getActionMenuPictures: getFakeActionMenuPictures };
}

export function createFakeRenderHelpersModule() {
    return { getNodeId: getFakeNodeId };
}

export function createFakeMenuItemsModule() {
    return { getMenuItems: getFakeMenuItems };
}

function createFakeNodeElement(id: string): FakeNodeElement {
    const classes = new Set<string>();
    return { id, classes, classList: { add: (name) => {
        classes.add(name);
    }, remove: (name) => {
        classes.delete(name);
    } } };
}

export function createFakeHoverEvent(menuAction: string | null): MouseEvent {
    const button = menuAction === null ? null : { dataset: { menuAction }, getBoundingClientRect: getFakeButtonBox };
    return { target: { closest: () => button } } as unknown as MouseEvent;
}

async function loadHoverModuleWithFakes(): Promise<HoverModule> {
    const fakes = HoverFakes.getInstance();
    if (fakes.hoverModule === null) {
        const globalScope = globalThis as unknown as Record<string, unknown>;
        globalScope.window = { innerWidth: 1000, innerHeight: 800 };
        fakes.hoverModule = await import("./viewportMenuHover.ts");
    }
    return fakes.hoverModule;
}

export async function resetFakesAndLoadHover(): Promise<HoverModule> {
    const hover = await loadHoverModuleWithFakes();
    const fakes = HoverFakes.getInstance();
    fakes.nodeElements.length = 0;
    fakes.nodeElements.push(createFakeNodeElement("A"), createFakeNodeElement("B"), createFakeNodeElement("C"));
    fakes.changedBlockIds = [];
    fakes.buttonBox = { top: 50 };
    fakes.actionMenuPicture.hidden = true;
    fakes.actionMenuPicture.innerHTML = "";
    hover.setOpenMenuContext({ graph: {} as never, selectedIds: [] });
    return hover;
}
