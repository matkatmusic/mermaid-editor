import { test } from "node:test";
import assert from "node:assert/strict";
import { findDeviceName, findNetworkHost, getDeviceHeaders } from "./network-device.ts";

const DIAGRAM_PATH = "/Volumes/matkatmusicllc/Programming/diagram.mmd";

function buildMountTable(host: string) {
    return [
        "/dev/disk3s1s1 on / (apfs, sealed, local, read-only, journaled)",
        `//matkatmusicllc@${host}/matkatmusicllc on /Volumes/matkatmusicllc (smbfs, nodev, nosuid, mounted by charles)`,
    ].join("\n");
}

const BROWSE_OUTPUT = [
    "Timestamp     A/R    Flags  if Domain               Service Type         Instance Name",
    "12:17:16.238  Add        3   1 local.               _smb._tcp.           Charles’s iMac",
    "12:17:16.238  Add        2  14 local.               _smb._tcp.           Matkat’s MacBook Pro",
].join("\n");

async function runFakeDnsSd(dnsSdArguments: string[]) {
    if (dnsSdArguments[0] === "-B")
        return BROWSE_OUTPUT;
    const hostByName: Record<string, string> = { "Charles’s iMac": "Charless-iMac", "Matkat’s MacBook Pro": "Matkats-MacBook-Pro" };
    return `12:17:19.249  x._smb._tcp.local. can be reached at ${hostByName[dnsSdArguments[1]!]}.local.:445 (interface 14)`;
}

test("test_a_path_on_a_network_volume_gives_the_host_of_the_mount_table", () => {
    assert.equal(findNetworkHost(buildMountTable("Matkats-MacBook-Pro._smb._tcp.local"), DIAGRAM_PATH), "Matkats-MacBook-Pro._smb._tcp.local");
});

test("test_a_path_on_a_local_disk_gives_no_host", () => {
    assert.equal(findNetworkHost(buildMountTable("Matkats-MacBook-Pro.local"), "/Users/charles/diagram.mmd"), null);
});

for (const host of ["Matkats-MacBook-Pro._smb._tcp.local", "Matkats-MacBook-Pro.local", "Matkat%E2%80%99s%20MacBook%20Pro._smb._tcp.local"]) {
    test(`test_the_host_${host}_gives_the_name_of_the_computer`, async () => {
        assert.equal(await findDeviceName(host, runFakeDnsSd), "Matkat’s MacBook Pro");
    });
}

test("test_a_host_that_no_computer_announces_gives_the_address", async () => {
    assert.equal(await findDeviceName("192.168.1.20", runFakeDnsSd), "192.168.1.20");
});

test("test_a_network_path_gives_a_header_with_the_computer_name", async () => {
    const headers = await getDeviceHeaders(DIAGRAM_PATH, buildMountTable("Matkats-MacBook-Pro.local"), runFakeDnsSd);
    assert.equal(decodeURIComponent(headers["X-Device-Name"]!), "Matkat’s MacBook Pro");
});

test("test_a_local_path_gives_no_header", async () => {
    assert.deepEqual(await getDeviceHeaders("/tmp/diagram.mmd", buildMountTable("Matkats-MacBook-Pro.local"), runFakeDnsSd), {});
});
