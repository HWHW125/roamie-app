import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { buildRoutePoints, buildVisitedPlaces } from "../../lib/routePlaces.js";
import {
  HomeScreen,
  MapRouteScreen,
  MomentCarousel,
  PosterScreen,
  ProfileScreen,
  RecapScreen,
} from "./RoamieApp.jsx";

const analytics = {
  cities: 1,
  moments: 8,
  photos: 24,
  favoriteMood: "Happy",
};

describe("PosterScreen", () => {
  it("updates the poster and selected state when a palette is chosen", () => {
    render(
      <PosterScreen
        trip={{ city: "Hangzhou", date: "Jun 2 - Jun 17" }}
        analytics={analytics}
        selected="Postcard"
        setSelected={vi.fn()}
        onBack={vi.fn()}
      />
    );

    const preview = screen.getByTestId("poster-preview");
    const meadow = screen.getByRole("radio", { name: "Meadow Mint" });

    expect(preview).toHaveAttribute("data-palette", "sunset");
    expect(meadow).toHaveAttribute("aria-checked", "false");

    fireEvent.click(meadow);

    expect(preview).toHaveAttribute("data-palette", "meadow");
    expect(preview).toHaveClass("from-mint", "to-sky");
    expect(meadow).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("Meadow Mint")).toBeInTheDocument();
  });
});

