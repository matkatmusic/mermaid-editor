import { spawn } from "node:child_process";

export function stopProcessWhenParentExits(targetProcessId: number) {
    // `cat` ends when its input pipe closes, even on SIGKILL. The start time check guards a reused process number.
    const watcherScript = 'target_start=$(ps -o lstart= -p "$0"); cat > /dev/null; [ "$(ps -o lstart= -p "$0")" = "$target_start" ] && kill -9 "$0"';
    // detached: a kill of this process group must not also kill the watcher.
    const watcher = spawn("sh", ["-c", watcherScript, String(targetProcessId)], { stdio: ["pipe", "ignore", "ignore"], detached: true });
    watcher.unref();
}
