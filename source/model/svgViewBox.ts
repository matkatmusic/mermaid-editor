export function getViewBoxSize(svgText: string) {
    const match = svgText.match(/viewBox="[^"]*?\s([\d.]+)\s([\d.]+)"/)!;
    const [, w, h] = match;
    return { width: Number(w), height: Number(h) };
}
