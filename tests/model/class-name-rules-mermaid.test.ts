import { test } from "node:test";
import assert from "node:assert/strict";
import { registerBrowserHooks } from "../browser-harness.ts";
import { executeExpression } from "../cdp.ts";
import { resetEditorFixture } from "../editor-helpers.ts";
import { findClassNameProblem } from "../../source/model/class-name-rules.ts";

registerBrowserHooks(import.meta.url);

const WORDS = ["end", "default", "class", "classDef", "style", "graph", "subgraph", "flowchart", "flowchart-elk", "swimlane", "click", "linkStyle", "call", "href", "interpolate", "_self", "_blank", "_parent", "_top", "accTitle", "accDescr", "direction"];
const NAMES = [
    "a", "A1", "1a", "123", "my-class", "my_class", "my.class", "high-level", "-a", "a-", "a--b", "a-.b", "a..b", ".a", "a.", "_a", "é", "aé", "中", "Ünï",
    "-1", "_1", "-", "_", "a1.b", "a.1", "a.-1", "a.-b", "a._b", "a.-", "a-1", "a_.b", "a.b.c", "a__b", "-_a", "a.class", "o--o", "x--",
    "my class", "a:b", "a,b", 'a"b', "a'b", "a$b", "a/b", "a(b", "a=b", "a*b", "a&b", "a!b", "a?b", "a<b", "a>b", "a%b", "a;b", "a|b", "a{b", "a[b", "a@b", "a~b", "a^b", "a`b",
    ...WORDS,
    ...WORDS.flatMap((word) => [word + "-x", word + ".x", word + "x", word + "_x", "x-" + word, "x." + word]),
];

// True when Mermaid gives the block its class color, for a class line and for ":::".
function readNamesThatMermaidColors() {
    return executeExpression<string[]>(`(async () => {
        const coloredNames = [];
        let index = 0;
        for (const name of ${JSON.stringify(NAMES)}) {
            let coloredUses = 0;
            for (const use of ['class B_A ' + name, 'B_A:::' + name]) {
                const text = 'flowchart TD\\n  B_A["a"]\\n  classDef ' + name + ' fill:#d9ff1a\\n  ' + use;
                const fill = await mermaid.render('nameRule' + (index++), text).then(({ svg }) => {
                    const holder = document.createElement('div');
                    holder.innerHTML = svg;
                    document.body.append(holder);
                    const shapeFill = getComputedStyle(holder.querySelector('[id*="flowchart-B_A-"] rect')).fill;
                    holder.remove();
                    return shapeFill;
                }, () => 'error');
                document.querySelectorAll('[id^="dnameRule"], [id^="inameRule"]').forEach((element) => element.remove());
                if (fill === 'rgb(217, 255, 26)')
                    coloredUses++;
            }
            if (coloredUses === 2)
                coloredNames.push(name);
        }
        return coloredNames;
    })()`);
}

test("test_the_name_rule_accepts_a_name_exactly_when_mermaid_colors_the_block_with_it", async () => {
    await resetEditorFixture();
    assert.deepEqual(NAMES.filter((name) => findClassNameProblem(name) === null), await readNamesThatMermaidColors());
});
