import { getPhoneBlockStyle } from "./phoneBlockStyle.ts";
import { getPhoneSidePathStyle } from "./phoneSidePathStyle.ts";

export function getPhoneStyle(): string {
    return `${getPhoneBlockStyle()}\n${getPhoneSidePathStyle()}`;
}

function getPhoneMarkup(): string {
    return `  <div id="phoneWorkspace">
    <div id="phoneResizeHandle"></div>
    <div id="phoneOutput">
    <div id="phoneDiagramWrap">
      <div id="phoneDiagram"></div>
    </div>
    </div>
  </div>`;
}

export function insertPhone(parent: Element) {
    const style = document.createElement("style");
    style.textContent = getPhoneStyle();
    document.head.append(style);
    parent.insertAdjacentHTML("beforeend", getPhoneMarkup());
}
