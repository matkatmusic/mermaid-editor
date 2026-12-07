// For unit tests of modules that import the page elements, because bun has no page. Import this file first.
import { mock } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function getStandInProperty(standIn: unknown, property: string | symbol): unknown {
    // A stand-in that has "then" never ends an await.
    if (property === "then")
        return undefined;
    if (property === Symbol.toPrimitive)
        return () => "";
    if (property === Symbol.iterator)
        return () => [].values();
    return standIn;
}

// Accepts each property read, property write and call.
function createPageStandIn(): unknown {
    const standIn: unknown = new Proxy(function () {}, {
        get: (_target, property) => getStandInProperty(standIn, property),
        set: () => true,
        apply: () => standIn,
        construct: () => standIn as object,
    });
    return standIn;
}

function buildPageElementStandIns(): Record<string, unknown> {
    const standIns: Record<string, unknown> = {};
    for (const fileName of ["dom.ts", "dom-inspector-elements.ts"]) {
        const sourceText = readFileSync(join(import.meta.dirname, "..", "source", "app", fileName), "utf8");
        for (const match of sourceText.matchAll(/^export (?:const|function) (\w+)/gm))
            standIns[match[1]] = createPageStandIn();
    }
    return standIns;
}

class PageElementReplacer {
    private constructor() {}

    static {
        const pageElements = buildPageElementStandIns();
        function getPageElements(): Record<string, unknown> {
            return pageElements;
        }
        mock.module(join(import.meta.dirname, "..", "source", "app", "dom.ts"), getPageElements);
        Object.assign(globalThis, { document: createPageStandIn(), window: createPageStandIn() });
    }
}
