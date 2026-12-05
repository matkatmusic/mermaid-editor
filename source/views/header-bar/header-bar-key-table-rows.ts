import { getKeyGroups } from "./key-list.ts";
import { getPlatformKeyText } from "../../model/key-names.ts";

// "<" is a key name in the list; "&" is not in any row.
function convertKeyTextToHtml(text: string) {
    return text.replaceAll('<', '&lt;');
}

export function buildKeyTableRows() {
    let rows = '';
    for (const group of getKeyGroups()) {
        rows += `<tr><th colspan="2">${convertKeyTextToHtml(group.title)}</th></tr>`;
        for (const [keys, action] of group.keys)
            // rows += `<tr><td>${convertKeyTextToHtml(keys)}</td><td>${convertKeyTextToHtml(action)}</td></tr>`;
            rows += `<tr><td>${convertKeyTextToHtml(getPlatformKeyText(keys))}</td><td>${convertKeyTextToHtml(action)}</td></tr>`;
    }
    return rows;
}
