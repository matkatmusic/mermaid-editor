import { registerFileChangeReporter } from "./serverWatch.ts";

// let watcher;
// let watcher: FSWatcher;
// const stream = new ReadableStream({
// watcher = watch(openedFilePath, () => {
// watcher.close();
export function createOpenedFileChangeStream(openedFilePath: string) {
    let stopWatching: (() => void) | undefined = undefined;
    return new ReadableStream<Uint8Array>({
        start(controller) {
            controller.enqueue(new TextEncoder().encode(":ok\n\n"));
            function pushChange() {
                controller.enqueue(new TextEncoder().encode("data: changed\n\n"));
            }
            stopWatching = registerFileChangeReporter(openedFilePath, pushChange);
        },
        cancel() {
            stopWatching!();
        },
    });
}
