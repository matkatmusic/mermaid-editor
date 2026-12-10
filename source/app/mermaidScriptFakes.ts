import { replaceMermaidSettingsReader } from "./mermaidScript.ts";

export function getSettingsReaderSource(): string {
    return '()=>Kh({},Lne),"getConfig"';
}

export interface FakeSettings {
    theme: string;
    flowchart: { padding: number; deep: { level: number } };
    secure: string[];
}

interface FakeLibrary {
    read: () => FakeSettings;
    replace: (next: FakeSettings) => void;
    countDeepCopies: () => number;
}

export function getFakeLibrarySource(): string {
    return `
let Lne = { theme: "default", flowchart: { padding: 8, deep: { level: 1 } }, secure: ["a"] };
let deepCopies = 0;
const Kh = (target, source) => { deepCopies++; return structuredClone(source); };
const i = (fn) => fn;
const ri=i(${getSettingsReaderSource()});
return { read: ri, replace: (next) => { Lne = next; }, countDeepCopies: () => deepCopies };
`;
}

export function loadPatchedFakeLibrary(): FakeLibrary {
    return new Function(replaceMermaidSettingsReader(getFakeLibrarySource()))() as FakeLibrary;
}

export function getReplacementSettings(): FakeSettings {
    return { theme: "dark", flowchart: { padding: 1, deep: { level: 2 } }, secure: ["z"] };
}
