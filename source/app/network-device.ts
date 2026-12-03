import { spawnSync } from "node:child_process";

export type RunDnsSd = (dnsSdArguments: string[]) => Promise<string>;

export function readMountTable(): string {
    return spawnSync("mount", { encoding: "utf8" }).stdout;
}

// A network volume line reads: //user@host/share on /Volumes/share (smbfs, ...)
export function findNetworkHost(mountTable: string, path: string): string | null {
    for (const line of mountTable.split("\n")) {
        const volume = line.match(/^\/\/(?:[^@/]*@)?([^/]+)\/.* on (.+) \((?:smbfs|afpfs)[,)]/);
        if (!volume)
            continue;
        if (path.startsWith(volume[2]! + "/"))
            return volume[1]!;
    }
    return null;
}

// dns-sd never ends by itself, so it is stopped after it had time to answer.
async function runDnsSdForTwoSeconds(dnsSdArguments: string[]) {
    const search = Bun.spawn(["dns-sd", ...dnsSdArguments], { stdout: "pipe", timeout: 2000 });
    return new Response(search.stdout).text();
}

// The name that a computer announces, for example "Matkat’s MacBook Pro". The host is the answer when no computer announces it.
export async function findDeviceName(host: string, runDnsSd: RunDnsSd = runDnsSdForTwoSeconds): Promise<string> {
    const hostLabel = decodeURIComponent(host.replace(/(\._(smb|afpovertcp)\._tcp)?\.local\.?$/, ""));
    const browseOutput = await runDnsSd(["-B", "_smb._tcp", "local"]);
    const names = [...browseOutput.matchAll(/\sAdd\s.*\s_smb\._tcp\.\s+(.+)$/gm)].map((line) => line[1]!.trim());
    if (names.includes(hostLabel))
        return hostLabel;
    for (const name of new Set(names)) {
        const resolveOutput = await runDnsSd(["-L", name, "_smb._tcp", "local"]);
        if (resolveOutput.toLowerCase().includes(`can be reached at ${hostLabel.toLowerCase()}.local.:`))
            return name;
    }
    return host;
}

const deviceNamesByHost = new Map<string, string>();

// Every edit saves the file, so the slow name search runs one time for each host.
export async function getDeviceHeaders(path: string, mountTable: string, runDnsSd?: RunDnsSd): Promise<Record<string, string>> {
    const host = findNetworkHost(mountTable, path);
    if (host === null)
        return {};
    let deviceName = deviceNamesByHost.get(host);
    if (deviceName === undefined) {
        deviceName = await findDeviceName(host, runDnsSd);
        deviceNamesByHost.set(host, deviceName);
    }
    // A header holds only plain characters, and a computer name can hold others.
    return { "X-Device-Name": encodeURIComponent(deviceName) };
}
