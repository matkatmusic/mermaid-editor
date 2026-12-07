export function getViewportMenuStyle(): string {
    return `  #viewportMenu { position: fixed; z-index: 30; display: flex; flex-direction: column; gap: 4px; padding: 6px; background: var(--bg); border: 1px solid var(--border-mid); border-radius: 6px; box-shadow: 0 4px 16px rgba(0,0,0,0.25); }
  #viewportMenu[hidden] { display: none; }
  #actionMenuPicture { position: fixed; z-index: 31; width: 280px; padding: 6px; background: #2f3135; border: 1px solid var(--border-mid); border-radius: 6px; box-shadow: 0 4px 16px rgba(0,0,0,0.25); pointer-events: none; }
  #actionMenuPicture[hidden] { display: none; }
  #actionMenuPicture svg { display: block; width: 100%; height: auto; }`;
}

// The items come from the table in viewport-menu.ts when the menu opens.
// export const viewportMenuMarkup = `<div id="viewportMenu" role="menu" hidden>
//   <button id="addDecisionBlockMenuBtn" type="button" role="menuitem">Add Decision Block</button>
//   <button id="addStaticBlockMenuBtn" type="button" role="menuitem">Add Static Block</button>
// </div>`;
// export const viewportMenuMarkup = `<div id="viewportMenu" role="menu" hidden></div>`;
// The picture box beside the menu shows the picture of the hovered item.
function getViewportMenuMarkup(): string {
    return `<div id="viewportMenu" role="menu" hidden></div><div id="actionMenuPicture" hidden></div>`;
}

export function insertViewportMenu(parent: Element) {
    const style = document.createElement("style");
    style.textContent = getViewportMenuStyle();
    document.head.append(style);
    parent.insertAdjacentHTML("beforeend", getViewportMenuMarkup());
}
