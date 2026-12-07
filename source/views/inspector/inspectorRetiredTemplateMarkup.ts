export class InspectorRetiredTemplateMarkup {
    private static instance: InspectorRetiredTemplateMarkup | undefined;

    private constructor() {}

    public static getInstance(): InspectorRetiredTemplateMarkup {
        InspectorRetiredTemplateMarkup.instance ??= new InspectorRetiredTemplateMarkup();
        return InspectorRetiredTemplateMarkup.instance;
    }

    public readonly markup = `<!--
  Moved into #centerColumn under #output. A template, not a comment: the retired comment inside cannot nest.
-->
<template>
<aside id="nodeInspector" role="dialog" aria-labelledby="nodeInspectorTitle" hidden>
  <h2 id="nodeInspectorTitle"></h2>
  <label class="inspector-text-row"><span>Text:</span><input id="nodeTextInput" type="text"></label>
  <!-- Retired: category/color metadata is replaced by mermaid classDef/class lines (see class-defs.ts).
  <label id="nodeTypeRow" class="inspector-text-row"><span>Category:</span><input id="nodeTypeInput" type="text" list="nodeTypeOptions"></label>
  <datalist id="nodeTypeOptions">
    <option value="static"></option>
    <option value="goal"></option>
  </datalist>
  <label id="nodeTypeColorRow" class="inspector-text-row"><span>Color:</span><input id="nodeTypeColorInput" type="color"></label>
  -->
  <div id="nodeClassRow" class="inspector-text-row">
    <span>Class:</span>
    <div id="classPicker">
      <button type="button" id="classPickerBtn"><span id="classPickerSwatch" class="class-swatch"></span><span id="classPickerLabel"></span></button>
      <div id="classPickerList" hidden></div>
    </div>
  </div>
  <div id="nodeInspectorActions" class="inspector-grid"></div>
  <div id="nodeInspectorControls" class="inspector-grid">
    <button id="nodeInspectorDismissBtn" class="span-2">Cancel</button>
    <label id="destinationRow" class="inspector-destination-row span-2"><span>Destination:</span><select id="destinationSelect"></select></label>
  </div>
  <div id="nodeInspectorRemovalPreview" class="inspector-grid" hidden>
    <button id="nextRemovalPathBtn">Next replacement path</button>
    <button id="confirmRemoveQuestionBtn">Confirm removal</button>
    <button id="cancelRemoveQuestionBtn" class="span-2">Cancel removal</button>
  </div>
</aside>
</template>`;
}
