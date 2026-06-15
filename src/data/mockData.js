import {
  Backpack,
  Camera,
  Coffee,
  Compass,
  Heart,
  ImagePlus,
  MapPin,
  Mountain,
  Plane,
  Route,
  Sparkles,
  Stamp,
  Sun,
} from "lucide-react";

export const trips = [
  {
    id: 1,
    name: "Seoul Weekend",
    city: "Seoul",
    date: "Jun 10 - Jun 13",
    status: "Ongoing",
    mood: "Happy",
    moments: 12,
    places: 6,
    distance: "4.8 km",
    palette: "from-sky/80 via-mint to-yellow/80",
  },
  {
    id: 2,
    name: "Tokyo Spring",
    city: "Tokyo",
    date: "Apr 12 - Apr 16",
    status: "Finished",
    mood: "Sweet",
    moments: 26,
    places: 9,
    distance: "8.2 km",
    palette: "from-coral/70 via-yellow/80 to-cream",
  },
  {
    id: 3,
    name: "Lapland Snow Trip",
    city: "Lapland",
    date: "Dec 03 - Dec 08",
    status: "Finished",
    mood: "Chill",
    moments: 42,
    places: 13,
    distance: "18 km",
    palette: "from-sky via-white to-mint/70",
  },
];

export const moments = [
  {
    id: 1,
    place: "Bukchon Street",
    time: "09:30",
    mood: "Sunny",
    note: "A tiny street with the softest afternoon light.",
    tint: "bg-yellow",
    icon: Sun,
  },
  {
    id: 2,
    place: "Blue Bottle Samcheong",
    time: "11:10",
    mood: "Cozy",
    note: "Coffee break with a postcard view.",
    tint: "bg-mint",
    icon: Coffee,
  },
  {
    id: 3,
    place: "Namsan Lookout",
    time: "18:20",
    mood: "Wow",
    note: "The whole city glowed like a tiny map.",
    tint: "bg-coral/80",
    icon: Mountain,
  },
];

export const routeStops = [
  { place: "Guesthouse", time: "08:40", mood: "Ready", photos: 2, x: 18, y: 64 },
  { place: "Bukchon Street", time: "09:30", mood: "Sunny", photos: 6, x: 34, y: 30 },
  { place: "Museum Lane", time: "12:15", mood: "Calm", photos: 4, x: 57, y: 45 },
  { place: "Namsan Lookout", time: "18:20", mood: "Wow", photos: 9, x: 78, y: 24 },
];

export const stamps = [
  { city: "Seoul", count: "1 trip", mood: "Happy", color: "bg-orange", icon: MapPin },
  { city: "Tokyo", count: "2 trips", mood: "Sweet", color: "bg-coral", icon: Sparkles },
  { city: "Kyoto", count: "2 trips", mood: "Calm", color: "bg-mint", icon: Stamp },
  { city: "Paris", count: "Locked", mood: "Next", color: "bg-beige", icon: Plane },
];

export const recapItems = [
  { label: "Cities", value: "8", icon: MapPin, color: "bg-mint" },
  { label: "Moments", value: "42", icon: Camera, color: "bg-yellow" },
  { label: "Photos", value: "128", icon: ImagePlus, color: "bg-sky" },
  { label: "Places", value: "26", icon: Route, color: "bg-coral/80" },
];

export const onboarding = [
  {
    title: "Plan a little trip, big or small.",
    copy: "Create a destination, pick dates, and choose a travel mood.",
    variant: "suitcase",
  },
  {
    title: "Capture photos, places and feelings on the go.",
    copy: "Save tiny moments with location, weather, and one little note.",
    variant: "camera",
  },
  {
    title: "Generate postcards, routes and playful recaps.",
    copy: "Turn a journey into a route poster, city card, or memory book.",
    variant: "postcard",
  },
];

export const moodOptions = [
  "Happy",
  "Chill",
  "Wow",
  "Sweet",
  "Tired",
  "Free",
  "Rainy",
  "Sunny",
  "Lost",
  "Cozy",
];

export const tripTags = [
  "City Walk",
  "Nature",
  "Foodie",
  "Weekend",
  "Solo",
  "Friends",
  "Family",
  "Culture",
  "Chill",
];

export const coverStyles = ["Map", "Postcard", "Mountain", "City", "Beach", "Custom"];
export const posterTemplates = ["Postcard", "Route Poster", "Memory Book", "City Stamp", "Yearly Recap"];

export const tripTagIcons = [Compass, Heart];
export const travelIllustrationIcons = { suitcase: Backpack, camera: Camera, postcard: Stamp };
