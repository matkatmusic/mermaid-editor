import { getInspectorSingleNodeStyle } from './inspector-single-node-style.ts';
import { getInspectorMultiNodeStyle } from './inspector-multi-node-style.ts';
import { InspectorBodyMarkup } from './inspector-body-markup.ts';
import { InspectorRetiredTemplateMarkup } from './inspector-retired-template-markup.ts';

// export { inspectorMarkup, inspectorRetiredTemplateMarkup };

export function getInspectorStyle(): string {
    return `${getInspectorSingleNodeStyle()}\n${getInspectorMultiNodeStyle()}`;
}

export function insertInspector(parent: Element) {
    const style = document.createElement("style");
    style.textContent = getInspectorStyle();
    document.head.append(style);
    parent.insertAdjacentHTML("beforeend", InspectorBodyMarkup.getInstance().markup);
}

export function insertInspectorRetiredTemplate(parent: Element) {
    parent.insertAdjacentHTML("beforeend", InspectorRetiredTemplateMarkup.getInstance().markup);
}
