// Each reader gets its own objects, as deep as Mermaid's own copy, so its writes stay its own.
function copySettings(value: unknown, depth: number): unknown {
    const valueIsArray = Array.isArray(value);
    if (valueIsArray)
        return value.slice();
    if (value === null)
        return value;
    if (typeof value !== "object")
        return value;
    const copy: Record<string, unknown> = { ...value };
    if (depth > 0) {
        for (const key in copy)
            copy[key] = copySettings(copy[key], depth - 1);
    }
    return copy;
}

// Mermaid deep-copies all its settings on each read, thousands of times for one drawing.  A change to the live settings (Lne) makes a new object, which drops the kept copy.
export function replaceMermaidSettingsReader(librarySource: string) {
    const SETTINGS_READER = '()=>Kh({},Lne),"getConfig"';
    const parts = librarySource.split(SETTINGS_READER);
    if (parts.length !== 2)
        throw new Error(`mermaid.min.js: expected the settings reader ${SETTINGS_READER} 1 time, found ${parts.length - 1} times. The Mermaid version changed: update source/app/mermaid-script.ts.`);
    const keptReader = `(()=>{const copySettings=${copySettings.toString()};let keptFrom,kept;return()=>{if(keptFrom!==Lne){kept=Kh({},Lne);keptFrom=Lne}return copySettings(kept,2)}})(),"getConfig"`;
    return parts.join(keptReader);
}
