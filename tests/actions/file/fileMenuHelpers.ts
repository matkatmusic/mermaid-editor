// What the New button writes: one block and the 8 default classes.
export function getNewDocumentSource(): string {
    return [
        'flowchart TD',
        '  B_NEW[New idea]',
        '  classDef information fill:#ffffff,stroke:#000000',
        '  classDef Decision fill:#ffff00,stroke:#000000',
        '  classDef Yes-path fill:#00ff00,stroke:#000000',
        '  classDef No-path fill:#ff0000,stroke:#000000',
        '  classDef Checkpoint fill:#ff8000,stroke:#000000',
        '  classDef Action fill:#fc00ff,stroke:#000000',
        '  classDef Question fill:#79d4fb,stroke:#000000',
        '  classDef Answer fill:#5df9b5,stroke:#000000',
    ].join('\n');
}
