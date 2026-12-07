export class NodeInspectorClassFakes {
    private static instance = new NodeInspectorClassFakes();
    public buttonListenerCalls: unknown[][] = [];
    public documentListenerCalls: unknown[][] = [];
    public fakeClassPickerBtn = { dataset: {} as Record<string, string>, addEventListener: recordButtonListenerCall, getBoundingClientRect: getTopOfWindowButtonRect };
    public fakeClassPickerLabel = { textContent: "" };
    public fakeClassPickerSwatch = { style: { background: "", borderColor: "" } };
    public fakeClassPickerList = { innerHTML: "", hidden: false, scrollHeight: 10, style: {} };
    public fakeCodeBox = { value: "classDef hot fill:#f00,stroke:#900\nclass a hot" };
    private constructor() {}
    public static getInstance(): NodeInspectorClassFakes {
        return NodeInspectorClassFakes.instance;
    }
}

function recordButtonListenerCall(...args: unknown[]) {
    return NodeInspectorClassFakes.getInstance().buttonListenerCalls.push(args);
}

function recordDocumentListenerCall(...args: unknown[]) {
    return NodeInspectorClassFakes.getInstance().documentListenerCalls.push(args);
}

function getTopOfWindowButtonRect() {
    return { top: 100, bottom: 130 };
}

export function makeFakeDomModule() {
    const fakes = NodeInspectorClassFakes.getInstance();
    return {
        classPickerBtn: fakes.fakeClassPickerBtn,
        classPickerLabel: fakes.fakeClassPickerLabel,
        classPickerList: fakes.fakeClassPickerList,
        classPickerSwatch: fakes.fakeClassPickerSwatch,
        codeBox: fakes.fakeCodeBox,
    };
}

export function setWindowInnerHeight(innerHeight: number) {
    Object.assign(globalThis, { window: { innerHeight } });
}

export async function loadNodeInspectorClass() {
    Object.assign(globalThis, { document: { addEventListener: recordDocumentListenerCall } });
    return await import("./nodeInspectorClass.ts");
}

export function findInsidePickerTarget() {
    return {};
}

export function findNoPickerTarget() {
    return null;
}
