/** The application owns permissions, timeout, transport and receipt correlation. */
export type DeviceOutcome = "accepted" | "rejected" | "timeout" | "mismatch";
export type DevicePhase = DeviceOutcome | "idle" | "confirmation" | "pending" | "cancelled" | "denied" | "offline";
export interface DeviceRequest {
  id: number;
  phase: DevicePhase;
  target: number;
  readback: number;
  deadline: number;
}

export function startDeviceRequest(current: DeviceRequest, target: number, online: boolean, allowed: boolean): DeviceRequest {
  if (current.phase === "pending" || current.phase === "confirmation") return current;
  if (!Number.isInteger(target) || target < 36 || target > 60) throw new RangeError("Invalid simulated flow");
  return { ...current, id: current.id + 1, target, deadline: 0,
    phase: !online ? "offline" : !allowed ? "denied" : "confirmation" };
}

export function confirmDeviceRequest(current: DeviceRequest, online: boolean, allowed: boolean, now: number): DeviceRequest {
  if (current.phase !== "confirmation") return current;
  if (!online || !allowed) return { ...current, phase: online ? "denied" : "offline" };
  return { ...current, phase: "pending", deadline: now + 1500 };
}

/** A transport ACK only authorizes a read. Measured data is never assigned from the target. */
export function resolveDeviceRequest(current: DeviceRequest, id: number, now: number, readback?: number | "reject"): DeviceRequest {
  if (current.id !== id || current.phase !== "pending") return current;
  if (now >= current.deadline) return { ...current, phase: "timeout" };
  if (readback === "reject") return { ...current, phase: "rejected" };
  if (readback === undefined || !Number.isFinite(readback) || readback < 36 || readback > 60) return current;
  return { ...current, readback, phase: readback === current.target ? "accepted" : "mismatch" };
}
