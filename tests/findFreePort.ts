import { createServer, type AddressInfo } from "node:net";

// Port 0 asks the system for a free port, so two runs never collide on one fixed port.
export function findFreePort(): Promise<number> {
    return new Promise<number>((resolve) => {
        const probe = createServer();
        const closeProbeAndResolve = () => {
            const { port } = probe.address() as AddressInfo;
            const reportPort = () => resolve(port);
            probe.close(reportPort);
        };
        probe.listen(0, closeProbeAndResolve);
    });
}

export function isPortFree(port: number) {
    return new Promise<boolean>((resolve) => {
        const probe = createServer();
        const reportBusy = () => resolve(false);
        const reportFree = () => resolve(true);
        const closeProbe = () => probe.close(reportFree);
        probe.once("error", reportBusy);
        probe.once("listening", closeProbe);
        probe.listen(port, "0.0.0.0");
    });
}
