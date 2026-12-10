export function getMissingClassDefsDialogMarkup(): string {
    return `<dialog id="missingClassDefsDialog">
  <form method="dialog">
    <h3>Add the default classes?</h3>
    <p>This document has no classDef for: <span id="missingClassDefsNames"></span></p>
    <menu>
      <button id="missingClassDefsYesBtn" value="yes">Yes</button>
      <button id="missingClassDefsNoBtn" value="no">No</button>
      <button id="missingClassDefsNeverBtn" value="never">Do not ask again for this document</button>
    </menu>
  </form>
</dialog>`;
}

export function insertMissingClassDefsDialog(parent: Element) {
    parent.insertAdjacentHTML("beforeend", getMissingClassDefsDialogMarkup());
}
