import { getActionIcons } from './actionIcons.ts';

export class InspectorBodyMarkup {
    private static instance: InspectorBodyMarkup | undefined;

    private constructor() {}

    public static getInstance(): InspectorBodyMarkup {
        InspectorBodyMarkup.instance ??= new InspectorBodyMarkup();
        return InspectorBodyMarkup.instance;
    }

    public readonly markup =`<aside id="nodeInspector" role="dialog" aria-labelledby="nodeInspectorTitle" hidden>
  <div id="nodeInspectorResizeHandle"></div>
  <h2 id="nodeInspectorTitle"></h2>
  <!-- Retired: the free-form Node Identifier box is replaced by the type row and the Node Name box below.
  <label class="inspector-text-row"><span>Node Identifier:</span><input id="nodeIdInput" type="text" spellcheck="false" autocomplete="off"></label>
  <div id="nodeIdError" role="alert" hidden></div>
  -->
  <div id="nodeIdentityBox">
  <div id="nodeKindRow">
    <label><input id="nodeKindStatic" type="checkbox" disabled> Static</label>
    <label><input id="nodeKindQuestion" type="checkbox" disabled> Decision</label>
    <label id="decisionShapeRow" hidden><span aria-hidden="true">⬣</span><input id="decisionShapeSwitch" type="checkbox" role="switch" aria-label="Decision shape: hexagon on the left, diamond on the right"><span aria-hidden="true">🔶</span></label>
    <label><input id="nodeKindChoice" type="checkbox" disabled> Choice</label>
    <span id="nodeParentLabel"></span>
    <div id="nodeAlignRow" hidden>
      <span>Text align</span>
      <div class="align-button-row" role="group" aria-label="Text justification">
        <button type="button" data-justification="left" aria-label="Justify left" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 3.5h12M2 8.5h7M2 12.5h10"/></svg></button>
        <button type="button" data-justification="center" aria-label="Justify center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 3.5h12M4.5 8.5h7M3 12.5h10"/></svg></button>
        <button type="button" data-justification="right" aria-label="Justify right" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 3.5h12M7 8.5h7M4 12.5h10"/></svg></button>
      </div>
      <!-- Retired heavy align pictures:
        <button type="button" data-justification="left" aria-label="Justify left" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M2 8h7M2 12.5h10"/></svg></button>
        <button type="button" data-justification="center" aria-label="Justify center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M4.5 8h7M3 12.5h10"/></svg></button>
        <button type="button" data-justification="right" aria-label="Justify right" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M7 8h7M4 12.5h10"/></svg></button>
        <button type="button" data-alignment="top" aria-label="Align top" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 2.5h12"/><rect x="5" y="5.5" width="6" height="8" rx="1"/></svg></button>
        <button type="button" data-alignment="center" aria-label="Align center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="5" y="4" width="6" height="8" rx="1"/><path d="M1.5 8h3M11.5 8h3"/></svg></button>
        <button type="button" data-alignment="bottom" aria-label="Align bottom" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="5" y="2.5" width="6" height="8" rx="1"/><path d="M2 13.5h12"/></svg></button>
      -->
      <div class="align-button-row" role="group" aria-label="Text alignment">
        <button type="button" data-alignment="top" aria-label="Align top" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M2 2.5h12"/><rect x="5.5" y="5.5" width="5" height="8" rx="1"/></svg></button>
        <button type="button" data-alignment="center" aria-label="Align center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><rect x="5.5" y="4.5" width="5" height="7" rx="1"/><path d="M1.5 8.5h2M12.5 8.5h2"/></svg></button>
        <button type="button" data-alignment="bottom" aria-label="Align bottom" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" aria-hidden="true"><rect x="5.5" y="2.5" width="5" height="8" rx="1"/><path d="M2 13.5h12"/></svg></button>
      </div>
    </div>
  </div>
  <label class="inspector-text-row"><span>Node Name:</span><input id="nodeNameInput" type="text" spellcheck="false" autocomplete="off"><div id="nodeNameCheck" role="status"></div><button type="button" id="nodeCopyIdBtn">copy ID</button></label>
  </div>
  <div id="nodeTextNotesRow">
  <div id="nodeTextColumn">
  <!-- <label class="inspector-text-row"><span>Node text:</span><textarea id="nodeTextInput" rows="2"></textarea></label> -->
  <!-- <label class="inspector-text-row"><span>Node text:</span><textarea id="nodeTextInput" rows="3"></textarea></label> -->
  <label class="inspector-text-row"><span>Node text:</span><textarea id="nodeTextInput" rows="6"></textarea></label>
  <div id="nodeTextHint" class="inspector-hint">shift-enter: new line</div>
  </div>
  <div id="nodeNotesRow">
  <label class="inspector-text-row"><span>Notes:</span><textarea id="nodeNotesInput" rows="2"></textarea></label>
  <div id="nodeNotesHint" class="inspector-hint">shift-enter: new line</div>
  </div>
  </div>
  <div id="inspectorBottomRow">
  <div id="nodeClassRow" class="inspector-text-row">
    <span>Class:</span>
    <div id="classPicker">
      <button type="button" id="classPickerBtn"><span id="classPickerSwatch" class="class-swatch"></span><span id="classPickerLabel"></span></button>
      <div id="classPickerList" hidden></div>
    </div>
  </div>
  <label id="nodeLevelRow" class="inspector-text-row"><span>Level:</span><select id="nodeLevelSelect"><option value="">none</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label>
  <!-- Retired by task 98 layout change: the align buttons moved into #nodeKindRow.
  <div id="nodeAlignRow" hidden>
    <span>Text align</span>
    <div class="align-button-row" role="group" aria-label="Text justification">
      <button type="button" data-justification="left" aria-label="Justify left" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M2 8h7M2 12.5h10"/></svg></button>
      <button type="button" data-justification="center" aria-label="Justify center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M4.5 8h7M3 12.5h10"/></svg></button>
      <button type="button" data-justification="right" aria-label="Justify right" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M7 8h7M4 12.5h10"/></svg></button>
    </div>
    <div class="align-button-row" role="group" aria-label="Text alignment">
      <button type="button" data-alignment="top" aria-label="Align top" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 2.5h12"/><rect x="5" y="5.5" width="6" height="8" rx="1"/></svg></button>
      <button type="button" data-alignment="center" aria-label="Align center" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="5" y="4" width="6" height="8" rx="1"/><path d="M1.5 8h3M11.5 8h3"/></svg></button>
      <button type="button" data-alignment="bottom" aria-label="Align bottom" aria-pressed="false"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><rect x="5" y="2.5" width="6" height="8" rx="1"/><path d="M2 13.5h12"/></svg></button>
    </div>
  </div>
  -->
  <div id="nodeInspectorControls" class="inspector-grid">
    <button id="nodeInspectorDismissBtn" class="span-2">Cancel</button>
    <label id="destinationRow" class="inspector-destination-row span-2"><span>Destination:</span><input id="destinationInput" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="destinationList" autocomplete="off" spellcheck="false"><select id="destinationSelect" hidden tabindex="-1"></select><div id="destinationList" role="listbox" hidden></div></label>
    <!--
      Moved by task 106 into the buttons row: <button id="walkBackBtn" class="span-2">Walk back</button>
    -->
  </div>
  <!--
    Task 153 replaced the Walk back words with a picture.
  -->
  <!--
    Task 178 old order of the row: the Walk back button first, then the nodeInspectorActions div.
  -->
  <!--
    Task 193 moved Walk back to the header, so the row below is hidden.
  -->
  <div id="nodeInspectorButtonsRow" hidden><div id="nodeInspectorActions" class="inspector-grid"></div></div>
  <div id="nodeInspectorRemovalPreview" class="inspector-grid" hidden>
    <button id="nextRemovalPathBtn">Next replacement path</button>
    <button id="confirmRemoveQuestionBtn">Confirm removal</button>
    <button id="cancelRemoveQuestionBtn" class="span-2">Cancel removal</button>
  </div>
  </div>
  <div id="multiNodeInspector" hidden>
    <textarea id="multiNodeIdList" readonly wrap="off" spellcheck="false" aria-label="Selected node IDs"></textarea>
    <div id="multiNodeActions">
      <div class="multi-node-row">
        <label class="inspector-text-row"><span>Level:</span><select id="multiNodeLevelSelect"></select></label>
        <label id="multiDecisionShapeRow" hidden><span aria-hidden="true">⬣</span><input id="multiDecisionShapeSwitch" type="checkbox" role="switch" aria-label="Decision shape: hexagon on the left, diamond on the right"><span aria-hidden="true">🔶</span></label>
      </div>
      <div id="multiNodeAlignRow" class="multi-node-row"></div>
      <div id="multiNodeClassRow" class="inspector-text-row">
        <span>Class:</span>
        <div id="multiClassPicker">
          <button type="button" id="multiClassPickerBtn"><span id="multiClassPickerSwatch" class="class-swatch"></span><span id="multiClassPickerLabel"></span></button>
          <div id="multiClassPickerList" hidden></div>
        </div>
      </div>
      <div id="multiNodeButtons" class="multi-node-row">
        <!-- Task 188: the graph actions are in the right-click menu (viewport-menu.ts).
        <button type="button" data-action="remove" title="Connect Parent to Child and Delete Node" aria-label="Connect Parent to Child and Delete Node"><svg viewBox="0 0 48 40" aria-hidden="true">${getActionIcons()['remove']}</svg></button>
        <button type="button" data-action="remove-disconnect-child" title="Disconnect Child and Delete Node" aria-label="Disconnect Child and Delete Node"><svg viewBox="0 0 48 40" aria-hidden="true">${getActionIcons()['remove-disconnect-child']}</svg></button>
        <span class="button-divider" role="separator" aria-orientation="vertical"></span>
        <button type="button" id="multiSwapBtn" title="Swap Positions" aria-label="Swap Positions" hidden><svg viewBox="0 0 48 40" aria-hidden="true">${getActionIcons()['swap-nodes']}</svg></button>
        <button type="button" id="multiLinkBtn" title="Link: add an arrow from the first selected node to the second" aria-label="Link the two nodes" hidden><svg viewBox="0 0 48 40" aria-hidden="true">${getActionIcons()['link-nodes']}</svg></button>
        <button type="button" id="multiDetachBtn" aria-label="Detach the middle node from the chain"><svg viewBox="0 0 48 40" aria-hidden="true">\${getActionIcons()['detach-node']}</svg></button>
        <button type="button" id="multiMergeBtn" aria-label="Merge a node into the chain"><svg viewBox="0 0 48 40" aria-hidden="true">${getActionIcons()['merge-node']}</svg></button>
        <span id="multiArrowDivider" class="button-divider" role="separator" aria-orientation="vertical"></span>
        -->
        <button type="button" id="multiCopyIdsBtn">copy IDs</button>
      </div>
    </div>
  </div>
</aside>`;
}
