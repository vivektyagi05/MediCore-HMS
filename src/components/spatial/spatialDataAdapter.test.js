import { describe, expect, it } from "vitest";
import { buildWayfindingRoute, getRoomDoorWorld, SAMPLE_DEMO_BLUEPRINT } from "./spatialDataAdapter";

describe("spatialDataAdapter", () => {
  it("computes multi-floor Dijkstra corridor route via lift core for Floor 3 room", () => {
    const icuRoom = SAMPLE_DEMO_BLUEPRINT.rooms.find((r) => r.roomNumber === "302");
    const route = buildWayfindingRoute(icuRoom, 4.4, SAMPLE_DEMO_BLUEPRINT.facility);
    expect(route.points.length).toBeGreaterThanOrEqual(7);
    expect(route.distanceMeters).toBeGreaterThan(20);
    expect(route.steps.some((s) => s.includes("Floor 3"))).toBe(true);
    expect(route.steps.some((s) => s.includes("Lift"))).toBe(true);
    expect(route.points[route.points.length - 1][1]).toBeCloseTo(2 * 4.4 + 0.38, 2);
  });

  it("computes corridor concourse & door entry route for Floor 1 room", () => {
    const erRoom = SAMPLE_DEMO_BLUEPRINT.rooms.find((r) => r.roomNumber === "102");
    const route = buildWayfindingRoute(erRoom, 4.4, SAMPLE_DEMO_BLUEPRINT.facility);
    const door = getRoomDoorWorld(erRoom);
    expect(route.points.length).toBeGreaterThanOrEqual(5);
    expect(route.steps.length).toBeGreaterThanOrEqual(4);
    expect(route.points[route.points.length - 2][0]).toBeCloseTo(door.x, 1);
    expect(route.points[route.points.length - 2][2]).toBeCloseTo(door.z, 1);
  });

  it("recalculates route when a custom origin room is chosen", () => {
    const erRoom = SAMPLE_DEMO_BLUEPRINT.rooms.find((r) => r.roomNumber === "102");
    const icuRoom = SAMPLE_DEMO_BLUEPRINT.rooms.find((r) => r.roomNumber === "302");
    const route = buildWayfindingRoute(icuRoom, 4.4, SAMPLE_DEMO_BLUEPRINT.facility, erRoom);
    expect(route.steps[0]).toContain("Room 102");
    expect(route.distanceMeters).toBeGreaterThan(0);
  });
});
