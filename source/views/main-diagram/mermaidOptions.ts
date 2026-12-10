import { getLabelMarginX } from '../../model/nodeSizePaddings.ts';

// A label wraps at 80 "0" characters of the Mermaid label font, as an IDE wraps its lines.
function getLabelWrapWidthInPixels() {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;font:16px "trebuchet ms", verdana, arial, sans-serif;width:80ch';
    document.body.appendChild(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    // Mermaid measures a label without its negative side margins, so the wrap width is 80 characters minus both margins.
    return width - 2 * getLabelMarginX();
}
export function isDarkTheme() {
    return document.body.classList.contains('dark');
}
export function getMermaidOptions() {
    return { startOnLoad: false, suppressErrorRendering: true, maxTextSize: 1000000, maxEdges: 1500, flowchart: { wrappingWidth: getLabelWrapWidthInPixels(), minNodeWidth: 0 }, theme: isDarkTheme() ? 'dark' as const : 'default' as const, themeVariables: isDarkTheme() ? { primaryColor: '#ececff', nodeBkg: '#ececff', mainBkg: '#ececff', primaryTextColor: '#000', nodeTextColor: '#000', primaryBorderColor: '#9370db', nodeBorder: '#9370db' } : {} };
}
