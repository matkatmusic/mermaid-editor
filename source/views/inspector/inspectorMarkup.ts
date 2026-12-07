import { getInspectorSingleNodeStyle } from './inspectorSingleNodeStyle.ts';
import { getInspectorMultiNodeStyle } from './inspectorMultiNodeStyle.ts';
import { InspectorBodyMarkup } from './inspectorBodyMarkup.ts';
import { InspectorRetiredTemplateMarkup } from './inspectorRetiredTemplateMarkup.ts';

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
