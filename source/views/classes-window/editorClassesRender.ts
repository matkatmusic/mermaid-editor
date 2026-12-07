import { classesError, classesList, codeBox } from '../../app/dom.ts';
import { getLevelColorKeys, parseClassDefs } from '../../model/classLines.ts';
import type { ClassDef } from '../../model/classLines.ts';
import { computeLevelShade } from '../../model/nodeLevel.ts';
import type { Rgb } from '../../model/nodeLevel.ts';
import { readRgb } from '../main-diagram/nodeLevelMarks.ts';

// A color input takes only the form #rrggbb.
function buildHexColor(color: Rgb) {
    const hexChannels: string[] = [];
    for (const channel of color)
        hexChannels.push(channel.toString(16).padStart(2, '0'));
    return '#' + hexChannels.join('');
}

function buildClassRowMarkup(def: ClassDef, levelsCheckedAttribute: string, levelPickerStyle: string, levelOneColor: string, levelFiveColor: string) {
    return `
    <div class="classes-row" data-class-name="${def.name}">
      <input type="color" class="classes-fill" value="${def.fill}">
      <input type="color" class="classes-stroke" value="${def.stroke}">
      <span class="classes-levels"><input type="checkbox" aria-label="Levels" ${levelsCheckedAttribute}></span>
      <input type="color" class="classes-level1" style="${levelPickerStyle}" aria-label="Level 1" data-level-key="${getLevelColorKeys().Lowest}" value="${levelOneColor}">
      <input type="color" class="classes-level5" style="${levelPickerStyle}" aria-label="Level 5" data-level-key="${getLevelColorKeys().Highest}" value="${levelFiveColor}">
      <input type="text" class="classes-name" value="${def.name}">
      <button type="button" class="classes-delete">Delete</button>
    </div>
    <div class="dialog-error classes-name-error"></div>`;
}

function buildClassRowHtml(def: ClassDef) {
    // With no picked color, level 1 is the dark shade of the fill and level 5 is the fill.
    const levelOneColor = def.level1 ?? buildHexColor(computeLevelShade(readRgb(def.fill), 1));
    const levelFiveColor = def.level5 ?? def.fill;
    // <label class="classes-level">Level 1 <input type="color" class="classes-level1" data-level-key="${LevelColorKey.Lowest}" value="${levelOneColor}"></label>
    // <label class="classes-level">Level 5 <input type="color" class="classes-level5" data-level-key="${LevelColorKey.Highest}" value="${levelFiveColor}"></label>
    // <input type="color" class="classes-level1" aria-label="Level 1" data-level-key="${LevelColorKey.Lowest}" value="${levelOneColor}">
    // <input type="color" class="classes-level5" aria-label="Level 5" data-level-key="${LevelColorKey.Highest}" value="${levelFiveColor}">
    const levelsCheckedAttribute = def.isLevelsOff ? '' : 'checked';
    // visibility, not display: the hidden pickers keep their columns under the headers.
    const levelPickerStyle = def.isLevelsOff ? 'visibility: hidden' : '';
    return buildClassRowMarkup(def, levelsCheckedAttribute, levelPickerStyle, levelOneColor, levelFiveColor);
}

// File menu > Classes... dialog (list every class; edit, rename, or delete it)
export function renderClassesDialog() {
    const defs = parseClassDefs(codeBox.value);
    const rowHtmlParts: string[] = [];
    for (const def of defs)
        rowHtmlParts.push(buildClassRowHtml(def));
    // classesList.innerHTML = rowHtmlParts.join('');
    // const headerHtml = '<div class="classes-header"><span></span><span></span><span>Level 1</span><span>Level 5</span></div>';
    const headerHtml = '<div class="classes-header"><span>fill</span><span>stroke</span><span>Levels</span><span>Level 1</span><span>Level 5</span></div>';
    classesList.innerHTML = headerHtml + rowHtmlParts.join('');
    classesError.textContent = '';
}
