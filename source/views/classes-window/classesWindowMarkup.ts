export function getClassesWindowStyle(): string {
    return `  .classes-row { display: flex; align-items: center; gap: 8px; padding: 4px 0; }
  .classes-row .classes-name { flex: 1; min-width: 0; padding: 4px 6px; font: inherit; }
  .classes-header { display: flex; gap: 8px; white-space: nowrap; font-size: 13px; }
  .classes-header span, .classes-row input[type="color"], .classes-levels { flex: none; width: 50px; text-align: center; }
  .classes-name-error:empty { display: none; }`;
}
//   .classes-header span, .classes-row input[type="color"] { flex: none; width: 50px; text-align: center; }
//   .classes-level { display: flex; align-items: center; gap: 4px; white-space: nowrap; font-size: 13px; }

export function getClassesWindowMarkup(): string {
    return `<dialog id="classesDialog">
  <h3>Classes</h3>
  <div id="classesList"></div>
  <div id="classesError" class="dialog-error"></div>
  <menu>
    <button id="classesNewBtn" type="button">New...</button>
    <button id="classesCloseBtn" type="button">Close</button>
  </menu>
</dialog>`;
}

export function insertClassesWindow(parent: Element) {
    const style = document.createElement("style");
    style.textContent = getClassesWindowStyle();
    document.head.append(style);
    parent.insertAdjacentHTML("beforeend", getClassesWindowMarkup());
}