describe("MapRouteScreen", () => {
  it("includes named places even when the user did not grant GPS access", () => {
    const points = buildRoutePoints([
      {
        id: "no-gps",
        place: "West Lake",
        happened_at: "2026-06-02T09:30:00.000Z",
      },
    ]);

    expect(points).toHaveLength(1);
    expect(points[0]).toMatchObject({
      id: "no-gps",
      place: "West Lake",
      hasCoordinates: false,
      x: 18,
      y: 66,
    });
  });

  it("lights one map point per place while keeping every visit record", () => {
    const places = buildVisitedPlaces([
      {
        id: "first",
        place: "West Lake",
        happened_at: "2026-06-02T09:30:00.000Z",
        latitude: 30.25,
        longitude: 120.15,
        x: 24,
        y: 58,
        mood: "Calm",
        moment_photos: [{ id: "photo-1" }],
      },
      {
        id: "second",
        place: "West Lake",
        happened_at: "2026-06-03T16:20:00.000Z",
        latitude: 30.251,
        longitude: 120.151,
        x: 26,
        y: 56,
        mood: "Happy",
        moment_photos: [{ id: "photo-2" }],
      },
      {
        id: "third",
        place: "Tea Museum",
        happened_at: "2026-06-04T10:00:00.000Z",
        latitude: 30.22,
        longitude: 120.12,
        x: 72,
        y: 28,
        mood: "Cozy",
        moment_photos: [],
      },
    ]);

    expect(places).toHaveLength(2);
    expect(places[0]).toMatchObject({
      place: "West Lake",
      visits: 2,
      photos: 2,
      moods: ["Calm", "Happy"],
    });
    expect(places[0].records.map((record) => record.id)).toEqual(["second", "first"]);
    expect(places[1].place).toBe("Tea Museum");
  });

  it("changes the active location and uploads photos to that stop", async () => {
    const addPhotos = vi.fn().mockResolvedValue(undefined);
    const stops = [
      {
        id: "first",
        place: "West Lake",
        happened_at: "2026-06-02T09:30:00.000Z",
        time: "09:30",
        mood: "Calm",
        note: "Morning by the water.",
        photos: 0,
        moment_photos: [],
        x: 24,
        y: 58,
      },
      {
        id: "second",
        place: "Tea Museum",
        happened_at: "2026-06-02T14:20:00.000Z",
        time: "14:20",
        mood: "Happy",
        note: "A quiet tea garden.",
        photos: 0,
        moment_photos: [],
        x: 72,
        y: 28,
      },
    ];

    function RouteHarness() {
      const [selected, setSelected] = useState(0);
      const [replay, setReplay] = useState(false);

      return (
        <MapRouteScreen
          stops={stops}
          selected={selected}
          setSelected={setSelected}
          replay={replay}
          setReplay={setReplay}
          onAddPhotos={addPhotos}
          onBack={vi.fn()}
        />
      );
    }

    render(<RouteHarness />);

    const panel = screen.getByTestId("route-location-panel");
    expect(panel).toHaveAttribute("data-location-id", "first");

    fireEvent.click(screen.getByRole("button", { name: "Tea Museum" }));

    expect(panel).toHaveAttribute("data-location-id", "second");
    expect(within(panel).getByText("A quiet tea garden.")).toBeInTheDocument();

    const file = new File(["photo"], "tea-garden.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByLabelText("Upload Photos"), { target: { files: [file] } });

    await waitFor(() => expect(addPhotos).toHaveBeenCalledWith("second", [file]));
  });
});

describe("RecapScreen", () => {
  it("opens the matching personal details for each metric card", () => {
    const recapAnalytics = {
      ...analytics,
      places: 1,
      trips: 1,
      distanceKm: 12.5,
      stamps: [],
      cityDetails: [
        {
          city: "Hangzhou",
          country: "China",
          tripCount: 1,
          latestDate: "2026-06-02",
          trips: [
            {
              id: "trip-1",
              name: "West Lake Weekend",
              startDate: "2026-06-02",
              endDate: "2026-06-03",
              status: "finished",
            },
          ],
        },
      ],
      momentDetails: [],
      photoDetails: [],
      placeDetails: [
        {
          place: "West Lake",
          city: "Hangzhou",
          visitCount: 2,
          photoCount: 4,
          latestDate: "2026-06-03T10:00:00.000Z",
          moods: ["Calm"],
        },
      ],
    };

    render(
      <RecapScreen analytics={recapAnalytics} loading={false} error="" onRetry={vi.fn()} onPoster={vi.fn()} />
    );

    fireEvent.click(screen.getByRole("button", { name: /Cities/ }));
    expect(screen.getByTestId("recap-detail-panel")).toHaveTextContent("Hangzhou");
    expect(screen.getByTestId("recap-detail-panel")).toHaveTextContent("West Lake Weekend");

    fireEvent.click(screen.getByRole("button", { name: /Places/ }));
    expect(screen.getByTestId("recap-detail-panel")).toHaveTextContent("West Lake");
    expect(screen.getByTestId("recap-detail-panel")).toHaveTextContent("2 visits");
  });
});

describe("MomentCarousel", () => {
  it("converts vertical wheel movement into horizontal scrolling", () => {
    const moments = ["Beijing", "Shanghai", "Guangzhou"].map((place, index) => ({
      id: `moment-${index}`,
      place,
      note: "Travel note",
      time: `10:0${index}`,
      photos: 0,
      moment_photos: [],
    }));

    render(<MomentCarousel moments={moments} onMoment={vi.fn()} />);

    const carousel = screen.getByLabelText("Travel moments carousel");
    Object.defineProperties(carousel, {
      clientWidth: { configurable: true, value: 320 },
      scrollWidth: { configurable: true, value: 720 },
      scrollLeft: { configurable: true, value: 0, writable: true },
    });

    fireEvent.wheel(carousel, { deltaX: 0, deltaY: 96 });

    expect(carousel.scrollLeft).toBe(96);
    expect(screen.queryByRole("button", { name: "Show more moments" })).not.toBeInTheDocument();
  });
});

describe("HomeScreen", () => {
  it("opens notifications, tracks read state and navigates to the profile", () => {
    const onMoment = vi.fn();
    const onProfile = vi.fn();
    const userId = "home-user";
    const latestMoment = {
      id: "moment-1",
      place: "West Lake",
      note: "Morning light",
      time: "09:30",
      photos: 1,
      moment_photos: [],
    };

    render(
      <HomeScreen
        userId={userId}
        avatarUrl=""
        trip={{
          id: "trip-1",
          name: "Hangzhou Weekend",
          date: "Jun 14 - Jun 16",
          statusValue: "ongoing",
          moments: 1,
          distance: "8.0 km",
        }}
        moments={[latestMoment]}
        routeStops={[{ id: "route-1" }]}
        momentsLoading={false}
        momentsError=""
        onRetryMoments={vi.fn()}
        tripsLoading={false}
        tripsError=""
        onRetryTrips={vi.fn()}
        onCreate={vi.fn()}
        onRecord={vi.fn()}
        onMap={vi.fn()}
        onRecap={vi.fn()}
        onTrip={vi.fn()}
        onMoment={onMoment}
        onProfile={onProfile}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Notifications, 3 unread" }));
    expect(screen.getByTestId("home-notification-center")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Latest moment saved: West Lake · 09:30",
      })
    );
    expect(onMoment).toHaveBeenCalledWith(latestMoment);
    expect(screen.queryByTestId("home-notification-center")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Notifications, 2 unread" }));
    fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close notifications" }));
    fireEvent.click(screen.getByRole("button", { name: "Open profile" }));
    expect(onProfile).toHaveBeenCalledOnce();
  });
});

describe("ProfileScreen", () => {
  it("opens the matching profile statistic details", () => {
    const profileAnalytics = {
      cities: 1,
      travelDays: 3,
      moments: 2,
      stamps: [{ city: "Hangzhou", count: 1, mood: "Happy" }],
      cityDetails: [
        {
          city: "Hangzhou",
          country: "China",
          tripCount: 1,
          latestDate: "2026-06-02",
          trips: [],
        },
      ],
      tripDetails: [
        {
          id: "trip-1",
          name: "West Lake Weekend",
          city: "Hangzhou",
          startDate: "2026-06-02",
          endDate: "2026-06-04",
          days: 3,
        },
      ],
      momentDetails: [],
    };

    render(
      <ProfileScreen
        user={{ email: "traveler@example.com", user_metadata: {} }}
        profile={{ display_name: "Traveler", bio: "" }}
        avatarUrl=""
        analytics={profileAnalytics}
        trips={[]}
        loading={false}
        loadError=""
        onSave={vi.fn()}
        onAvatarUpload={vi.fn()}
        onSignOut={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Cities visited/ }));
    expect(screen.getByTestId("profile-stat-detail")).toHaveTextContent("Hangzhou");

    fireEvent.click(screen.getByRole("button", { name: /Travel days/ }));
    expect(screen.getByTestId("profile-stat-detail")).toHaveTextContent("West Lake Weekend");
    expect(screen.getByTestId("profile-stat-detail")).toHaveTextContent("3 days");
  });

  it("opens and operates each profile setting panel", async () => {
    const passwordReset = vi.fn().mockResolvedValue(undefined);
    const profileAnalytics = {
      cities: 2,
      trips: 2,
      travelDays: 5,
      moments: 3,
      photos: 4,
      places: 2,
      distanceKm: 12,
      stamps: [],
      cityDetails: [],
      tripDetails: [],
      momentDetails: [],
      placeDetails: [],
    };

    render(
      <ProfileScreen
        user={{
          id: "user-1",
          email: "traveler@example.com",
          email_confirmed_at: "2026-06-01T10:00:00.000Z",
          created_at: "2026-06-01T10:00:00.000Z",
          user_metadata: {},
        }}
        profile={{ display_name: "Traveler", bio: "" }}
        avatarUrl=""
        analytics={profileAnalytics}
        trips={[]}
        loading={false}
        loadError=""
        onSave={vi.fn()}
        onAvatarUpload={vi.fn()}
        onPasswordReset={passwordReset}
        onSignOut={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Account/ }));
    expect(screen.getByTestId("profile-setting-panel")).toHaveAttribute("data-setting", "account");
    expect(screen.getByTestId("profile-setting-panel")).toHaveClass(
      "animate-drawerIn",
      "w-[82%]",
      "bg-white",
      "rounded-l-[32px]"
    );
    expect(screen.getByTestId("profile-setting-backdrop")).toHaveClass("animate-drawerBackdrop");
    fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
    await waitFor(() => expect(passwordReset).toHaveBeenCalledWith("traveler@example.com"));
    fireEvent.click(screen.getByTestId("profile-setting-backdrop"));
    expect(screen.queryByTestId("profile-setting-panel")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Notification/ }));
    expect(screen.getByTestId("profile-setting-panel")).toHaveAttribute("data-setting", "notifications");
    const weeklyRecap = screen.getByRole("switch", { name: "Weekly recap" });
    expect(weeklyRecap).toHaveAttribute("aria-checked", "true");
    fireEvent.click(weeklyRecap);
    expect(weeklyRecap).toHaveAttribute("aria-checked", "false");
    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    fireEvent.click(screen.getByRole("button", { name: /Travel Backup/ }));
    expect(screen.getByTestId("profile-setting-panel")).toHaveAttribute("data-setting", "backup");
    const createObjectUrl = vi.fn(() => "blob:roamie-backup");
    const revokeObjectUrl = vi.fn();
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectUrl });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectUrl });

    fireEvent.click(screen.getByRole("button", { name: "Download JSON backup" }));
    expect(createObjectUrl).toHaveBeenCalledOnce();
    expect(anchorClick).toHaveBeenCalledOnce();
    expect(revokeObjectUrl).toHaveBeenCalledWith("blob:roamie-backup");
    anchorClick.mockRestore();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("profile-setting-panel")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /App Settings/ }));
    expect(screen.getByTestId("profile-setting-panel")).toHaveAttribute("data-setting", "settings");
    const largerText = screen.getByRole("switch", { name: "Larger interface text" });
    fireEvent.click(largerText);
    expect(document.documentElement).toHaveClass("roamie-larger-text");
    fireEvent.click(largerText);
    expect(document.documentElement).not.toHaveClass("roamie-larger-text");
  });
});
