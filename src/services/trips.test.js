import { describe, expect, it, vi } from "vitest";

vi.mock("../lib/supabase.js", () => ({
  requireSupabase: vi.fn(),
}));

describe("trip service module", () => {
  it("can be imported without creating a Supabase request", async () => {
    const module = await import("./trips.js");
    expect(module.listTrips).toBeTypeOf("function");
    expect(module.createTrip).toBeTypeOf("function");
  });

  it("uses the first uploaded moment photo as the trip cover", async () => {
    const { mapTrip } = await import("./trips.js");
    const trip = mapTrip({
      id: "trip-1",
      name: "Hangzhou",
      start_date: "2026-06-02",
      end_date: "2026-06-17",
      status: "ongoing",
      distance_km: 0,
      moments: [
        {
          id: "later",
          place_name: "Tea Museum",
          happened_at: "2026-06-03T10:00:00.000Z",
          moment_photos: [{ id: "photo-3", storage_path: "later.jpg", sort_order: 0 }],
        },
        {
          id: "first",
          place_name: "West Lake",
          happened_at: "2026-06-02T10:00:00.000Z",
          moment_photos: [
            { id: "photo-2", storage_path: "second.jpg", sort_order: 1 },
            { id: "photo-1", storage_path: "cover.jpg", sort_order: 0 },
          ],
        },
      ],
    });

    expect(trip.coverPhoto.storage_path).toBe("cover.jpg");
    expect(trip.moments).toBe(2);
    expect(trip.places).toBe(2);
    expect(trip.photos).toBe(3);
  });
});
