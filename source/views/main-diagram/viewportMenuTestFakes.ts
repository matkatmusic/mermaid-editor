interface FakeButton { type: string; role: string; textContent: string; dataset: Record<string, string>; disabled: boolean; title: string }
type FakeListeners = Record<string, (event: unknown) => void>;

// eslint-disable-next-line no-restricted-syntax -- viewportMenu.test.ts imports this value by name, and a change would edit files outside this job
export const outputBoxListeners: FakeListeners = {};
// eslint-disable-next-line no-restricted-syntax -- viewportMenu.test.ts imports this value by name, and a change would edit files outside this job
export const viewportMenuListeners: FakeListeners = {};
// eslint-disable-next-line no-restricted-syntax -- viewportMenu.test.ts imports this value by name, and a change would edit files outside this job
export const documentListeners: FakeListeners = {};
// eslint-disable-next-line no-restricted-syntax -- viewportMenu.test.ts and viewportMenuModuleFakes.ts import this value by name, and a change would edit files outside this job
export const fakeViewportMenu = {
    hidden: true,
    style: { left: "", top: "" },
    children: [] as FakeButton[],
    replaceChildren: (...buttons: FakeButton[]) => {
        fakeViewportMenu.children = buttons;
    },
    addEventListener: (name: string, listener: (event: unknown) => void) => {
        viewportMenuListeners[name] = listener;
    },
};
// eslint-disable-next-line no-restricted-syntax -- viewportMenuModuleFakes.ts imports this value by name, and a change would edit files outside this job
export const fakeOutputBox = { addEventListener: (name: string, listener: (event: unknown) => void) => {
    outputBoxListeners[name] = listener;
} };

// eslint-disable-next-line no-restricted-syntax -- viewportMenuModuleFakes.ts imports this value by name, and a change would edit files outside this job
export const fakeDocument = {
    createElement: () => ({ type: "", role: "", textContent: "", dataset: {}, disabled: false, title: "" }),
    addEventListener: (name: string, listener: (event: unknown) => void) => {
        documentListeners[name] = listener;
    },
};

interface FakeContextMenuEvent { preventDefault: () => void; target: unknown; clientX: number; clientY: number; nodeId: string }

export function createFakeContextMenuEvent(targetNodeId: string | null): FakeContextMenuEvent {
    const nodeEl = targetNodeId === null ? null : { id: targetNodeId };
    return { preventDefault: () => {}, target: { closest: () => nodeEl }, clientX: 40, clientY: 70, nodeId: targetNodeId ?? "" };
}

export function createFakeMenuClickEvent(menuAction: string | null) {
    const button = menuAction === null ? null : { dataset: { menuAction } };
    return { target: { closest: () => button } };
}
