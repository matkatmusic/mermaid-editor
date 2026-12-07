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
        const isPathOnVolume = path.startsWith(volume[2]! + "/");
        if (isPathOnVolume)
            return volume[1]!;
    }
    return null;
}

// dns-sd never ends by itself, so it is stopped after it had time to answer.
async function executeDnsSdForTwoSeconds(dnsSdArguments: string[]) {
    const search = Bun.spawn(["dns-sd", ...dnsSdArguments], { stdout: "pipe", timeout: 2000 });
    return new Response(search.stdout).text();
}

function findAnnouncedNames(browseOutput: string): string[] {
    const names: string[] = [];
    for (const announcement of browseOutput.matchAll(/\sAdd\s.*\s_smb\._tcp\.\s+(.+)$/gm)) {
        const announcedName = announcement[1]!.trim();
        names.push(announcedName);
    }
    return names;
}

function isReachedAtHost(resolveOutput: string, hostLabel: string): boolean {
    const lowerCaseResolveOutput = resolveOutput.toLowerCase();
    return lowerCaseResolveOutput.includes(`can be reached at ${hostLabel.toLowerCase()}.local.:`);
}

// The name that a computer announces, for example "Matkat’s MacBook Pro". Without an announcement, the host is the answer.
export async function findDeviceName(host: string, runDnsSd: RunDnsSd = executeDnsSdForTwoSeconds): Promise<string> {
    const hostLabel = decodeURIComponent(host.replace(/(\._(smb|afpovertcp)\._tcp)?\.local\.?$/, ""));
    const browseOutput = await runDnsSd(["-B", "_smb._tcp", "local"]);
    const names = findAnnouncedNames(browseOutput);
    const isHostAnnounced = names.includes(hostLabel);
    if (isHostAnnounced)
        return hostLabel;
    for (const name of new Set(names)) {
        const resolveOutput = await runDnsSd(["-L", name, "_smb._tcp", "local"]);
        const isNameReachableAtHost = isReachedAtHost(resolveOutput, hostLabel);
        if (isNameReachableAtHost)
            return name;
    }
    return host;
}

class DeviceNameCache {
    private static instance = new DeviceNameCache();
    public deviceNamesByHost = new Map<string, string>();
    private constructor() {}
    public static getInstance(): DeviceNameCache {
        return DeviceNameCache.instance;
    }
}

// Every edit saves the file, so the slow name search runs one time for each host.
export async function getDeviceHeaders(path: string, mountTable: string, runDnsSd?: RunDnsSd): Promise<Record<string, string>> {
    const host = findNetworkHost(mountTable, path);
    if (host === null)
        return {};
    const deviceNamesByHost = DeviceNameCache.getInstance().deviceNamesByHost;
    let deviceName = deviceNamesByHost.get(host);
    if (deviceName === undefined) {
        deviceName = await findDeviceName(host, runDnsSd);
        deviceNamesByHost.set(host, deviceName);
    }
    // A header holds only plain characters, and a computer name can hold others.
    return { "X-Device-Name": encodeURIComponent(deviceName) };
}
