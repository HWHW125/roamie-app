import {
  Backpack,
  Bell,
  BookOpen,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudSun,
  Compass,
  Download,
  Heart,
  Home,
  ImagePlus,
  LogOut,
  Map as MapIcon,
  MapPin,
  Plane,
  Plus,
  Route,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Smile,
  Sparkles,
  Stamp,
  Sun,
  User,
  WandSparkles,
  X,
} from "lucide-react";
import { toPng } from "html-to-image";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TopBar } from "../../components/ui/TopBar.jsx";
import { coverStyles, moodOptions, onboarding, posterTemplates, tripTags } from "../../data/mockData.js";
import { useProfile } from "../../hooks/useProfile.js";
import { useMoments } from "../../hooks/useMoments.js";
import { useMomentPhotoUrls } from "../../hooks/useMomentPhotoUrls.js";
import { useTrips } from "../../hooks/useTrips.js";
import { useTravelAnalytics } from "../../hooks/useTravelAnalytics.js";
import { cn } from "../../lib/classNames.js";
import { buildRoutePoints, buildVisitedPlaces } from "../../lib/routePlaces.js";
import { useAuth } from "../auth/AuthProvider.jsx";
import { LoginScreen, RegisterScreen } from "../auth/AuthScreens.jsx";

const defaultDevicePreferences = {
  notifications: {
    tripReminders: true,
    weeklyRecap: true,
    backupUpdates: true,
  },
  appearance: {
    reducedMotion: false,
    largerText: false,
  },
  lastBackupAt: "",
};

function preferenceKey(userId) {
  return `roamie-profile-preferences:${userId || "guest"}`;
}

function readDevicePreferences(userId) {
  if (typeof window === "undefined") return defaultDevicePreferences;

  try {
    const stored = JSON.parse(window.localStorage.getItem(preferenceKey(userId)) || "{}");

    return {
      notifications: {
        ...defaultDevicePreferences.notifications,
        ...(stored.notifications ?? {}),
      },
      appearance: {
        ...defaultDevicePreferences.appearance,
        ...(stored.appearance ?? {}),
      },
      lastBackupAt: stored.lastBackupAt ?? "",
    };
  } catch {
    return defaultDevicePreferences;
  }
}

function notificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return window.Notification.permission;
}

function homeNotificationKey(userId) {
  return `roamie-read-notifications:${userId || "guest"}`;
}

function readHomeNotificationIds(userId) {
  if (typeof window === "undefined") return [];

  try {
    const stored = JSON.parse(window.localStorage.getItem(homeNotificationKey(userId)) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function IconButton({ icon: Icon, label, onClick, active, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "action-lift group flex min-h-[74px] flex-col items-center justify-center gap-2 rounded-soft border border-white/70 bg-white/78 px-3 py-3 text-center text-[11px] font-extrabold text-ink shadow-sticker transition-all duration-300 active:scale-95",
        active && "bg-orange text-white",
        className
      )}
    >
      <span
        className={cn(
          "grid size-9 place-items-center rounded-full bg-mint/60 text-ink transition-all duration-300 group-hover:scale-105",
          active && "bg-white/25 text-white"
        )}
      >
        <Icon size={18} strokeWidth={2.4} />
      </span>
      <span className="leading-tight">{label}</span>
    </button>
  );
}

function MoodTag({ children, active, icon: Icon = Smile, onClick }) {
  const Component = onClick ? "button" : "span";
  return (
    <Component
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-bubble border border-white/70 px-3 py-1.5 text-xs font-extrabold shadow-sm transition-all duration-300 active:scale-95",
        active ? "bg-orange text-white" : "bg-white/80 text-ink"
      )}
    >
      <Icon size={14} strokeWidth={2.4} />
      {children}
    </Component>
  );
}

function TravelIllustration({ variant = "city", className }) {
  const Icon =
    variant === "camera"
      ? Camera
      : variant === "postcard"
        ? Stamp
        : variant === "suitcase"
          ? Backpack
          : MapPin;

  return (
    <div
      className={cn(
        "relative mx-auto aspect-[4/3] w-full max-w-[260px] overflow-hidden rounded-cozy border border-white/75 bg-gradient-to-br from-sky via-cream to-yellow shadow-sticker",
        className
      )}
      aria-hidden="true"
    >
      <div className="absolute left-6 top-5 h-9 w-16 rounded-bubble bg-white/80" />
      <div className="absolute right-8 top-8 h-7 w-12 rounded-bubble bg-white/70" />
      <div className="absolute -bottom-8 left-4 h-28 w-36 rounded-[50%] bg-mint" />
      <div className="absolute -bottom-6 right-0 h-24 w-36 rounded-[50%] bg-orange/70" />
      <div className="absolute bottom-12 left-8 h-16 w-14 rounded-t-[28px] bg-coral">
        <div className="absolute left-4 top-5 size-4 rounded-full bg-yellow" />
      </div>
      <div className="absolute bottom-11 right-16 h-20 w-20 rotate-[-8deg] rounded-2xl bg-white p-3 shadow-sticker">
        <div className="h-full rounded-xl bg-mint/75" />
      </div>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 260 195" fill="none">
        <path
          d="M30 144C60 82 97 163 130 104C159 53 187 118 227 62"
          stroke="#E76F51"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray="2 18"
        />
      </svg>
      <div className="absolute left-1/2 top-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[28px] bg-white text-ink shadow-roamie animate-floaty">
        <Icon size={34} strokeWidth={2.4} />
      </div>
    </div>
  );
}

const coverStyleLabels = {
  Map: "Map 地图",
  Postcard: "Postcard 明信片",
  Mountain: "Mountain 山景",
  City: "City 城市",
  Beach: "Beach 海滩",
  Custom: "Custom 自定义",
};

const coverStyleBackgrounds = {
  Map: "from-mint via-cream to-sky",
  Postcard: "from-sky via-cream to-yellow",
  Mountain: "from-yellow via-cream to-mint",
  City: "from-coral/65 via-yellow/75 to-sky",
  Beach: "from-sky via-sky/70 to-yellow/85",
  Custom: "from-coral/55 via-cream to-mint",
};

function CoverStylePreview({ style = "Postcard", className }) {
  const background = coverStyleBackgrounds[style] ?? coverStyleBackgrounds.Postcard;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[22px] border border-white/70 bg-gradient-to-br",
        background,
        className
      )}
      aria-hidden="true"
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 240 116"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        {style === "Map" && (
          <>
            <circle cx="206" cy="18" r="20" fill="#FFE8A3" />
            <path
              d="M27 23L84 11L143 25L211 12V91L145 105L85 91L27 103V23Z"
              fill="#FFFDF7"
              stroke="#173D35"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path d="M85 13V91M144 26V104" stroke="#173D35" strokeWidth="2.5" opacity=".32" />
            <path
              d="M46 79C69 50 92 84 116 55C137 30 156 69 184 37"
              stroke="#E76F51"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="1 12"
            />
            <path
              d="M176 32C176 23 183 17 192 17C201 17 208 23 208 32C208 43 192 57 192 57C192 57 176 43 176 32Z"
              fill="#F08B8B"
              stroke="#173D35"
              strokeWidth="3"
            />
            <circle cx="192" cy="31" r="5" fill="#FFFDF7" />
            <circle cx="56" cy="77" r="7" fill="#F4A64E" stroke="#173D35" strokeWidth="3" />
          </>
        )}

        {style === "Postcard" && (
          <>
            <circle cx="35" cy="20" r="15" fill="#FFE8A3" />
            <g transform="rotate(-4 120 58)">
              <rect x="32" y="17" width="178" height="88" rx="9" fill="#173D35" opacity=".12" />
              <rect
                x="27"
                y="12"
                width="178"
                height="88"
                rx="9"
                fill="#FFFDF7"
                stroke="#173D35"
                strokeWidth="3"
              />
              <rect x="38" y="24" width="91" height="63" rx="6" fill="#A9D7E8" />
              <circle cx="105" cy="39" r="10" fill="#FFE8A3" />
              <path d="M39 75L67 48L86 67L102 53L128 78V87H39V75Z" fill="#8BC6A0" />
              <path d="M39 82L70 62L91 78L108 66L128 82V87H39V82Z" fill="#173D35" opacity=".22" />
              <rect
                x="165"
                y="23"
                width="26"
                height="29"
                rx="4"
                fill="#F08B8B"
                stroke="#173D35"
                strokeWidth="2.5"
              />
              <path
                d="M145 65H190M145 75H190M145 85H179"
                stroke="#173D35"
                strokeWidth="3"
                strokeLinecap="round"
                opacity=".42"
              />
            </g>
          </>
        )}

        {style === "Mountain" && (
          <>
            <circle cx="188" cy="28" r="18" fill="#F4A64E" />
            <path
              d="M8 105L69 35L108 77L145 24L232 105H8Z"
              fill="#8BC6A0"
              stroke="#173D35"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path d="M45 63L69 35L85 53L69 50L60 58L45 63Z" fill="#FFFDF7" />
            <path d="M120 52L145 24L169 47L152 41L143 51L134 43L120 52Z" fill="#FFFDF7" />
            <path d="M8 105L79 66L111 92L151 57L232 105H8Z" fill="#173D35" opacity=".17" />
            <path
              d="M16 91C38 80 52 88 67 79M166 78C187 65 201 72 224 61"
              stroke="#FFFDF7"
              strokeWidth="5"
              strokeLinecap="round"
              opacity=".8"
            />
          </>
        )}

        {style === "City" && (
          <>
            <circle cx="42" cy="25" r="17" fill="#FFE8A3" />
            <path d="M0 101H240" stroke="#173D35" strokeWidth="7" />
            <path
              d="M19 101V54H64V101M70 101V30H116V101M122 101V46H164V101M170 101V20H218V101"
              fill="#FFFDF7"
              stroke="#173D35"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M27 62H39V74H27V62ZM45 62H57V74H45V62ZM80 42H92V55H80V42ZM98 42H108V55H98V42ZM80 65H92V78H80V65ZM98 65H108V78H98V65ZM131 57H143V70H131V57ZM148 57H157V70H148V57ZM181 32H193V46H181V32ZM199 32H210V46H199V32ZM181 57H193V71H181V57ZM199 57H210V71H199V57Z"
              fill="#A9D7E8"
            />
            <path
              d="M94 101V84H106V101M187 101V81H202V101"
              fill="#F08B8B"
              stroke="#173D35"
              strokeWidth="2.5"
            />
            <path d="M194 20V8M183 13H205" stroke="#173D35" strokeWidth="3" strokeLinecap="round" />
          </>
        )}

        {style === "Beach" && (
          <>
            <circle cx="190" cy="25" r="19" fill="#FFE8A3" stroke="#173D35" strokeWidth="3" />
            <path
              d="M0 70C31 59 53 81 84 70C115 59 135 81 166 70C196 59 217 77 240 70V116H0V70Z"
              fill="#A9D7E8"
            />
            <path
              d="M0 87C33 76 56 99 89 87C121 76 145 99 177 87C205 77 224 90 240 87V116H0V87Z"
              fill="#F8F4EA"
            />
            <path d="M0 102C39 92 64 112 104 102C145 92 179 111 240 98V116H0V102Z" fill="#FFE8A3" />
            <path
              d="M32 70C42 59 53 59 63 70M75 74C84 65 95 65 104 74M130 71C141 60 153 60 164 71"
              stroke="#FFFDF7"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path d="M67 88L88 39" stroke="#173D35" strokeWidth="4" strokeLinecap="round" />
            <path
              d="M56 47C72 28 98 30 111 49L86 54L56 47Z"
              fill="#F08B8B"
              stroke="#173D35"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M84 54C80 42 74 36 66 34M86 54C91 42 98 37 106 38"
              stroke="#173D35"
              strokeWidth="2"
              opacity=".45"
            />
          </>
        )}

        {style === "Custom" && (
          <>
            <path d="M22 25L72 17L77 30L27 38L22 25Z" fill="#FFE8A3" opacity=".9" />
            <g transform="rotate(-7 78 65)">
              <rect
                x="34"
                y="30"
                width="78"
                height="70"
                rx="8"
                fill="#FFFDF7"
                stroke="#173D35"
                strokeWidth="3"
              />
              <rect x="44" y="40" width="58" height="42" rx="5" fill="#A9D7E8" />
              <circle cx="86" cy="52" r="8" fill="#FFE8A3" />
              <path d="M45 78L63 58L75 70L85 61L101 80V82H45V78Z" fill="#8BC6A0" />
            </g>
            <g transform="rotate(8 160 62)">
              <rect
                x="126"
                y="25"
                width="75"
                height="72"
                rx="8"
                fill="#FFFDF7"
                stroke="#173D35"
                strokeWidth="3"
              />
              <rect x="137" y="37" width="53" height="38" rx="8" fill="#F08B8B" />
              <rect x="150" y="47" width="28" height="20" rx="6" fill="#173D35" />
              <circle cx="164" cy="57" r="7" fill="#FFFDF7" />
              <path d="M148 47L154 40H174L180 47" fill="#173D35" />
            </g>
            <path
              d="M116 18L120 28L131 31L121 36L117 47L112 37L102 33L112 28L116 18Z"
              fill="#F4A64E"
              stroke="#173D35"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M212 69C204 57 185 66 193 80L212 99L231 80C239 66 220 57 212 69Z"
              fill="#F08B8B"
              stroke="#173D35"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </>
        )}
      </svg>
    </div>
  );
}

function IllustrationHeader({ title, subtitle, variant, cta, onCta, badge, className }) {
  return (
    <section className={cn("rounded-cozy bg-white/76 p-4 shadow-sticker", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {badge && (
            <span className="mb-3 inline-flex rounded-bubble bg-yellow px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink">
              {badge}
            </span>
          )}
          <h2 className="font-display text-[26px] font-bold leading-[1.02] text-ink">{title}</h2>
          <p className="mt-2 text-sm font-semibold leading-5 text-ink/68">{subtitle}</p>
          {cta && (
            <button
              type="button"
              onClick={onCta}
              className="action-lift mt-4 inline-flex min-h-11 items-center gap-2 rounded-bubble bg-orange px-4 py-2 text-sm font-extrabold text-white shadow-sticker transition-all duration-300 active:scale-95"
            >
              <Sparkles size={16} />
              {cta}
            </button>
          )}
        </div>
        <TravelIllustration variant={variant} className="!h-[122px] !w-[122px] !max-w-[122px] shrink-0" />
      </div>
    </section>
  );
}

function BottomNav({ active, onNavigate, onAdd }) {
  const items = [
    { id: "home", label: "Home", icon: Home },
    { id: "trips", label: "Trips", icon: Compass },
    { id: "recap", label: "Recap", icon: Sparkles },
    { id: "profile", label: "Profile", icon: User },
  ];

  return (
    <nav className="absolute inset-x-4 bottom-4 z-30 rounded-[30px] border border-white/80 bg-white/92 px-3 py-2 shadow-nav backdrop-blur">
      <div className="grid grid-cols-5 items-center gap-1">
        {items.slice(0, 2).map((item) => (
          <NavButton key={item.id} item={item} active={active === item.id} onNavigate={onNavigate} />
        ))}
        <button
          type="button"
          onClick={onAdd}
          className="action-lift -mt-8 grid size-[62px] place-items-center justify-self-center rounded-full border-[6px] border-cream bg-orange text-white shadow-roamie transition-all duration-300 active:scale-95"
          aria-label="Quick record"
        >
          <Plus size={25} strokeWidth={3} />
        </button>
        {items.slice(2).map((item) => (
          <NavButton key={item.id} item={item} active={active === item.id} onNavigate={onNavigate} />
        ))}
      </div>
    </nav>
  );
}

function NavButton({ item, active, onNavigate }) {
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={() => onNavigate(item.id)}
      className={cn(
        "flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl text-[10px] font-extrabold transition-all duration-300 active:scale-95",
        active ? "bg-mint/70 text-ink" : "text-ink/54"
      )}
    >
      <Icon size={19} strokeWidth={2.6} />
      {item.label}
    </button>
  );
}

function TripCard({ trip, onClick, compact = false }) {
  const coverPhotos = useMemo(() => (trip.coverPhoto ? [trip.coverPhoto] : []), [trip.coverPhoto]);
  const [coverPhotoUrl] = useMomentPhotoUrls(coverPhotos);

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "action-lift group w-full overflow-hidden rounded-cozy border border-white/80 bg-white text-left shadow-sticker transition-all duration-300 active:scale-[0.98]",
        compact ? "min-w-[225px]" : ""
      )}
    >
      <div className="relative h-36 overflow-hidden bg-cream">
        {coverPhotoUrl ? (
          <img
            src={coverPhotoUrl}
            alt={`${trip.name} trip cover`}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-mint/80 via-cream to-sky/75">
            <div className="absolute inset-x-5 bottom-5 rounded-bubble bg-white/70 px-4 py-2 text-center text-[11px] font-extrabold text-ink/55 backdrop-blur">
              No uploaded trip photos yet
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-ink/10 via-transparent to-ink/20" />
        <div className="absolute left-4 top-4 z-10 rounded-bubble bg-white/88 px-3 py-1 text-[11px] font-extrabold text-ink shadow-sm">
          {trip.status}
        </div>
        {trip.photos > 0 && (
          <div className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 rounded-bubble bg-ink/75 px-3 py-1 text-[10px] font-extrabold text-white backdrop-blur">
            <Camera size={12} />
            {trip.photos}
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-xl font-bold leading-tight text-ink">{trip.name}</h3>
            <p className="mt-1 text-xs font-bold text-ink/55">{trip.date}</p>
          </div>
          <MoodTag icon={Heart}>{trip.mood}</MoodTag>
        </div>
        <p className="mt-3 text-xs font-bold text-ink/58">
          {trip.moments} moments · {trip.places} places · {trip.distance}
        </p>
      </div>
    </button>
  );
}

function MomentCard({ moment, onClick }) {
  const previewPhotos = useMemo(
    () => (moment.moment_photos?.length ? [moment.moment_photos[0]] : []),
    [moment.moment_photos]
  );
  const [previewUrl] = useMomentPhotoUrls(previewPhotos);

  return (
    <button
      type="button"
      onClick={onClick}
      className="action-lift group min-w-[172px] shrink-0 snap-start overflow-hidden rounded-soft border border-white/80 bg-white p-3 text-left shadow-sticker transition-all duration-300 active:scale-[0.97]"
    >
      <div
        className={cn(
          "relative mb-3 h-24 overflow-hidden rounded-soft bg-gradient-to-br text-ink",
          previewUrl ? "from-ink/5 to-ink/10" : "from-mint/75 via-cream to-sky/70"
        )}
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={`${moment.place} travel memory`}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-end p-3">
            <span className="rounded-bubble bg-white/72 px-3 py-1 text-[10px] font-extrabold text-ink/55 backdrop-blur">
              No photo yet
            </span>
          </div>
        )}
        {moment.photos > 1 && (
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-bubble bg-ink/75 px-2.5 py-1 text-[9px] font-extrabold text-white backdrop-blur">
            <Camera size={11} />
            {moment.photos}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 text-[11px] font-extrabold text-ink/52">
        <Clock size={13} />
        {moment.time}
      </div>
      <h4 className="mt-1 line-clamp-1 font-display text-lg font-bold text-ink">{moment.place}</h4>
      <p className="mt-1 line-clamp-2 text-xs font-semibold leading-4 text-ink/62">{moment.note}</p>
    </button>
  );
}

export function MomentCarousel({ moments, onMoment }) {
  const scrollRef = useRef(null);
  const dragRef = useRef({ active: false, moved: false, startX: 0, scrollLeft: 0 });

  function moveCarousel(direction) {
    const node = scrollRef.current;
    if (!node) return;

    const distance = direction * Math.max(node.clientWidth * 0.78, 184);

    if (typeof node.scrollBy === "function") {
      node.scrollBy({ left: distance, behavior: "smooth" });
    } else {
      node.scrollLeft += distance;
    }
  }

  function handleWheel(event) {
    const node = event.currentTarget;
    if (node.scrollWidth <= node.clientWidth || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;

    event.preventDefault();
    node.scrollLeft += event.deltaY;
  }

  function handlePointerDown(event) {
    if (event.pointerType !== "mouse") return;

    const node = event.currentTarget;
    dragRef.current = {
      active: true,
      moved: false,
      startX: event.clientX,
      scrollLeft: node.scrollLeft,
    };
    node.setPointerCapture?.(event.pointerId);
  }

  function handlePointerMove(event) {
    if (!dragRef.current.active) return;

    const distance = event.clientX - dragRef.current.startX;
    if (Math.abs(distance) > 4) dragRef.current.moved = true;
    event.currentTarget.scrollLeft = dragRef.current.scrollLeft - distance;
    event.preventDefault();
  }

  function handlePointerUp(event) {
    if (!dragRef.current.active) return;

    dragRef.current.active = false;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  }

  function handleClickCapture(event) {
    if (!dragRef.current.moved) return;

    event.preventDefault();
    event.stopPropagation();
    dragRef.current.moved = false;
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveCarousel(1);
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveCarousel(-1);
    }
  }

  return (
    <div className="-mx-4" data-testid="moment-carousel">
      <div
        ref={scrollRef}
        className="moment-strip flex gap-3 overflow-x-auto px-4 pb-3 no-scrollbar"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClickCapture={handleClickCapture}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        aria-label="Travel moments carousel"
      >
        {moments.map((moment) => (
          <MomentCard key={moment.id} moment={moment} onClick={() => onMoment(moment)} />
        ))}
      </div>
    </div>
  );
}

function RouteMap({
  stops = [],
  compact = false,
  replay = false,
  selected = 0,
  onSelect = () => {},
  selectedPhotoUrl = "",
}) {
  const selectedStop = stops[selected] ?? stops[0];
  const routePoints = stops.map((stop) => `${stop.x * 3.2},${stop.y * 3.6}`).join(" ");

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-cozy border border-white/80 bg-gradient-to-br from-mint via-cream to-sky shadow-sticker",
        compact ? "h-48" : "h-[360px]"
      )}
    >
      <div className="absolute left-8 top-8 h-11 w-20 rounded-bubble bg-white/60" />
      <div className="absolute right-9 top-12 h-9 w-16 rounded-bubble bg-white/58" />
      <div className="absolute -bottom-12 left-0 h-40 w-52 rounded-[50%] bg-leaf/55" />
      <div className="absolute -bottom-8 right-0 h-32 w-44 rounded-[50%] bg-yellow/70" />
      <div className="absolute bottom-24 left-8 grid size-12 place-items-center rounded-2xl bg-white/75 text-ink shadow-sm">
        <Backpack size={23} />
      </div>
      <div className="absolute right-9 top-28 grid size-11 place-items-center rounded-2xl bg-white/75 text-ink shadow-sm">
        <CloudSun size={22} />
      </div>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 320 360" fill="none" aria-hidden="true">
        {stops.length > 1 && (
          <polyline
            className={cn("route-path", replay && "is-replaying")}
            points={routePoints}
            stroke="#E76F51"
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="18 18"
          />
        )}
      </svg>
      {stops.map((stop, index) => (
        <button
          key={stop.id ?? stop.place}
          type="button"
          onClick={() => onSelect(index)}
          className={cn(
            "absolute grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[5px] border-white text-white shadow-roamie transition-all duration-300 active:scale-95",
            selected === index
              ? "z-10 scale-110 bg-route ring-8 ring-route/20"
              : "bg-orange ring-4 ring-orange/20 hover:scale-105"
          )}
          style={{ left: `${stop.x}%`, top: `${stop.y}%` }}
          aria-label={stop.place}
        >
          <span className="font-display text-sm font-black" aria-hidden="true">
            {index + 1}
          </span>
          {!compact && stop.photos > 0 && (
            <span className="absolute -right-2 -top-2 grid min-w-5 place-items-center rounded-full border-2 border-white bg-ink px-1 text-[9px] font-black text-white">
              {stop.photos}
            </span>
          )}
        </button>
      ))}
      {selectedStop ? (
        <div className="absolute bottom-4 left-4 right-4 overflow-hidden rounded-[26px] bg-white/90 shadow-sticker backdrop-blur">
          <div className="flex items-center gap-3 p-3">
            {!compact && (
              <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-mint/65 text-ink">
                {selectedPhotoUrl ? (
                  <img
                    src={selectedPhotoUrl}
                    alt={`${selectedStop.place} travel memory`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera size={24} />
                )}
              </div>
            )}
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink/46">
                Illuminated place
              </p>
              <h3 className="font-display text-lg font-bold text-ink">{selectedStop.place}</h3>
              <p className="mt-1 text-[11px] font-bold text-ink/52">
                {selectedStop.visits ?? 1} visit{(selectedStop.visits ?? 1) === 1 ? "" : "s"}
              </p>
            </div>
            <MoodTag icon={Camera}>{selectedStop.photos ?? 0}</MoodTag>
          </div>
        </div>
      ) : (
        <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 rounded-soft bg-white/80 p-4 text-center text-xs font-bold text-ink/58 shadow-sticker">
          Add location to a moment to draw your route.
        </div>
      )}
    </div>
  );
}

function StampCard({ stamp }) {
  const Icon = stamp.icon;

  return (
    <div className="rounded-soft border border-white/80 bg-white p-4 text-center shadow-sticker">
      <div
        className={cn(
          "mx-auto grid size-24 place-items-center rounded-[30px] border-[6px] border-white text-ink shadow-sticker",
          stamp.color
        )}
      >
        <Icon size={34} strokeWidth={2.4} />
      </div>
      <h3 className="mt-3 font-display text-xl font-bold text-ink">{stamp.city}</h3>
      <p className="mt-1 text-xs font-extrabold text-ink/52">{stamp.count}</p>
      <MoodTag icon={Heart}>{stamp.mood}</MoodTag>
    </div>
  );
}

function RecapCard({ item, active, onClick }) {
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group rounded-soft border p-4 text-left shadow-sticker transition-all duration-300 active:scale-[0.98]",
        active
          ? "border-orange bg-yellow/55 ring-4 ring-orange/12"
          : "border-white/75 bg-white hover:-translate-y-0.5 hover:border-mint"
      )}
      aria-expanded={active}
      aria-controls="recap-detail-panel"
    >
      <div className={cn("mb-3 grid size-11 place-items-center rounded-2xl text-ink", item.color)}>
        <Icon size={21} strokeWidth={2.4} />
      </div>
      <p className="font-display text-[30px] font-bold leading-none text-ink">{item.value}</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold text-ink/52">{item.label}</p>
        <ChevronRight
          size={16}
          className={cn(
            "text-ink/35 transition-transform duration-300",
            active ? "rotate-90 text-orange" : "group-hover:translate-x-0.5"
          )}
        />
      </div>
    </button>
  );
}

function recapDate(value, options = { month: "short", day: "numeric", year: "numeric" }) {
  if (!value) return "Date unavailable";
  return new Intl.DateTimeFormat("en", options).format(new Date(value));
}

function RecapDetailPanel({ metric, analytics, onClose }) {
  const photoRecords = useMemo(
    () =>
      metric === "Photos"
        ? (analytics.photoDetails ?? []).map((photo) => ({ storage_path: photo.storagePath }))
        : [],
    [analytics.photoDetails, metric]
  );
  const photoUrls = useMomentPhotoUrls(photoRecords);
  const detailConfig = {
    Cities: {
      title: "Cities you've visited",
      subtitle: "Every city saved across your trips.",
      icon: MapPin,
      color: "bg-mint",
    },
    Moments: {
      title: "Your travel moments",
      subtitle: "Notes, moods, and memories in reverse chronological order.",
      icon: Camera,
      color: "bg-yellow",
    },
    Photos: {
      title: "Your photo collection",
      subtitle: "Private travel photos loaded securely from Supabase Storage.",
      icon: ImagePlus,
      color: "bg-sky",
    },
    Places: {
      title: "Places you've remembered",
      subtitle: "Distinct locations gathered from your travel moments.",
      icon: Route,
      color: "bg-coral/80",
    },
  };
  const config = detailConfig[metric];
  const Icon = config.icon;

  return (
    <section
      id="recap-detail-panel"
      data-testid="recap-detail-panel"
      className="rounded-cozy border border-white/80 bg-white/82 p-4 shadow-roamie animate-softPop"
    >
      <div className="flex items-start gap-3">
        <div className={cn("grid size-12 shrink-0 place-items-center rounded-2xl text-ink", config.color)}>
          <Icon size={23} strokeWidth={2.4} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-orange">
            {metric} Details
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-ink">{config.title}</h2>
          <p className="mt-1 text-xs font-semibold leading-5 text-ink/55">{config.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-cream text-ink transition-transform active:scale-95"
          aria-label="Close details"
        >
          <X size={17} />
        </button>
      </div>

      {metric === "Cities" &&
        ((analytics.cityDetails ?? []).length > 0 ? (
          <div className="mt-4 space-y-3">
            {analytics.cityDetails.map((city, index) => (
              <article key={city.city} className="rounded-soft bg-cream/80 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-ink/40">
                      City {index + 1}
                    </p>
                    <h3 className="font-display text-xl font-bold text-ink">{city.city}</h3>
                    <p className="text-xs font-semibold text-ink/52">{city.country || "Country not added"}</p>
                  </div>
                  <span className="rounded-bubble bg-mint px-3 py-1 text-[10px] font-extrabold text-ink">
                    {city.tripCount} trip{city.tripCount === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  {city.trips.map((trip) => (
                    <div
                      key={trip.id}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-white/75 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-ink">{trip.name}</p>
                        <p className="text-[10px] font-bold text-ink/45">
                          {recapDate(`${trip.startDate}T00:00:00`, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <span className="text-[10px] font-extrabold capitalize text-orange">{trip.status}</span>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <StatusPanel message="Create your first trip to start a city list." />
        ))}

      {metric === "Moments" &&
        ((analytics.momentDetails ?? []).length > 0 ? (
          <div className="mt-4 space-y-3">
            {analytics.momentDetails.map((moment) => (
              <article key={moment.id} className="rounded-soft bg-cream/80 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-orange">
                      {moment.tripName || moment.city || "Travel Moment"}
                    </p>
                    <h3 className="mt-1 truncate font-display text-lg font-bold text-ink">{moment.place}</h3>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-bubble bg-white/80 px-2.5 py-1 text-[10px] font-extrabold text-ink/58">
                    <Camera size={12} />
                    {moment.photoCount}
                  </span>
                </div>
                <p className="mt-2 text-xs font-semibold leading-5 text-ink/60">
                  {moment.note || "No note was added to this moment."}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] font-extrabold text-ink/45">
                  <span>{recapDate(moment.happenedAt)}</span>
                  {moment.mood && (
                    <span className="rounded-bubble bg-yellow px-2 py-1 text-ink">{moment.mood}</span>
                  )}
                  {moment.weather && <span>{moment.weather}</span>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <StatusPanel message="Record a travel moment to see it here." />
        ))}

      {metric === "Photos" &&
        ((analytics.photoDetails ?? []).length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {analytics.photoDetails.map((photo, index) => (
              <figure key={photo.id} className="overflow-hidden rounded-soft bg-cream shadow-sm">
                <div className="aspect-square bg-gradient-to-br from-sky via-cream to-mint">
                  {photoUrls[index] ? (
                    <img
                      src={photoUrls[index]}
                      alt={`${photo.place || "Travel"} memory`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-ink/35">
                      <ImagePlus size={28} />
                    </div>
                  )}
                </div>
                <figcaption className="p-3">
                  <p className="truncate text-xs font-extrabold text-ink">{photo.place || "Travel photo"}</p>
                  <p className="mt-1 truncate text-[10px] font-bold text-ink/45">
                    {photo.city || photo.tripName || recapDate(photo.happenedAt)}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <StatusPanel message="Upload photos to a moment to build your gallery." />
        ))}

      {metric === "Places" &&
        ((analytics.placeDetails ?? []).length > 0 ? (
          <div className="mt-4 space-y-3">
            {analytics.placeDetails.map((place, index) => (
              <article key={place.place} className="flex items-center gap-3 rounded-soft bg-cream/80 p-4">
                <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-coral/30 text-route">
                  <MapPin size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-ink/40">
                    Place {index + 1}
                  </p>
                  <h3 className="truncate font-display text-lg font-bold text-ink">{place.place}</h3>
                  <p className="text-[10px] font-bold text-ink/48">
                    {place.city || "City not added"} · Last visited {recapDate(place.latestDate)}
                  </p>
                </div>
                <div className="text-right text-[10px] font-extrabold text-ink/48">
                  <p>
                    {place.visitCount} visit{place.visitCount === 1 ? "" : "s"}
                  </p>
                  <p>{place.photoCount} photos</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <StatusPanel message="Add a place name to a moment to see it here." />
        ))}
    </section>
  );
}

function PosterTemplate({ name, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "min-w-[190px] rounded-cozy border bg-white p-3 text-left shadow-sticker transition-all duration-300 active:scale-[0.98]",
        active ? "border-orange ring-4 ring-orange/20" : "border-white/80"
      )}
    >
      <div className="relative h-56 overflow-hidden rounded-[24px] bg-gradient-to-b from-sky via-cream to-yellow">
        <div className="absolute left-4 top-4 rounded-bubble bg-white/82 px-3 py-1 text-[10px] font-extrabold text-ink">
          {name}
        </div>
        <div className="absolute bottom-8 left-5 right-5 rounded-[24px] bg-white/82 p-3 shadow-sm">
          <p className="font-display text-2xl font-bold leading-none text-ink">Seoul</p>
          <p className="mt-1 text-[10px] font-bold text-ink/55">Jun 10 - Jun 13</p>
          <div className="mt-3 h-2 rounded-bubble bg-route" />
          <div className="mt-2 h-2 w-2/3 rounded-bubble bg-mint" />
        </div>
        <div className="absolute right-4 top-14 grid size-12 place-items-center rounded-2xl bg-coral text-white shadow-sm">
          <Stamp size={22} />
        </div>
      </div>
      <h3 className="mt-3 font-display text-lg font-bold text-ink">{name}</h3>
      <p className="text-xs font-semibold text-ink/58">Ready to save or share</p>
    </button>
  );
}

function QuickRecordSheet({ open, busy, error, onClose, onSave }) {
  const [mood, setMood] = useState("Happy");
  const [note, setNote] = useState("");
  const [placeName, setPlaceName] = useState("");
  const [weather, setWeather] = useState("");
  const [files, setFiles] = useState([]);
  const [coordinates, setCoordinates] = useState(null);
  const [locationStatus, setLocationStatus] = useState("");

  useEffect(() => {
    if (!open) return;
    setMood("Happy");
    setNote("");
    setPlaceName("");
    setWeather("");
    setFiles([]);
    setCoordinates(null);
    setLocationStatus("");
  }, [open]);

  if (!open) return null;

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("Location is not supported by this browser.");
      return;
    }

    setLocationStatus("Finding your location...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocationStatus("Location added.");
      },
      () => setLocationStatus("Location permission was not granted."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div className="absolute inset-0 z-50 flex items-end bg-ink/32 backdrop-blur-sm">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        aria-label="Close sheet"
      />
      <section className="relative max-h-[92%] w-full overflow-y-auto rounded-t-[40px] bg-cream p-5 shadow-roamie animate-slideUp no-scrollbar">
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-bubble bg-ink/18" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-orange">Quick Record</p>
            <h2 className="mt-1 font-display text-[29px] font-bold leading-[1.02] text-ink">
              What do you want to remember?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-ink shadow-sm transition-all duration-300 active:scale-95"
            aria-label="Close"
          >
            <ChevronLeft size={20} />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <label className="group flex min-h-[74px] cursor-pointer flex-col items-center justify-center gap-2 rounded-soft border border-white/70 bg-white/78 px-3 py-3 text-center text-[11px] font-extrabold text-ink shadow-sticker">
            <span className="grid size-9 place-items-center rounded-full bg-mint/60 text-ink">
              <ImagePlus size={18} strokeWidth={2.4} />
            </span>
            {files.length ? `${files.length} photo${files.length > 1 ? "s" : ""}` : "Add Photos"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic"
              multiple
              onChange={(event) => setFiles(Array.from(event.target.files ?? []))}
              className="sr-only"
            />
          </label>
          <IconButton
            icon={MapPin}
            label={coordinates ? "Location Added" : "Auto Location"}
            onClick={requestLocation}
            active={Boolean(coordinates)}
          />
          <IconButton icon={Clock} label="Record Now" active />
          <IconButton icon={CloudSun} label={weather || "Add Weather"} />
        </div>

        {locationStatus && (
          <p className="mt-2 text-center text-[11px] font-bold text-ink/55">{locationStatus}</p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <label className="rounded-soft border border-white/80 bg-white p-4 shadow-sticker">
            <span className="text-xs font-extrabold text-ink/48">Place</span>
            <input
              value={placeName}
              onChange={(event) => setPlaceName(event.target.value)}
              placeholder="Where are you?"
              className="mt-2 w-full bg-transparent text-sm font-semibold text-ink outline-none placeholder:text-ink/30"
            />
          </label>
          <label className="rounded-soft border border-white/80 bg-white p-4 shadow-sticker">
            <span className="text-xs font-extrabold text-ink/48">Weather</span>
            <input
              value={weather}
              onChange={(event) => setWeather(event.target.value)}
              placeholder="Sunny, rainy..."
              className="mt-2 w-full bg-transparent text-sm font-semibold text-ink outline-none placeholder:text-ink/30"
            />
          </label>
        </div>

        <label className="mt-5 block rounded-soft border border-white/80 bg-white p-4 shadow-sticker">
          <span className="text-xs font-extrabold text-ink/48">One-line Note</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Write one little memory..."
            className="mt-2 h-24 w-full resize-none border-0 bg-transparent text-sm font-semibold leading-5 text-ink outline-none placeholder:text-ink/32"
          />
        </label>

        <div className="mt-5">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.08em] text-ink/48">Mood Tags</p>
          <div className="flex flex-wrap gap-2">
            {moodOptions.map((item) => (
              <MoodTag key={item} active={item === mood} onClick={() => setMood(item)}>
                {item}
              </MoodTag>
            ))}
          </div>
        </div>

        {error && <StatusPanel message={error} tone="error" />}

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            onSave({
              mood,
              note,
              placeName,
              weather,
              files,
              happenedAt: new Date().toISOString(),
              ...coordinates,
            })
          }
          className="action-lift mt-6 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-bubble bg-orange px-5 text-base font-extrabold text-white shadow-roamie transition-all duration-300 active:scale-95 disabled:cursor-wait disabled:opacity-60"
        >
          <CheckCircle2 size={20} />
          {busy ? "Saving Moment..." : "Save Moment"}
        </button>
      </section>
    </div>
  );
}

function App() {
  const {
    session,
    user,
    loading: authLoading,
    isConfigured,
    signIn,
    signUp,
    resetPassword,
    signOut,
  } = useAuth();
  const {
    profile,
    avatarUrl,
    loading: profileLoading,
    error: profileError,
    updateProfile,
    updateAvatar,
  } = useProfile(user?.id);
  const {
    trips: tripRecords,
    loading: tripsLoading,
    error: tripsError,
    refresh: refreshTrips,
    createTrip,
    updateTrip,
    deleteTrip,
  } = useTrips(user?.id);
  const {
    analytics,
    loading: analyticsLoading,
    error: analyticsError,
    refresh: refreshAnalytics,
  } = useTravelAnalytics(user?.id);
  const [view, setView] = useState("splash");
  const [onboardIndex, setOnboardIndex] = useState(0);
  const [recordOpen, setRecordOpen] = useState(false);
  const [createStep, setCreateStep] = useState(0);
  const [selectedRoute, setSelectedRoute] = useState(0);
  const [mapReturnView, setMapReturnView] = useState("detail");
  const [replay, setReplay] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState("Postcard");
  const [savedToast, setSavedToast] = useState(false);
  const [authToast, setAuthToast] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [selectedTripFilter, setSelectedTripFilter] = useState("All");
  const [selectedTripId, setSelectedTripId] = useState(null);
  const [editingTrip, setEditingTrip] = useState(null);
  const [tripMutationError, setTripMutationError] = useState("");

  const selectedTrip =
    tripRecords.find((trip) => trip.id === selectedTripId) ||
    tripRecords.find((trip) => trip.statusValue === "ongoing") ||
    tripRecords[0] ||
    null;
  const {
    moments: momentRecords,
    loading: momentsLoading,
    error: momentsError,
    refresh: refreshMoments,
    createMoment,
    updateMoment,
    addPhotos,
    deleteMoment,
  } = useMoments(user?.id, selectedTrip?.id);
  const [selectedMomentId, setSelectedMomentId] = useState(null);
  const [recordBusy, setRecordBusy] = useState(false);
  const [recordError, setRecordError] = useState("");

  const momentCards = useMemo(
    () =>
      momentRecords.map((moment, index) => ({
        ...moment,
        place: moment.place_name || "Unnamed place",
        time: new Intl.DateTimeFormat("en", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date(moment.happened_at)),
        note: moment.note,
        tint: ["bg-yellow", "bg-mint", "bg-coral/80", "bg-sky"][index % 4],
        icon: Camera,
        photos: moment.moment_photos?.length ?? 0,
      })),
    [momentRecords]
  );
  const selectedMoment =
    momentCards.find((moment) => moment.id === selectedMomentId) || momentCards[0] || null;
  const routePoints = useMemo(() => buildRoutePoints(momentCards), [momentCards]);

  function openMap(returnView) {
    setSelectedRoute(0);
    setMapReturnView(returnView);
    setView("map");
  }

  const navActive = useMemo(() => {
    if (["map", "timeline", "stamps", "poster"].includes(view)) return "trips";
    if (view === "detail" || view === "moment" || view === "create") return "trips";
    return view;
  }, [view]);

  const showNav = [
    "home",
    "trips",
    "create",
    "detail",
    "map",
    "timeline",
    "moment",
    "stamps",
    "recap",
    "poster",
    "profile",
  ].includes(view);

  useEffect(() => {
    if (authLoading) return;

    if (session && ["splash", "login", "register"].includes(view)) {
      setView("home");
      return;
    }

    if (!session && showNav) {
      setView("splash");
    }
  }, [authLoading, session, showNav, view]);

  useEffect(() => {
    if (!selectedTripId && tripRecords.length > 0) {
      setSelectedTripId(tripRecords.find((trip) => trip.statusValue === "ongoing")?.id ?? tripRecords[0].id);
    }
  }, [selectedTripId, tripRecords]);

  function navigate(nextView) {
    setView(nextView);
  }

  function openTrip(trip) {
    if (!trip) return;
    setSelectedTripId(trip.id);
    setView("detail");
  }

  function openMoment(moment) {
    if (!moment) return;
    setSelectedMomentId(moment.id);
    setView("moment");
  }

  function openRecord() {
    if (!selectedTrip) {
      setAuthToast("Create a trip before recording a moment");
      window.setTimeout(() => setAuthToast(""), 1800);
      return;
    }

    setRecordError("");
    setRecordOpen(true);
  }

  async function handleSaveTrip(input) {
    setTripMutationError("");

    try {
      const trip = editingTrip
        ? await updateTrip(editingTrip.id, {
            name: input.name,
            city: input.city,
            country: input.country,
            start_date: input.startDate,
            end_date: input.endDate,
            mood: input.mood || null,
            tags: input.tags,
            cover_style: input.coverStyle,
          })
        : await createTrip(input);

      setSelectedTripId(trip.id);
      setEditingTrip(null);
      setCreateStep(0);
      setView("detail");
      await refreshAnalytics();
    } catch (error) {
      setTripMutationError(error.message);
    }
  }

  async function handleFinishTrip() {
    if (!selectedTrip) return;

    try {
      await updateTrip(selectedTrip.id, { status: "finished" });
      await refreshAnalytics();
      setAuthToast("Trip finished");
      window.setTimeout(() => setAuthToast(""), 1800);
    } catch (error) {
      setTripMutationError(error.message);
    }
  }

  async function handleDeleteTrip() {
    if (!selectedTrip) return;
    if (!window.confirm(`Delete "${selectedTrip.name}" and all of its moments?`)) return;

    try {
      await deleteTrip(selectedTrip.id);
      await refreshAnalytics();
      setSelectedTripId(null);
      setView("trips");
    } catch (error) {
      setTripMutationError(error.message);
    }
  }

  async function saveMoment(input) {
    if (!selectedTrip) return;

    setRecordBusy(true);
    setRecordError("");

    try {
      await createMoment(input, input.files);
      await refreshTrips();
      await refreshAnalytics();
      setRecordOpen(false);
      setSavedToast(true);
      window.setTimeout(() => setSavedToast(false), 1800);
    } catch (error) {
      setRecordError(error.message);
    } finally {
      setRecordBusy(false);
    }
  }

  function completeAuth(message, nextView) {
    setAuthToast(message);
    setView(nextView);
    window.setTimeout(() => setAuthToast(""), 1800);
  }

  function openAuth(nextView) {
    setAuthError("");
    setAuthNotice("");
    setView(nextView);
  }

  async function handleLogin(credentials) {
    setAuthBusy(true);
    setAuthError("");
    setAuthNotice("");

    try {
      await signIn(credentials);
      completeAuth("Welcome back", "home");
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleRegister(credentials) {
    setAuthBusy(true);
    setAuthError("");
    setAuthNotice("");

    try {
      const data = await signUp(credentials);

      if (data.session) {
        completeAuth("Account created", "onboarding");
      } else {
        setAuthNotice("Check your inbox to confirm your email, then log in.");
        setView("login");
      }
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleForgotPassword(email) {
    setAuthBusy(true);
    setAuthError("");
    setAuthNotice("");

    try {
      await resetPassword(email);
      setAuthNotice("Password reset instructions have been sent to your email.");
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOut();
      completeAuth("Logged out", "splash");
    } catch (error) {
      setAuthToast(error.message);
    }
  }

  if (authLoading) {
    return <AuthLoadingScreen />;
  }

  const configurationMessage = isConfigured
    ? ""
    : "Supabase is not configured yet. Add the two VITE_SUPABASE_* variables to .env.local.";

  return (
    <main className="soft-bg min-h-screen px-0 py-0 text-ink sm:grid sm:place-items-center sm:p-6">
      <div
        id="roamie-app-shell"
        className="relative mx-auto h-[100dvh] w-full overflow-hidden bg-cream shadow-none sm:h-[880px] sm:max-h-[92dvh] sm:max-w-[430px] sm:rounded-[44px] sm:border-[10px] sm:border-white/65 sm:shadow-roamie"
      >
        <div
          className={cn(
            "h-full overflow-y-auto bg-gradient-to-b from-[#E8F6F3] to-[#FFF7E8] px-4 pt-4 no-scrollbar",
            showNav ? "pb-28" : "pb-5"
          )}
        >
          {view === "splash" && (
            <SplashScreen onStart={() => openAuth("login")} onRegister={() => openAuth("register")} />
          )}
          {view === "login" && (
            <LoginScreen
              onBack={() => openAuth("splash")}
              onRegister={() => openAuth("register")}
              onSuccess={handleLogin}
              onForgotPassword={handleForgotPassword}
              busy={authBusy}
              errorMessage={authError}
              notice={authNotice}
              configurationMessage={configurationMessage}
            />
          )}
          {view === "register" && (
            <RegisterScreen
              onBack={() => openAuth("splash")}
              onLogin={() => openAuth("login")}
              onSuccess={handleRegister}
              busy={authBusy}
              errorMessage={authError}
              configurationMessage={configurationMessage}
            />
          )}
          {view === "onboarding" && (
            <OnboardingScreen
              index={onboardIndex}
              setIndex={setOnboardIndex}
              onDone={() => setView("home")}
            />
          )}
          {view === "home" && (
            <HomeScreen
              userId={user?.id}
              avatarUrl={avatarUrl}
              trip={selectedTrip}
              moments={momentCards}
              routeStops={routePoints}
              momentsLoading={momentsLoading}
              momentsError={momentsError}
              onRetryMoments={refreshMoments}
              tripsLoading={tripsLoading}
              tripsError={tripsError}
              onRetryTrips={refreshTrips}
              onCreate={() => {
                setEditingTrip(null);
                setView("create");
              }}
              onRecord={openRecord}
              onMap={() => openMap("home")}
              onRecap={() => setView("recap")}
              onTrip={() => openTrip(selectedTrip)}
              onMoment={openMoment}
              onProfile={() => setView("profile")}
            />
          )}
          {view === "trips" && (
            <TripsScreen
              trips={tripRecords}
              loading={tripsLoading}
              error={tripsError}
              onRetry={refreshTrips}
              filter={selectedTripFilter}
              setFilter={setSelectedTripFilter}
              onTrip={openTrip}
              currentTrip={selectedTrip}
              litPlaces={buildVisitedPlaces(routePoints).length}
              onMap={() => openMap("trips")}
              onCreate={() => {
                setEditingTrip(null);
                setView("create");
              }}
            />
          )}
          {view === "create" && (
            <CreateTripScreen
              step={createStep}
              setStep={setCreateStep}
              initialTrip={editingTrip}
              error={tripMutationError}
              onDone={handleSaveTrip}
              onBack={() => setView("trips")}
            />
          )}
          {view === "detail" && (
            <TripDetailScreen
              trip={selectedTrip}
              moments={momentCards}
              routeStops={routePoints}
              momentsLoading={momentsLoading}
              momentsError={momentsError}
              error={tripMutationError}
              onBack={() => setView("trips")}
              onEdit={() => {
                setEditingTrip(selectedTrip);
                setCreateStep(0);
                setView("create");
              }}
              onFinish={handleFinishTrip}
              onDelete={handleDeleteTrip}
              onRecord={openRecord}
              onMap={() => openMap("detail")}
              onTimeline={() => setView("timeline")}
              onStamps={() => setView("stamps")}
              onMoment={openMoment}
              onRecap={() => setView("poster")}
            />
          )}
          {view === "map" && (
            <MapRouteScreen
              stops={routePoints}
              selected={selectedRoute}
              setSelected={setSelectedRoute}
              replay={replay}
              setReplay={setReplay}
              loading={momentsLoading}
              error={momentsError}
              onAddPhotos={async (momentId, files) => {
                await addPhotos(momentId, files);
                await Promise.all([refreshTrips(), refreshAnalytics()]);
              }}
              onRecord={openRecord}
              onOpenMoment={(momentId) => {
                setSelectedMomentId(momentId);
                setView("moment");
              }}
              onPoster={() => setView("poster")}
              onBack={() => setView(mapReturnView)}
            />
          )}
          {view === "timeline" && (
            <TimelineScreen
              moments={momentCards}
              loading={momentsLoading}
              error={momentsError}
              onBack={() => setView("detail")}
              onMoment={openMoment}
            />
          )}
          {view === "moment" && (
            <MomentDetailScreen
              moment={selectedMoment}
              onBack={() => setView("detail")}
              onUpdate={updateMoment}
              onDelete={async (momentId) => {
                await deleteMoment(momentId);
                await refreshTrips();
                await refreshAnalytics();
                setView("detail");
              }}
            />
          )}
          {view === "stamps" && (
            <CityStampsScreen
              analytics={analytics}
              loading={analyticsLoading}
              error={analyticsError}
              onRetry={refreshAnalytics}
              onBack={() => setView("detail")}
            />
          )}
          {view === "recap" && (
            <RecapScreen
              analytics={analytics}
              loading={analyticsLoading}
              error={analyticsError}
              onRetry={refreshAnalytics}
              onPoster={() => setView("poster")}
            />
          )}
          {view === "poster" && (
            <PosterScreen
              trip={selectedTrip}
              analytics={analytics}
              selected={selectedTemplate}
              setSelected={setSelectedTemplate}
              onBack={() => setView("recap")}
            />
          )}
          {view === "profile" && (
            <ProfileScreen
              user={user}
              profile={profile}
              avatarUrl={avatarUrl}
              analytics={analytics}
              trips={tripRecords}
              loading={profileLoading}
              loadError={profileError}
              onSave={updateProfile}
              onAvatarUpload={updateAvatar}
              onPasswordReset={resetPassword}
              onSignOut={handleSignOut}
            />
          )}
        </div>

        {showNav && <BottomNav active={navActive} onNavigate={navigate} onAdd={openRecord} />}
        <QuickRecordSheet
          open={recordOpen}
          busy={recordBusy}
          error={recordError}
          onClose={() => setRecordOpen(false)}
          onSave={saveMoment}
        />
        {savedToast && (
          <div className="absolute left-1/2 top-7 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-bubble bg-ink px-4 py-2 text-sm font-extrabold text-white shadow-roamie animate-stickerFly">
            <Stamp size={16} />
            Moment saved
          </div>
        )}
        {authToast && (
          <div className="absolute left-1/2 top-7 z-[70] flex -translate-x-1/2 items-center gap-2 rounded-bubble bg-ink px-4 py-2 text-sm font-extrabold text-white shadow-roamie animate-stickerFly">
            <CheckCircle2 size={16} />
            {authToast}
          </div>
        )}
      </div>
    </main>
  );
}

function AuthLoadingScreen() {
  return (
    <main className="soft-bg grid min-h-screen place-items-center p-6 text-ink">
      <div className="rounded-cozy bg-white/80 px-8 py-7 text-center shadow-roamie">
        <div className="mx-auto size-10 animate-spin rounded-full border-4 border-mint border-t-orange" />
        <p className="mt-4 text-sm font-extrabold">Restoring your journey...</p>
      </div>
    </main>
  );
}

function SplashScreen({ onStart, onRegister }) {
  return (
    <section className="flex min-h-full flex-col items-center justify-between py-8 text-center">
      <div className="w-full">
        <div className="mx-auto mb-5 grid size-16 place-items-center rounded-[24px] bg-orange text-white shadow-roamie animate-softPop">
          <MapPin size={32} fill="currentColor" />
        </div>
        <h1 className="font-display text-[54px] font-bold leading-none text-ink">ROAMIE</h1>
        <p className="mt-2 text-sm font-extrabold uppercase tracking-[0.14em] text-orange">
          A Playful Travel Memory App
        </p>
      </div>
      <TravelIllustration variant="city" className="my-8 max-w-[310px]" />
      <div className="w-full">
        <p className="mx-auto max-w-[260px] text-xl font-display font-semibold leading-7 text-ink">
          Every trip becomes a playful memory.
        </p>
        <button
          type="button"
          onClick={onStart}
          className="action-lift mt-7 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-bubble bg-orange px-6 text-base font-extrabold text-white shadow-roamie transition-all duration-300 active:scale-95"
        >
          Start Roaming
          <ChevronRight size={20} />
        </button>
        <button
          type="button"
          onClick={onRegister}
          className="mt-3 min-h-[50px] w-full rounded-bubble bg-white/80 px-6 text-sm font-extrabold text-ink shadow-sticker transition-all duration-300 active:scale-95"
        >
          Create an account
        </button>
      </div>
    </section>
  );
}

function OnboardingScreen({ index, setIndex, onDone }) {
  const slide = onboarding[index];
  const isLast = index === onboarding.length - 1;

  return (
    <section className="flex min-h-full flex-col justify-between py-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink">ROAMIE</h1>
        <button
          type="button"
          onClick={onDone}
          className="rounded-bubble bg-white/75 px-4 py-2 text-xs font-extrabold text-ink shadow-sm"
        >
          Skip
        </button>
      </div>
      <div className="text-center">
        <TravelIllustration variant={slide.variant} className="max-w-[305px]" />
        <h2 className="mt-8 font-display text-[36px] font-bold leading-[1.02] text-ink">{slide.title}</h2>
        <p className="mx-auto mt-4 max-w-[290px] text-base font-semibold leading-6 text-ink/65">
          {slide.copy}
        </p>
      </div>
      <div>
        <div className="mb-6 flex justify-center gap-2">
          {onboarding.map((item, itemIndex) => (
            <button
              key={item.title}
              type="button"
              onClick={() => setIndex(itemIndex)}
              className={cn(
                "h-2.5 rounded-bubble transition-all duration-300",
                itemIndex === index ? "w-8 bg-orange" : "w-2.5 bg-ink/18"
              )}
              aria-label={`Go to onboarding ${itemIndex + 1}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => (isLast ? onDone() : setIndex(index + 1))}
          className="action-lift flex min-h-[56px] w-full items-center justify-center gap-2 rounded-bubble bg-orange px-6 text-base font-extrabold text-white shadow-roamie transition-all duration-300 active:scale-95"
        >
          {isLast ? "Enter Home" : "Next"}
          <ChevronRight size={20} />
        </button>
      </div>
    </section>
  );
}

export function HomeScreen({
  userId,
  avatarUrl,
  trip,
  moments,
  routeStops,
  momentsLoading,
  momentsError,
  onRetryMoments,
  tripsLoading,
  tripsError,
  onRetryTrips,
  onCreate,
  onRecord,
  onMap,
  onRecap,
  onTrip,
  onMoment,
  onProfile,
}) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState(() => readHomeNotificationIds(userId));
  const latestMoment = moments[0];
  const notificationItems = [
    trip
      ? {
          id: `trip-${trip.id}-${trip.statusValue}`,
          title: "Trip in progress",
          description: `${trip.name} · ${trip.date}`,
          icon: Plane,
          color: "bg-mint",
          onClick: onTrip,
        }
      : {
          id: "create-first-trip",
          title: "Start your first trip",
          description: "Create a trip to begin collecting travel memories.",
          icon: Plane,
          color: "bg-yellow",
          onClick: onCreate,
        },
    latestMoment
      ? {
          id: `moment-${latestMoment.id}`,
          title: "Latest moment saved",
          description: `${latestMoment.place} · ${latestMoment.time}`,
          icon: Camera,
          color: "bg-sky",
          onClick: () => onMoment(latestMoment),
        }
      : trip
        ? {
            id: `record-${trip.id}`,
            title: "Capture your first moment",
            description: `Add a photo, mood or note to ${trip.name}.`,
            icon: Camera,
            color: "bg-coral/70",
            onClick: onRecord,
          }
        : null,
    trip && routeStops.length > 0
      ? {
          id: `route-${trip.id}-${routeStops.length}`,
          title: `${routeStops.length} place${routeStops.length === 1 ? "" : "s"} illuminated`,
          description: "Your map route is ready to explore.",
          icon: MapIcon,
          color: "bg-yellow",
          onClick: onMap,
        }
      : null,
  ].filter(Boolean);
  const unreadCount = notificationItems.filter((item) => !readNotificationIds.includes(item.id)).length;

  useEffect(() => {
    setReadNotificationIds(readHomeNotificationIds(userId));
  }, [userId]);

  function saveReadNotifications(ids) {
    setReadNotificationIds(ids);

    try {
      window.localStorage.setItem(homeNotificationKey(userId), JSON.stringify(ids));
    } catch {
      // Read state remains available for the current session when storage is unavailable.
    }
  }

  function markNotificationRead(id) {
    if (readNotificationIds.includes(id)) return;
    saveReadNotifications([...readNotificationIds, id]);
  }

  function openNotification(item) {
    markNotificationRead(item.id);
    setNotificationsOpen(false);
    item.onClick?.();
  }

  function markAllNotificationsRead() {
    saveReadNotifications(
      Array.from(new Set([...readNotificationIds, ...notificationItems.map((item) => item.id)]))
    );
  }

  return (
    <section className="space-y-5">
      <header className="relative z-40 flex items-center justify-between pt-2">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-orange">Good morning</p>
          <h1 className="mt-1 font-display text-[34px] font-bold leading-none text-ink">
            Hi, ready to roam?
          </h1>
        </div>
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNotificationsOpen((current) => !current)}
            className={cn(
              "action-lift relative grid size-11 place-items-center rounded-full border border-white/90 bg-white text-ink shadow-sm",
              notificationsOpen && "ring-4 ring-orange/15"
            )}
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
            aria-expanded={notificationsOpen}
            aria-controls="home-notification-center"
          >
            <Bell size={19} />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full border-2 border-white bg-coral px-1 text-[8px] font-black leading-3 text-white">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen(false);
              onProfile();
            }}
            className="action-lift grid size-11 place-items-center overflow-hidden rounded-full border border-white/90 bg-coral text-white shadow-sm"
            aria-label="Open profile"
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="size-full object-cover" />
            ) : (
              <User size={20} />
            )}
          </button>

          {notificationsOpen && (
            <section
              id="home-notification-center"
              data-testid="home-notification-center"
              className="absolute right-0 top-14 z-50 w-[min(340px,calc(100vw-32px))] overflow-hidden rounded-cozy border border-white/90 bg-white/96 shadow-roamie backdrop-blur-xl animate-softPop"
            >
              <div className="flex items-start gap-3 border-b border-ink/8 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-yellow text-ink">
                  <Bell size={19} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold text-ink">Notifications</span>
                  <span className="mt-0.5 block text-[10px] font-semibold text-ink/45">
                    {unreadCount > 0
                      ? `${unreadCount} unread travel update${unreadCount === 1 ? "" : "s"}`
                      : "You're all caught up"}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(false)}
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-cream text-ink"
                  aria-label="Close notifications"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="max-h-[330px] space-y-2 overflow-y-auto p-3 no-scrollbar">
                {notificationItems.map((item) => {
                  const ItemIcon = item.icon;
                  const unread = !readNotificationIds.includes(item.id);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openNotification(item)}
                      className="action-lift flex w-full items-center gap-3 rounded-soft bg-cream/58 p-3 text-left"
                      aria-label={`${item.title}: ${item.description}`}
                    >
                      <span
                        className={cn(
                          "grid size-10 shrink-0 place-items-center rounded-2xl text-ink",
                          item.color
                        )}
                      >
                        <ItemIcon size={18} strokeWidth={2.4} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-extrabold text-ink">{item.title}</span>
                        <span className="mt-1 block text-[10px] font-semibold leading-4 text-ink/48">
                          {item.description}
                        </span>
                      </span>
                      {unread ? (
                        <span className="size-2 shrink-0 rounded-full bg-coral" aria-label="Unread" />
                      ) : (
                        <CheckCircle2 size={15} className="shrink-0 text-mint" />
                      )}
                    </button>
                  );
                })}
              </div>

              {unreadCount > 0 && (
                <div className="border-t border-ink/8 p-3">
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="min-h-10 w-full rounded-bubble bg-mint/70 px-4 text-[10px] font-extrabold text-ink"
                  >
                    Mark all as read
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      </header>

      {tripsLoading ? (
        <StatusPanel message="Loading your trips..." />
      ) : tripsError ? (
        <StatusPanel message={tripsError} action="Try Again" onAction={onRetryTrips} tone="error" />
      ) : trip ? (
        <IllustrationHeader
          badge="Current trip"
          title={trip.name}
          subtitle={`${trip.date} · ${trip.moments} moments · ${trip.distance}`}
          variant="city"
          cta="Continue Trip"
          onCta={onTrip}
          className="bg-white"
        />
      ) : (
        <EmptyState onCreate={onCreate} />
      )}

      <div className="grid grid-cols-2 gap-3">
        <IconButton icon={Plane} label="New Trip" onClick={onCreate} />
        <IconButton icon={Camera} label="Quick Record" onClick={onRecord} />
        <IconButton icon={MapIcon} label="View Map" onClick={onMap} />
        <IconButton icon={WandSparkles} label="Generate Recap" onClick={onRecap} />
      </div>

      <SectionTitle title="Today's moments" action="View all" onAction={onTrip} />
      {momentsLoading ? (
        <StatusPanel message="Loading moments..." />
      ) : momentsError ? (
        <StatusPanel message={momentsError} action="Try Again" onAction={onRetryMoments} tone="error" />
      ) : moments.length > 0 ? (
        <MomentCarousel moments={moments} onMoment={onMoment} />
      ) : (
        <StatusPanel message="No moments yet. Add the first memory from this trip." />
      )}

      <div className="grid grid-cols-2 gap-3">
        <MiniPanel title="This Week's Travel Mood" value="Sunny" icon={Sun} color="bg-yellow" />
        <MiniPanel title="Recent City Stamp" value="Seoul" icon={Stamp} color="bg-coral/80" />
      </div>
      <RouteMap compact stops={routeStops} selected={0} />
    </section>
  );
}

function TripsScreen({
  trips,
  loading,
  error,
  onRetry,
  filter,
  setFilter,
  onTrip,
  onCreate,
  currentTrip,
  litPlaces,
  onMap,
}) {
  const [query, setQuery] = useState("");
  const filters = ["All", "Ongoing", "Finished", "Draft"];
  const normalizedQuery = query.trim().toLowerCase();
  const visibleTrips = trips.filter((trip) => {
    const matchesFilter = filter === "All" || trip.status === filter;
    const matchesSearch =
      !normalizedQuery ||
      trip.name.toLowerCase().includes(normalizedQuery) ||
      trip.city.toLowerCase().includes(normalizedQuery);
    return matchesFilter && matchesSearch;
  });
  const finishedTrips = trips.filter((trip) => trip.statusValue === "finished");

  return (
    <section className="space-y-5">
      <header className="pt-2">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-[36px] font-bold text-ink">My Trips</h1>
          <button
            onClick={onCreate}
            className="grid size-11 place-items-center rounded-full bg-orange text-white shadow-sticker"
            aria-label="Create trip"
          >
            <Plus size={22} />
          </button>
        </div>
        <label className="mt-4 flex min-h-12 items-center gap-2 rounded-bubble bg-white/84 px-4 shadow-sm">
          <Search size={18} className="text-ink/42" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full bg-transparent text-sm font-semibold text-ink outline-none placeholder:text-ink/32"
            placeholder="Search a trip or city"
          />
        </label>
      </header>
      {currentTrip && (
        <button
          type="button"
          onClick={onMap}
          className="action-lift group relative w-full overflow-hidden rounded-cozy border border-white/70 bg-mint/55 p-5 text-left text-ink shadow-[0_16px_34px_rgba(71,118,107,0.12)] backdrop-blur-md transition-all duration-300 hover:bg-mint/65 active:scale-[0.98]"
        >
          <div className="absolute -right-8 -top-8 size-28 rounded-full bg-white/30" />
          <div className="absolute bottom-0 right-12 size-16 rounded-full bg-yellow/25" />
          <div className="relative flex items-center gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-[22px] border border-white/90 bg-white/78 text-ink shadow-[0_10px_24px_rgba(23,61,53,0.08)] backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
              <MapIcon size={26} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/55">
                MAP ROUTE
              </span>
              <span className="mt-1 block truncate font-display text-xl font-bold">{currentTrip.name}</span>
              <span className="mt-1 block text-xs font-semibold text-ink/58">
                {litPlaces > 0
                  ? `${litPlaces} place${litPlaces === 1 ? "" : "s"} illuminated · Tap to explore`
                  : "Add a named place to light up your first route point"}
              </span>
            </span>
            <ChevronRight
              size={22}
              className="shrink-0 text-ink/55 transition-transform group-hover:translate-x-1"
            />
          </div>
        </button>
      )}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={cn(
              "rounded-bubble px-4 py-2 text-xs font-extrabold transition-all duration-300 active:scale-95",
              filter === item ? "bg-orange text-white shadow-sm" : "bg-white/76 text-ink"
            )}
          >
            {item}
          </button>
        ))}
      </div>
      <div>
        <SectionTitle title={filter === "All" ? "Ongoing Trips" : `${filter} Trips`} />
        <div className="mt-3 space-y-4">
          {loading ? (
            <StatusPanel message="Loading trips..." />
          ) : error ? (
            <StatusPanel message={error} action="Try Again" onAction={onRetry} tone="error" />
          ) : visibleTrips.length > 0 ? (
            visibleTrips.map((trip) => <TripCard key={trip.id} trip={trip} onClick={() => onTrip(trip)} />)
          ) : (
            <EmptyState onCreate={onCreate} />
          )}
        </div>
      </div>
      <div>
        <SectionTitle title="Past Trips" />
        <div className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-2 no-scrollbar">
          {finishedTrips.map((trip) => (
            <TripCard key={trip.id} trip={trip} compact onClick={() => onTrip(trip)} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CreateTripScreen({ step, setStep, initialTrip, error, onDone, onBack }) {
  const titles = ["Where are you going?", "When will you go?", "What kind of trip is it?", "Pick a cover"];
  const today = new Date().toISOString().slice(0, 10);
  const [draft, setDraft] = useState(() => ({
    name: initialTrip?.name ?? "",
    city: initialTrip?.city ?? "",
    country: initialTrip?.country ?? "",
    startDate: initialTrip?.startDate ?? today,
    endDate: initialTrip?.endDate ?? today,
    mood: initialTrip?.mood ?? "Happy",
    tags: initialTrip?.tags ?? [],
    coverStyle: initialTrip?.coverStyle ?? "Postcard",
  }));

  const stepValid =
    step === 0
      ? draft.name.trim().length > 0 && draft.city.trim().length > 0
      : step === 1
        ? draft.startDate && draft.endDate && draft.endDate >= draft.startDate
        : true;

  function updateDraft(key, value) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function toggleTag(tag) {
    updateDraft(
      "tags",
      draft.tags.includes(tag) ? draft.tags.filter((item) => item !== tag) : [...draft.tags, tag]
    );
  }

  return (
    <section className="space-y-5">
      <TopBar title={initialTrip ? "Edit Trip" : "Create Trip"} onBack={onBack} />
      {error && <StatusPanel message={error} tone="error" />}
      <div className="rounded-cozy bg-white/78 p-4 shadow-sticker">
        <div className="mb-5 flex gap-2">
          {titles.map((title, index) => (
            <div
              key={title}
              className={cn("h-2 flex-1 rounded-bubble", index <= step ? "bg-orange" : "bg-ink/12")}
            />
          ))}
        </div>
        <TravelIllustration
          variant={step === 0 ? "suitcase" : step === 1 ? "city" : step === 2 ? "camera" : "postcard"}
          className="mb-5 max-w-[240px]"
        />
        <h1 className="font-display text-[32px] font-bold leading-tight text-ink">{titles[step]}</h1>
        {step === 0 && (
          <div className="mt-5 space-y-3">
            <TextInput
              label="City"
              value={draft.city}
              onChange={(event) => updateDraft("city", event.target.value)}
              placeholder="Seoul"
              icon={MapPin}
            />
            <TextInput
              label="Country or Region"
              value={draft.country}
              onChange={(event) => updateDraft("country", event.target.value)}
              placeholder="South Korea"
              icon={MapPin}
            />
            <TextInput
              label="Trip Name"
              value={draft.name}
              onChange={(event) => updateDraft("name", event.target.value)}
              placeholder="Seoul Weekend"
              icon={Sparkles}
            />
          </div>
        )}
        {step === 1 && (
          <div className="mt-5 grid grid-cols-2 gap-3">
            <TextInput
              label="Start Date"
              type="date"
              value={draft.startDate}
              onChange={(event) => updateDraft("startDate", event.target.value)}
              icon={CalendarDays}
            />
            <TextInput
              label="End Date"
              type="date"
              min={draft.startDate}
              value={draft.endDate}
              onChange={(event) => updateDraft("endDate", event.target.value)}
              icon={CalendarDays}
            />
          </div>
        )}
        {step === 2 && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              {tripTags.map((tag, index) => (
                <MoodTag
                  key={tag}
                  active={draft.tags.includes(tag)}
                  icon={index % 2 ? Heart : Compass}
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                </MoodTag>
              ))}
            </div>
            <div>
              <p className="mb-2 text-xs font-extrabold text-ink/48">Trip mood</p>
              <div className="flex flex-wrap gap-2">
                {moodOptions.slice(0, 6).map((mood) => (
                  <MoodTag key={mood} active={draft.mood === mood} onClick={() => updateDraft("mood", mood)}>
                    {mood}
                  </MoodTag>
                ))}
              </div>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="mt-5 grid grid-cols-2 gap-3">
            {coverStyles.map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => updateDraft("coverStyle", style)}
                className={cn(
                  "group rounded-soft border p-3 text-left text-sm font-extrabold shadow-sm transition-all duration-300 active:scale-[0.98]",
                  draft.coverStyle === style
                    ? "border-orange bg-yellow/65 text-ink ring-4 ring-orange/12"
                    : "border-white bg-white/78 text-ink/74 hover:border-mint"
                )}
                aria-pressed={draft.coverStyle === style}
              >
                <CoverStylePreview
                  style={style}
                  className="mb-3 h-20 w-full transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span className="flex items-center justify-between gap-2">
                  {coverStyleLabels[style] ?? style}
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full border text-[11px] transition-colors",
                      draft.coverStyle === style
                        ? "border-orange bg-orange text-white"
                        : "border-ink/12 bg-white/60 text-transparent"
                    )}
                  >
                    ✓
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-3">
        <button
          type="button"
          onClick={() => (step === 0 ? onBack() : setStep(step - 1))}
          className="grid min-h-[54px] w-14 place-items-center rounded-full bg-white text-ink shadow-sm transition-all duration-300 active:scale-95"
          aria-label="Back"
        >
          <ChevronLeft size={22} />
        </button>
        <button
          type="button"
          disabled={!stepValid}
          onClick={() => (step === 3 ? onDone(draft) : setStep(step + 1))}
          className="action-lift flex min-h-[54px] items-center justify-center gap-2 rounded-bubble bg-orange px-5 font-extrabold text-white shadow-roamie transition-all duration-300 active:scale-95 disabled:opacity-50"
        >
          {step === 3 ? (initialTrip ? "Save Changes" : "Create My Trip") : "Next Step"}
          <ChevronRight size={20} />
        </button>
      </div>
    </section>
  );
}

function TripDetailScreen({
  trip,
  moments,
  routeStops,
  momentsLoading,
  momentsError,
  error,
  onBack,
  onEdit,
  onFinish,
  onDelete,
  onRecord,
  onMap,
  onTimeline,
  onStamps,
  onMoment,
  onRecap,
}) {
  if (!trip) {
    return (
      <section className="space-y-5">
        <TopBar title="Trip Detail" onBack={onBack} />
        <EmptyState onCreate={onBack} />
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <TopBar title="Trip Detail" onBack={onBack} />
      {error && <StatusPanel message={error} tone="error" />}
      <div className="relative overflow-hidden rounded-[38px] bg-gradient-to-br from-sky via-mint to-yellow p-5 shadow-roamie">
        <div className="absolute right-5 top-5 z-10 rounded-bubble bg-white/78 px-3 py-1 text-xs font-extrabold text-ink">
          {trip.status}
        </div>
        <TravelIllustration variant="city" className="mb-5 max-w-[275px] bg-white/20" />
        <h1 className="font-display text-[38px] font-bold leading-none text-ink">{trip.name}</h1>
        <p className="mt-2 text-sm font-extrabold text-ink/60">
          {trip.date} · {trip.city}
          {trip.country ? `, ${trip.country}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <StatPill value={trip.moments} label="Moments" />
        <StatPill value={trip.places} label="Places" />
        <StatPill value={Number(trip.distance_km ?? 0).toFixed(1)} label="km" />
        <StatPill value={trip.mood || "Free"} label="Mood" />
      </div>

      <div className="grid grid-cols-4 gap-2">
        <IconButton icon={Camera} label="Moments" onClick={onMoment} className="min-h-[82px] px-1" />
        <IconButton icon={MapIcon} label="Map" onClick={onMap} className="min-h-[82px] px-1" />
        <IconButton icon={Route} label="Timeline" onClick={onTimeline} className="min-h-[82px] px-1" />
        <IconButton icon={Stamp} label="Stamps" onClick={onStamps} className="min-h-[82px] px-1" />
      </div>

      <SectionTitle title="Today's Moments" action="Add" onAction={onRecord} />
      {momentsLoading ? (
        <StatusPanel message="Loading moments..." />
      ) : momentsError ? (
        <StatusPanel message={momentsError} tone="error" />
      ) : moments.length > 0 ? (
        <MomentCarousel moments={moments} onMoment={onMoment} />
      ) : (
        <StatusPanel message="This trip has no moments yet." />
      )}

      <SectionTitle title="Mini Route Map" action="Open" onAction={onMap} />
      <RouteMap compact stops={routeStops} selected={0} />

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onEdit}
          className="min-h-[54px] rounded-bubble bg-white px-4 font-extrabold text-ink shadow-sticker transition-all duration-300 active:scale-95"
        >
          Edit Trip
        </button>
        <button
          onClick={onRecap}
          className="action-lift min-h-[54px] rounded-bubble bg-orange px-4 font-extrabold text-white shadow-roamie transition-all duration-300 active:scale-95"
        >
          Generate Recap
        </button>
        <button
          type="button"
          onClick={onFinish}
          disabled={trip.statusValue === "finished"}
          className="min-h-[50px] rounded-bubble bg-mint px-4 text-sm font-extrabold text-ink shadow-sticker disabled:opacity-50"
        >
          {trip.statusValue === "finished" ? "Trip Finished" : "Finish Trip"}
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="min-h-[50px] rounded-bubble bg-coral/25 px-4 text-sm font-extrabold text-route shadow-sticker"
        >
          Delete Trip
        </button>
      </div>
    </section>
  );
}

export function MapRouteScreen({
  stops,
  selected,
  setSelected,
  replay,
  setReplay,
  loading = false,
  error = "",
  onAddPhotos,
  onRecord,
  onOpenMoment,
  onPoster,
  onBack,
}) {
  const dates = useMemo(
    () => Array.from(new Set(stops.map((stop) => stop.happened_at?.slice(0, 10)).filter(Boolean))),
    [stops]
  );
  const [selectedDate, setSelectedDate] = useState("all");
  const [recordIndex, setRecordIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  useEffect(() => {
    if (selectedDate !== "all" && !dates.includes(selectedDate)) setSelectedDate("all");
  }, [dates, selectedDate]);

  const visibleStops = useMemo(
    () => buildVisitedPlaces(stops, selectedDate === "all" ? "" : selectedDate),
    [selectedDate, stops]
  );
  const selectedStop = visibleStops[selected] ?? visibleStops[0] ?? null;
  const selectedRecord = selectedStop?.records?.[recordIndex] ?? selectedStop?.records?.[0] ?? null;
  const photoUrls = useMomentPhotoUrls(selectedRecord?.moment_photos);
  const selectedPhotoUrl = photoUrls[photoIndex] ?? photoUrls[0] ?? "";

  useEffect(() => {
    if (selected >= visibleStops.length && visibleStops.length > 0) setSelected(0);
  }, [selected, setSelected, visibleStops.length]);

  useEffect(() => {
    setRecordIndex(0);
    setPhotoIndex(0);
    setUploadError("");
  }, [selectedStop?.id]);

  useEffect(() => {
    setPhotoIndex(0);
    setUploadError("");
  }, [selectedRecord?.id]);

  function selectDate(date) {
    setSelectedDate(date);
    setSelected(0);
    setRecordIndex(0);
  }

  async function handlePhotoUpload(event) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    if (!selectedRecord || !files.length) return;

    if (files.length > 8) {
      setUploadError("Upload up to 8 photos at a time.");
      input.value = "";
      return;
    }

    const invalidFile = files.find(
      (file) =>
        (!file.type.startsWith("image/") && !/\.hei[cf]$/i.test(file.name)) || file.size > 10 * 1024 * 1024
    );

    if (invalidFile) {
      setUploadError("Use JPG, PNG, WebP, or HEIC images up to 10 MB each.");
      input.value = "";
      return;
    }

    setUploading(true);
    setUploadError("");

    try {
      await onAddPhotos?.(selectedRecord.id, files);
    } catch (nextError) {
      setUploadError(nextError.message);
    } finally {
      setUploading(false);
      input.value = "";
    }
  }

  const currentDay = dates.indexOf(selectedDate) + 1;
  const formattedDate = selectedRecord?.happened_at
    ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(
        new Date(selectedRecord.happened_at)
      )
    : "No date";

  return (
    <section className="space-y-5">
      <TopBar
        title="Map Route"
        onBack={onBack}
        action={
          <MoodTag icon={CalendarDays}>{selectedDate === "all" ? "All Days" : `Day ${currentDay}`}</MoodTag>
        }
      />

      {dates.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar" aria-label="Trip days">
          <button
            type="button"
            onClick={() => selectDate("all")}
            className={cn(
              "min-w-[108px] rounded-bubble px-4 py-2.5 text-left shadow-sm transition-all duration-200 active:scale-95",
              selectedDate === "all" ? "bg-ink text-white" : "bg-white/82 text-ink"
            )}
            aria-pressed={selectedDate === "all"}
          >
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.08em] opacity-60">
              Full trip
            </span>
            <span className="mt-0.5 block text-xs font-extrabold">All places</span>
          </button>
          {dates.map((date, index) => (
            <button
              key={date}
              type="button"
              onClick={() => selectDate(date)}
              className={cn(
                "min-w-[108px] rounded-bubble px-4 py-2.5 text-left shadow-sm transition-all duration-200 active:scale-95",
                date === selectedDate ? "bg-ink text-white" : "bg-white/82 text-ink"
              )}
              aria-pressed={date === selectedDate}
            >
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.08em] opacity-60">
                Day {index + 1}
              </span>
              <span className="mt-0.5 block text-xs font-extrabold">
                {new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
                  new Date(`${date}T00:00:00`)
                )}
              </span>
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <StatusPanel message="Drawing your route..." />
      ) : error ? (
        <StatusPanel message={error} tone="error" />
      ) : visibleStops.length > 0 ? (
        <>
          <div className="grid grid-cols-3 gap-2">
            <StatPill value={visibleStops.length} label="Lit places" />
            <StatPill value={visibleStops.reduce((total, stop) => total + stop.visits, 0)} label="Visits" />
            <StatPill value={visibleStops.reduce((total, stop) => total + stop.photos, 0)} label="Photos" />
          </div>

          <RouteMap
            stops={visibleStops}
            selected={selected}
            onSelect={setSelected}
            replay={replay}
            selectedPhotoUrl={selectedPhotoUrl}
          />

          <article
            data-testid="route-location-panel"
            data-location-id={selectedStop.id}
            className="overflow-hidden rounded-cozy border border-white/80 bg-white/82 shadow-sticker"
          >
            <div className="relative h-56 overflow-hidden bg-gradient-to-br from-mint via-cream to-sky">
              {selectedPhotoUrl ? (
                <img
                  src={selectedPhotoUrl}
                  alt={`${selectedStop.place} uploaded travel memory`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-8 text-center">
                  <span className="grid size-16 place-items-center rounded-[24px] bg-white/80 text-ink shadow-sticker">
                    <ImagePlus size={29} />
                  </span>
                  <p className="mt-4 font-display text-xl font-bold text-ink">Add a real memory here.</p>
                  <p className="mt-1 text-xs font-semibold leading-5 text-ink/58">
                    Upload photos taken at {selectedStop.place} to make this route personal.
                  </p>
                </div>
              )}
              <div className="absolute left-4 top-4 rounded-bubble bg-white/90 px-3 py-1.5 text-[11px] font-extrabold text-ink shadow-sm">
                {formattedDate} · {selectedRecord?.time}
              </div>
              {photoUrls.length > 0 && (
                <div className="absolute bottom-3 right-3 rounded-bubble bg-ink/80 px-3 py-1 text-[10px] font-extrabold text-white">
                  {photoIndex + 1} / {photoUrls.length}
                </div>
              )}
            </div>

            <div className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-orange">
                    Selected Location
                  </p>
                  <h2 className="mt-1 truncate font-display text-2xl font-bold text-ink">
                    {selectedStop.place}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs font-semibold leading-5 text-ink/58">
                    {selectedRecord?.note || "A stop on your travel route."}
                  </p>
                </div>
                <MoodTag icon={Heart}>{selectedRecord?.mood || "Travel"}</MoodTag>
              </div>

              {selectedStop.records.length > 1 && (
                <div className="mt-4">
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.08em] text-ink/42">
                    Visits to this place
                  </p>
                  <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
                    {selectedStop.records.map((record, index) => (
                      <button
                        key={record.id}
                        type="button"
                        onClick={() => setRecordIndex(index)}
                        className={cn(
                          "min-w-[132px] rounded-2xl border px-3 py-2 text-left transition-all duration-200 active:scale-95",
                          index === recordIndex ? "border-orange bg-yellow/70" : "border-white bg-cream/80"
                        )}
                        aria-pressed={index === recordIndex}
                      >
                        <span className="block text-[10px] font-extrabold text-ink/45">
                          {recapDate(record.happened_at, { month: "short", day: "numeric" })}
                        </span>
                        <span className="mt-1 block truncate text-xs font-extrabold text-ink">
                          {record.mood || record.weather || "Travel memory"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {selectedRecord?.weather && (
                  <span className="inline-flex items-center gap-1 rounded-bubble bg-sky/55 px-3 py-1.5 text-[10px] font-extrabold text-ink">
                    <CloudSun size={13} />
                    {selectedRecord.weather}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-bubble bg-mint/60 px-3 py-1.5 text-[10px] font-extrabold text-ink">
                  <MapPin size={13} />
                  {selectedRecord?.hasCoordinates ? "GPS location" : "Placed by travel order"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-bubble bg-yellow/70 px-3 py-1.5 text-[10px] font-extrabold text-ink">
                  <Camera size={13} />
                  {selectedStop.photos} photos
                </span>
              </div>

              {photoUrls.length > 1 && (
                <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
                  {photoUrls.map((url, index) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setPhotoIndex(index)}
                      className={cn(
                        "size-16 shrink-0 overflow-hidden rounded-2xl border-2 bg-cream transition-all duration-200",
                        index === photoIndex
                          ? "border-orange ring-2 ring-orange/20"
                          : "border-white opacity-72"
                      )}
                      aria-label={`Show photo ${index + 1}`}
                      aria-pressed={index === photoIndex}
                    >
                      <img src={url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {uploadError && (
                <p
                  className="mt-3 rounded-2xl bg-coral/20 px-3 py-2 text-xs font-bold text-route"
                  role="alert"
                >
                  {uploadError}
                </p>
              )}

              <div className="mt-4 grid grid-cols-2 gap-3">
                <label
                  className={cn(
                    "action-lift flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-bubble bg-orange px-4 text-sm font-extrabold text-white shadow-sticker transition-all duration-200 active:scale-95",
                    uploading && "pointer-events-none opacity-55"
                  )}
                >
                  <ImagePlus size={18} />
                  {uploading ? "Uploading..." : photoUrls.length ? "Add Photos" : "Upload Photos"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                    multiple
                    onChange={handlePhotoUpload}
                    disabled={uploading}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onOpenMoment?.(selectedRecord?.id)}
                  className="min-h-12 rounded-bubble bg-cream px-4 text-sm font-extrabold text-ink shadow-sm transition-all duration-200 active:scale-95"
                >
                  View Moment
                </button>
              </div>
            </div>
          </article>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={visibleStops.length < 2}
              onClick={() => {
                setReplay(false);
                window.setTimeout(() => setReplay(true), 20);
              }}
              className="action-lift rounded-soft bg-orange px-3 py-3 text-xs font-extrabold text-white shadow-sticker transition-all duration-300 active:scale-95 disabled:opacity-45"
            >
              Route Replay
            </button>
            <button
              type="button"
              onClick={onPoster}
              className="rounded-soft bg-white px-3 py-3 text-xs font-extrabold text-ink shadow-sm transition-all duration-300 active:scale-95"
            >
              Save Poster
            </button>
          </div>
        </>
      ) : (
        <div className="rounded-cozy bg-white/82 p-5 text-center shadow-sticker">
          <div className="relative mx-auto h-40 max-w-[280px] overflow-hidden rounded-cozy bg-gradient-to-br from-mint via-cream to-sky">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 280 160" fill="none">
              <path
                d="M34 116C72 52 109 130 145 76C177 30 207 91 246 43"
                stroke="#E76F51"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray="2 15"
              />
            </svg>
            {[
              { x: 18, y: 72 },
              { x: 51, y: 45 },
              { x: 82, y: 28 },
            ].map((point, index) => (
              <span
                key={`${point.x}-${point.y}`}
                className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-white bg-orange font-display text-sm font-black text-white shadow-sticker"
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
              >
                {index + 1}
              </span>
            ))}
          </div>
          <h2 className="mt-5 font-display text-2xl font-bold text-ink">Light up your first place.</h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-ink/58">
            Every Moment with a place name appears here. GPS makes the position precise, but it is no longer
            required.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              ["1", "Name a place"],
              ["2", "Save a memory"],
              ["3", "See it light up"],
            ].map(([number, label]) => (
              <div key={number} className="rounded-2xl bg-cream/85 px-2 py-3">
                <span className="mx-auto grid size-7 place-items-center rounded-full bg-ink text-[10px] font-black text-white">
                  {number}
                </span>
                <p className="mt-2 text-[10px] font-extrabold leading-4 text-ink/55">{label}</p>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={onRecord}
            className="mt-5 min-h-12 rounded-bubble bg-orange px-5 text-sm font-extrabold text-white shadow-sticker"
          >
            Record a Location
          </button>
        </div>
      )}

      {visibleStops.length > 0 && (
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 no-scrollbar" aria-label="Route locations">
          {visibleStops.map((stop, index) => (
            <button
              key={stop.id ?? stop.place}
              type="button"
              onClick={() => setSelected(index)}
              className={cn(
                "min-w-[190px] rounded-soft border p-4 text-left shadow-sticker transition-all duration-300 active:scale-[0.98]",
                selected === index ? "border-orange bg-yellow" : "border-white bg-white"
              )}
              aria-pressed={selected === index}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-extrabold text-ink/48">
                  Place {index + 1} · {stop.visits} visit{stop.visits === 1 ? "" : "s"}
                </p>
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-ink/48">
                  <Camera size={12} />
                  {stop.photos}
                </span>
              </div>
              <h3 className="mt-1 font-display text-xl font-bold text-ink">{stop.place}</h3>
              <p className="mt-2 line-clamp-2 text-xs font-semibold leading-5 text-ink/58">
                {stop.moods.length
                  ? `Moods: ${stop.moods.join(", ")}`
                  : stop.note || "Travel memories saved here."}
              </p>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function TimelineScreen({ moments, loading, error, onBack, onMoment }) {
  const groups = useMemo(() => {
    const grouped = new Map();

    for (const moment of moments) {
      const date = moment.happened_at.slice(0, 10);
      if (!grouped.has(date)) grouped.set(date, []);
      grouped.get(date).push(moment);
    }

    return Array.from(grouped, ([date, items]) => ({ date, items }));
  }, [moments]);
  const [selectedDate, setSelectedDate] = useState("");

  useEffect(() => {
    if (groups.length > 0 && !groups.some((group) => group.date === selectedDate)) {
      setSelectedDate(groups[0].date);
    }
  }, [groups, selectedDate]);

  const visibleMoments = groups.find((group) => group.date === selectedDate)?.items ?? [];

  return (
    <section className="space-y-5">
      <TopBar
        title="Timeline"
        onBack={onBack}
        action={
          visibleMoments[0]?.weather ? <MoodTag icon={CloudSun}>{visibleMoments[0].weather}</MoodTag> : null
        }
      />
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {groups.map((group, index) => (
          <button
            key={group.date}
            type="button"
            onClick={() => setSelectedDate(group.date)}
            className={cn(
              "rounded-bubble px-4 py-2 text-xs font-extrabold",
              group.date === selectedDate ? "bg-orange text-white" : "bg-white/78 text-ink"
            )}
          >
            Day {index + 1}
          </button>
        ))}
      </div>
      {loading ? (
        <StatusPanel message="Loading timeline..." />
      ) : error ? (
        <StatusPanel message={error} tone="error" />
      ) : visibleMoments.length === 0 ? (
        <StatusPanel message="No dated moments are available for this trip." />
      ) : (
        <div className="relative rounded-cozy bg-white/76 p-4 shadow-sticker">
          <svg
            className="absolute left-8 top-10 h-[78%] w-20"
            viewBox="0 0 80 420"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M45 6C8 58 77 93 35 145C-5 195 70 229 36 290C5 347 54 377 42 416"
              stroke="#E76F51"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray="2 18"
            />
          </svg>
          <div className="space-y-5">
            {visibleMoments.map((moment) => (
              <button
                key={moment.id}
                type="button"
                onClick={() => onMoment(moment)}
                className="relative flex w-full gap-4 text-left"
              >
                <div className="z-10 grid size-12 shrink-0 place-items-center rounded-full border-[5px] border-white bg-orange text-white shadow-sticker">
                  <MapPin size={18} fill="currentColor" />
                </div>
                <div className="flex-1 rounded-soft bg-cream/88 p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-orange">{moment.time}</p>
                    <MoodTag icon={Smile}>{moment.mood}</MoodTag>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-ink">{moment.place}</h3>
                  <p className="mt-1 text-xs font-semibold leading-4 text-ink/60">{moment.note}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function MomentDetailScreen({ moment, onBack, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [placeName, setPlaceName] = useState("");
  const [note, setNote] = useState("");
  const [mood, setMood] = useState("Happy");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const photoUrls = useMomentPhotoUrls(moment?.moment_photos);

  useEffect(() => {
    setPlaceName(moment?.place_name ?? "");
    setNote(moment?.note ?? "");
    setMood(moment?.mood ?? "Happy");
  }, [moment]);

  if (!moment) {
    return (
      <section className="space-y-5">
        <TopBar title="Moment" onBack={onBack} />
        <StatusPanel message="This moment is no longer available." />
      </section>
    );
  }

  async function handleSave(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      await onUpdate(moment.id, {
        place_name: placeName.trim(),
        note: note.trim(),
        mood,
      });
      setEditing(false);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this moment and its uploaded photos?")) return;

    setBusy(true);
    setError("");
    try {
      await onDelete(moment.id);
    } catch (nextError) {
      setError(nextError.message);
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <TopBar title="Moment" onBack={onBack} />
      {error && <StatusPanel message={error} tone="error" />}
      <div className="rotate-[-1.5deg] rounded-[38px] bg-white p-4 shadow-roamie">
        <div className="grid h-[360px] place-items-center overflow-hidden rounded-[30px] bg-gradient-to-br from-yellow via-sky to-mint text-ink">
          {photoUrls[0] ? (
            <img src={photoUrls[0]} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="grid size-28 place-items-center rounded-[34px] bg-white/76 shadow-sticker">
              <Camera size={48} strokeWidth={2.2} />
            </div>
          )}
        </div>
        <div className="px-2 pb-2 pt-5">
          <div className="flex items-center justify-between">
            <MoodTag icon={Sun}>{moment.mood || "Free"}</MoodTag>
            <span className="text-xs font-extrabold text-ink/45">
              {moment.time}
              {moment.weather ? ` · ${moment.weather}` : ""}
            </span>
          </div>
          <h1 className="mt-4 font-display text-[34px] font-bold leading-none text-ink">{moment.place}</h1>
          <p className="mt-3 text-base font-semibold leading-6 text-ink/66">
            {moment.note || "No note added yet."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {(moment.tags ?? []).map((tag) => (
              <span
                key={tag}
                className="rounded-bubble bg-mint/70 px-3 py-1.5 text-xs font-extrabold text-ink"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="space-y-3 rounded-cozy bg-white/78 p-4 shadow-sticker">
          <TextInput
            label="Place"
            value={placeName}
            onChange={(event) => setPlaceName(event.target.value)}
            icon={MapPin}
          />
          <label className="block rounded-soft bg-cream/86 p-4 shadow-sm">
            <span className="text-xs font-extrabold text-ink/46">Note</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className="mt-2 h-24 w-full resize-none bg-transparent text-sm font-semibold text-ink outline-none"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {moodOptions.map((item) => (
              <MoodTag key={item} active={mood === item} onClick={() => setMood(item)}>
                {item}
              </MoodTag>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-12 rounded-bubble bg-cream font-extrabold text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-12 rounded-bubble bg-orange font-extrabold text-white disabled:opacity-50"
            >
              {busy ? "Saving..." : "Save Moment"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setEditing((current) => !current)}
          className="flex min-h-[54px] items-center justify-center gap-2 rounded-bubble bg-orange px-5 font-extrabold text-white shadow-roamie"
        >
          <Camera size={19} />
          Edit Moment
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className="min-h-[54px] rounded-bubble bg-coral/25 px-5 font-extrabold text-route shadow-sticker disabled:opacity-50"
        >
          Delete
        </button>
      </div>
    </section>
  );
}

function CityStampsScreen({ analytics, loading, error, onRetry, onBack }) {
  const stampIcons = [MapPin, Sparkles, Stamp, Plane];
  const stampColors = ["bg-orange", "bg-coral", "bg-mint", "bg-yellow"];
  const cityStamps = analytics.stamps.map((stamp, index) => ({
    ...stamp,
    count: `${stamp.count} trip${stamp.count === 1 ? "" : "s"}`,
    icon: stampIcons[index % stampIcons.length],
    color: stampColors[index % stampColors.length],
  }));

  return (
    <section className="space-y-5">
      <TopBar title="City Stamps" onBack={onBack} />
      <IllustrationHeader
        badge="Stamp Wall"
        title="Cities you have turned into memories."
        subtitle="Unlocked cities feel like pocket-sized travel souvenirs."
        variant="postcard"
      />
      {loading ? (
        <StatusPanel message="Loading city stamps..." />
      ) : error ? (
        <StatusPanel message={error} action="Try Again" onAction={onRetry} tone="error" />
      ) : cityStamps.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {cityStamps.map((stamp) => (
            <StampCard key={stamp.city} stamp={stamp} />
          ))}
        </div>
      ) : (
        <StatusPanel message="Finish a trip to begin your city stamp collection." />
      )}
    </section>
  );
}

export function RecapScreen({ analytics, loading, error, onRetry, onPoster }) {
  const [activeMetric, setActiveMetric] = useState("");
  const detailRef = useRef(null);
  const items = [
    { label: "Cities", value: analytics.cities, icon: MapPin, color: "bg-mint" },
    { label: "Moments", value: analytics.moments, icon: Camera, color: "bg-yellow" },
    { label: "Photos", value: analytics.photos, icon: ImagePlus, color: "bg-sky" },
    { label: "Places", value: analytics.places, icon: Route, color: "bg-coral/80" },
  ];

  function selectMetric(metric) {
    const nextMetric = activeMetric === metric ? "" : metric;
    setActiveMetric(nextMetric);

    if (nextMetric) {
      window.requestAnimationFrame(() => {
        detailRef.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
      });
    }
  }

  return (
    <section className="space-y-5">
      <header className="pt-2">
        <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-orange">Your Travel Recap</p>
        <h1 className="mt-1 font-display text-[36px] font-bold leading-none text-ink">
          Your trip is ready to remember.
        </h1>
      </header>
      {loading ? (
        <StatusPanel message="Building your travel recap..." />
      ) : error ? (
        <StatusPanel message={error} action="Try Again" onAction={onRetry} tone="error" />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => (
            <RecapCard
              key={item.label}
              item={item}
              active={activeMetric === item.label}
              onClick={() => selectMetric(item.label)}
            />
          ))}
        </div>
      )}
      {activeMetric && !loading && !error && (
        <div ref={detailRef}>
          <RecapDetailPanel metric={activeMetric} analytics={analytics} onClose={() => setActiveMetric("")} />
        </div>
      )}
      <IllustrationHeader
        badge="Recent Recap"
        title="Turn this journey into a postcard."
        subtitle={`${analytics.trips} trips, ${analytics.moments} moments, and ${analytics.distanceKm.toFixed(1)} km of memories.`}
        variant="postcard"
        cta="Generate Travel Recap"
        onCta={onPoster}
      />
      <div className="grid grid-cols-2 gap-3">
        <MiniPanel
          title="Yearly Travel Recap"
          value={new Date().getFullYear()}
          icon={CalendarDays}
          color="bg-sky"
        />
        <MiniPanel
          title="City Stamp Collection"
          value={`${analytics.stamps.length} cities`}
          icon={Stamp}
          color="bg-coral/80"
        />
        <MiniPanel
          title="Travel Distance"
          value={`${analytics.distanceKm.toFixed(1)} km`}
          icon={Route}
          color="bg-mint"
        />
        <MiniPanel title="Mood Summary" value={analytics.favoriteMood} icon={Heart} color="bg-yellow" />
      </div>
      <button
        onClick={onPoster}
        className="action-lift flex min-h-[54px] w-full items-center justify-center gap-2 rounded-bubble bg-orange px-5 font-extrabold text-white shadow-roamie transition-all duration-300 active:scale-95"
      >
        <WandSparkles size={20} />
        Generate Travel Recap
      </button>
    </section>
  );
}

const posterPalettes = [
  {
    id: "sunset",
    label: "Sunset Orange",
    swatch: "bg-orange",
    background: "from-sky via-cream to-yellow",
    accent: "bg-orange",
    accentSoft: "bg-orange/28",
    accentText: "text-route",
  },
  {
    id: "meadow",
    label: "Meadow Mint",
    swatch: "bg-mint",
    background: "from-mint via-cream to-sky",
    accent: "bg-leaf",
    accentSoft: "bg-mint/70",
    accentText: "text-ink",
  },
  {
    id: "daytrip",
    label: "Daytrip Blue",
    swatch: "bg-sky",
    background: "from-sky via-white to-mint/70",
    accent: "bg-sky",
    accentSoft: "bg-sky/55",
    accentText: "text-ink",
  },
  {
    id: "coral",
    label: "Coral Postcard",
    swatch: "bg-coral",
    background: "from-coral/70 via-cream to-yellow/80",
    accent: "bg-coral",
    accentSoft: "bg-coral/35",
    accentText: "text-route",
  },
  {
    id: "sunshine",
    label: "Sunshine Yellow",
    swatch: "bg-yellow",
    background: "from-yellow via-cream to-orange/45",
    accent: "bg-yellow",
    accentSoft: "bg-yellow/70",
    accentText: "text-ink",
  },
];

export function PosterScreen({ trip, analytics, selected, setSelected, onBack }) {
  const posterRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paletteId, setPaletteId] = useState(posterPalettes[0].id);
  const palette = posterPalettes.find((item) => item.id === paletteId) ?? posterPalettes[0];

  async function renderPoster() {
    if (!posterRef.current) throw new Error("Poster preview is not ready.");
    return toPng(posterRef.current, { cacheBust: true, pixelRatio: 2 });
  }

  async function savePoster() {
    setBusy(true);
    setError("");

    try {
      const dataUrl = await renderPoster();
      const link = document.createElement("a");
      link.download = `roamie-${trip?.city?.toLowerCase().replace(/\s+/g, "-") || "recap"}.png`;
      link.href = dataUrl;
      link.click();
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setBusy(false);
    }
  }

  async function sharePoster() {
    setBusy(true);
    setError("");

    try {
      const dataUrl = await renderPoster();
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], "roamie-recap.png", { type: "image/png" });

      if (!navigator.share || !navigator.canShare?.({ files: [file] })) {
        throw new Error("Image sharing is not supported here. Use Save Image instead.");
      }

      await navigator.share({
        title: "My ROAMIE travel recap",
        text: `${analytics.cities} cities and ${analytics.moments} moments with ROAMIE.`,
        files: [file],
      });
    } catch (nextError) {
      if (nextError.name !== "AbortError") setError(nextError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <TopBar title="Generate Poster" onBack={onBack} />
      {error && <StatusPanel message={error} tone="error" />}
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 no-scrollbar">
        {posterTemplates.map((template) => (
          <PosterTemplate
            key={template}
            name={template}
            active={template === selected}
            onClick={() => setSelected(template)}
          />
        ))}
      </div>
      <div
        ref={posterRef}
        data-testid="poster-preview"
        data-palette={palette.id}
        className={cn(
          "relative overflow-hidden rounded-[36px] bg-gradient-to-b p-6 shadow-roamie transition-colors duration-500",
          palette.background
        )}
      >
        <div
          className={cn(
            "absolute -left-12 top-24 size-32 rounded-full blur-2xl transition-colors duration-500",
            palette.accentSoft
          )}
        />
        <div
          className={cn(
            "absolute -right-10 bottom-20 size-36 rounded-full blur-2xl transition-colors duration-500",
            palette.accentSoft
          )}
        />
        <div
          className={cn(
            "absolute right-5 top-5 rotate-6 rounded-2xl p-3 shadow-sticker transition-colors duration-300",
            palette.accent,
            palette.id === "sunshine" || palette.id === "daytrip" || palette.id === "meadow"
              ? "text-ink"
              : "text-white"
          )}
        >
          <Stamp size={24} />
        </div>
        <p
          className={cn(
            "relative text-xs font-extrabold uppercase tracking-[0.12em] transition-colors duration-300",
            palette.accentText
          )}
        >
          {selected}
        </p>
        <h2 className="mt-16 font-display text-[44px] font-bold leading-none text-ink">
          {trip?.city || "My Journey"}
        </h2>
        <p className="mt-2 text-sm font-bold text-ink/55">{trip?.date || new Date().getFullYear()}</p>
        <div className="relative mt-20 grid grid-cols-3 gap-2 rounded-[28px] bg-white/80 p-4 text-center shadow-sticker">
          <div>
            <p className="font-display text-2xl font-bold text-ink">{analytics.moments}</p>
            <p className="text-[10px] font-extrabold text-ink/45">Moments</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-ink">{analytics.photos}</p>
            <p className="text-[10px] font-extrabold text-ink/45">Photos</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-ink">{analytics.favoriteMood}</p>
            <p className="text-[10px] font-extrabold text-ink/45">Mood</p>
          </div>
        </div>
        <p className="relative mt-5 text-center font-display text-lg font-bold text-ink">ROAMIE</p>
      </div>
      <div className="rounded-cozy bg-white/78 p-4 shadow-sticker">
        <SectionTitle title="Customize" />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <TextInput label="City" value={trip?.city || "My Journey"} icon={MapPin} />
          <TextInput label="Date" value={trip?.date || `${new Date().getFullYear()}`} icon={CalendarDays} />
        </div>
        <div className="mt-5">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.08em] text-ink/48">Palette</p>
          <div className="flex flex-wrap gap-3" role="radiogroup" aria-label="Poster palette">
            {posterPalettes.map((option) => {
              const active = option.id === paletteId;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setPaletteId(option.id)}
                  className={cn(
                    "relative size-11 rounded-full border-4 border-white shadow-sm transition-all duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ink/20",
                    option.swatch,
                    active && "scale-110 ring-4 ring-ink/18"
                  )}
                  role="radio"
                  aria-checked={active}
                  aria-label={option.label}
                  title={option.label}
                >
                  {active && (
                    <span
                      className={cn(
                        "absolute inset-0 grid place-items-center text-lg font-black",
                        option.id === "sunset" || option.id === "coral" ? "text-white" : "text-ink"
                      )}
                      aria-hidden="true"
                    >
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs font-bold text-ink/55" aria-live="polite">
            {palette.label}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={savePoster}
          disabled={busy}
          className="action-lift flex min-h-[54px] items-center justify-center gap-2 rounded-bubble bg-white px-5 font-extrabold text-ink shadow-sticker transition-all duration-300 active:scale-95 disabled:opacity-50"
        >
          <Download size={19} />
          Save Image
        </button>
        <button
          type="button"
          onClick={sharePoster}
          disabled={busy}
          className="action-lift flex min-h-[54px] items-center justify-center gap-2 rounded-bubble bg-orange px-5 font-extrabold text-white shadow-roamie transition-all duration-300 active:scale-95 disabled:opacity-50"
        >
          <Share2 size={19} />
          Share
        </button>
      </div>
    </section>
  );
}

function ProfileStatDetail({ metric, analytics, onClose }) {
  const detailConfig = {
    cities: {
      eyebrow: "Travel footprint",
      title: "Cities visited",
      icon: MapPin,
      color: "bg-mint",
    },
    days: {
      eyebrow: "Time on the road",
      title: "Travel days",
      icon: CalendarDays,
      color: "bg-yellow",
    },
    moments: {
      eyebrow: "Memory journal",
      title: "Moments saved",
      icon: Camera,
      color: "bg-sky",
    },
    stamps: {
      eyebrow: "Unlocked collection",
      title: "Stamps collected",
      icon: Stamp,
      color: "bg-coral/80",
    },
  };
  const config = detailConfig[metric];
  const Icon = config.icon;

  return (
    <section
      data-testid="profile-stat-detail"
      className="rounded-cozy border border-white/80 bg-white/86 p-4 shadow-roamie animate-softPop"
    >
      <div className="flex items-start gap-3">
        <div className={cn("grid size-11 shrink-0 place-items-center rounded-2xl text-ink", config.color)}>
          <Icon size={21} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-orange">
            {config.eyebrow}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-ink">{config.title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-cream text-ink"
          aria-label="Close profile details"
        >
          <X size={17} />
        </button>
      </div>

      {metric === "cities" &&
        ((analytics.cityDetails ?? []).length ? (
          <div className="mt-4 space-y-3">
            {analytics.cityDetails.map((city) => (
              <article
                key={city.city}
                className="rounded-soft border border-white/90 bg-white/75 p-4 shadow-sm backdrop-blur-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-bold text-ink">{city.city}</h3>
                    <p className="text-xs font-semibold text-ink/50">{city.country || "Country not added"}</p>
                  </div>
                  <span className="rounded-bubble bg-mint px-3 py-1 text-[10px] font-extrabold text-ink">
                    {city.tripCount} trip{city.tripCount === 1 ? "" : "s"}
                  </span>
                </div>
                <p className="mt-3 text-[10px] font-bold text-ink/45">
                  Latest trip: {recapDate(`${city.latestDate}T00:00:00`)}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <StatusPanel message="Create a trip to begin your city history." />
        ))}

      {metric === "days" &&
        ((analytics.tripDetails ?? []).length ? (
          <div className="mt-4 space-y-3">
            {analytics.tripDetails.map((trip) => (
              <article
                key={trip.id}
                className="flex items-center gap-3 rounded-soft border border-white/90 bg-white/75 p-4 shadow-sm backdrop-blur-sm"
              >
                <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-yellow font-display text-lg font-bold text-ink">
                  {trip.days}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-display text-lg font-bold text-ink">{trip.name}</h3>
                  <p className="text-[10px] font-bold text-ink/48">
                    {trip.city} ·{" "}
                    {recapDate(`${trip.startDate}T00:00:00`, { month: "short", day: "numeric" })} –{" "}
                    {recapDate(`${trip.endDate}T00:00:00`, { month: "short", day: "numeric" })}
                  </p>
                </div>
                <span className="text-[10px] font-extrabold text-orange">
                  {trip.days} day{trip.days === 1 ? "" : "s"}
                </span>
              </article>
            ))}
          </div>
        ) : (
          <StatusPanel message="Travel days will appear after you create a trip." />
        ))}

      {metric === "moments" &&
        ((analytics.momentDetails ?? []).length ? (
          <div className="mt-4 space-y-3">
            {analytics.momentDetails.map((moment) => (
              <article
                key={moment.id}
                className="rounded-soft border border-white/90 bg-white/75 p-4 shadow-sm backdrop-blur-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-orange">
                      {moment.tripName || moment.city || "Travel moment"}
                    </p>
                    <h3 className="mt-1 truncate font-display text-lg font-bold text-ink">{moment.place}</h3>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-ink/45">
                    <Camera size={12} />
                    {moment.photoCount}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs font-semibold leading-5 text-ink/58">
                  {moment.note || "No note was added."}
                </p>
                <div className="mt-2 flex items-center gap-2 text-[10px] font-bold text-ink/42">
                  <span>{recapDate(moment.happenedAt)}</span>
                  {moment.mood && (
                    <span className="rounded-bubble bg-yellow px-2 py-1 text-ink">{moment.mood}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <StatusPanel message="Save a Moment to build your travel journal." />
        ))}

      {metric === "stamps" &&
        ((analytics.stamps ?? []).length ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {analytics.stamps.map((stamp, index) => {
              const colors = ["bg-orange", "bg-coral", "bg-mint", "bg-yellow"];

              return (
                <article
                  key={stamp.city}
                  className="rounded-soft border border-white/90 bg-white/75 p-4 text-center shadow-sm backdrop-blur-sm"
                >
                  <div
                    className={cn(
                      "mx-auto grid size-16 place-items-center rounded-[22px] border-4 border-white text-ink shadow-sm",
                      colors[index % colors.length]
                    )}
                  >
                    <Stamp size={25} />
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-ink">{stamp.city}</h3>
                  <p className="mt-1 text-[10px] font-extrabold text-ink/45">
                    {stamp.count} trip{stamp.count === 1 ? "" : "s"} · {stamp.mood}
                  </p>
                </article>
              );
            })}
          </div>
        ) : (
          <StatusPanel message="Finish a trip to unlock your first city stamp." />
        ))}
    </section>
  );
}

function SettingSwitch({ label, description, checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center gap-3 rounded-soft border border-white/90 bg-white/72 p-3 text-left shadow-sm transition-colors"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-extrabold text-ink">{label}</span>
        <span className="mt-1 block text-[10px] font-semibold leading-4 text-ink/48">{description}</span>
      </span>
      <span
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300",
          checked ? "bg-orange" : "bg-ink/15"
        )}
      >
        <span
          className={cn(
            "absolute top-1 size-5 rounded-full bg-white shadow-sm transition-transform duration-300",
            checked ? "translate-x-6" : "translate-x-1"
          )}
        />
      </span>
    </button>
  );
}

function ProfileSettingPanel({ id, title, subtitle, icon: Icon, notice, onClose, children }) {
  const panelRef = useRef(null);
  const portalTarget =
    typeof document === "undefined" ? null : document.getElementById("roamie-app-shell") || document.body;

  useEffect(() => {
    panelRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!portalTarget) return null;

  return createPortal(
    <div className="absolute inset-0 z-[80] overflow-hidden" data-testid="profile-setting-overlay">
      <button
        type="button"
        className="absolute inset-0 cursor-default bg-ink/38 animate-drawerBackdrop"
        onClick={onClose}
        aria-label={`Close ${title} sidebar`}
        data-testid="profile-setting-backdrop"
      />
      <aside
        ref={panelRef}
        id={`profile-setting-${id}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`profile-setting-title-${id}`}
        tabIndex={-1}
        data-testid="profile-setting-panel"
        data-setting={id}
        className="absolute inset-y-0 right-0 flex w-[82%] max-w-[350px] flex-col overflow-hidden rounded-l-[32px] border-l border-ink/5 bg-white shadow-[-20px_0_50px_rgba(23,61,53,0.2)] outline-none will-change-transform animate-drawerIn"
      >
        <header className="shrink-0 px-5 pb-5 pt-7">
          <div className="flex items-start gap-3">
            <span className="grid size-14 shrink-0 place-items-center rounded-[20px] border border-ink/5 bg-mint/70 text-ink shadow-sm">
              <Icon size={24} strokeWidth={2.3} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink/38">
                Roamie profile
              </span>
              <span
                id={`profile-setting-title-${id}`}
                className="mt-1 block font-display text-[22px] font-bold leading-tight text-ink"
              >
                {title}
              </span>
              <span className="mt-1 block text-[10px] font-semibold leading-4 text-ink/46">{subtitle}</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="action-lift grid size-9 shrink-0 place-items-center rounded-full bg-cream text-ink shadow-sm"
              aria-label={`Close ${title}`}
            >
              <ChevronRight size={19} strokeWidth={2.6} />
            </button>
          </div>
          <div className="mt-5 h-px bg-ink/8" />
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-8 pt-1 no-scrollbar">
          {children}
          {notice && (
            <div
              className="mt-4 rounded-2xl border border-mint/80 bg-mint/35 px-4 py-3 text-xs font-bold text-ink"
              role="status"
            >
              {notice}
            </div>
          )}
        </div>
        <footer className="shrink-0 border-t border-ink/8 bg-white px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="action-lift min-h-11 w-full rounded-bubble bg-ink px-4 text-xs font-extrabold text-white shadow-sticker"
          >
            Done
          </button>
        </footer>
      </aside>
    </div>,
    portalTarget
  );
}

export function ProfileScreen({
  user,
  profile,
  avatarUrl,
  analytics,
  trips,
  loading,
  loadError,
  onSave,
  onAvatarUpload,
  onPasswordReset,
  onSignOut,
}) {
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activeStat, setActiveStat] = useState("");
  const [activeSetting, setActiveSetting] = useState("");
  const [settingBusy, setSettingBusy] = useState("");
  const [settingNotice, setSettingNotice] = useState("");
  const [browserPermission, setBrowserPermission] = useState(notificationPermission);
  const [devicePreferences, setDevicePreferences] = useState(() => readDevicePreferences(user?.id));

  useEffect(() => {
    setDisplayName(profile?.display_name || user?.user_metadata?.display_name || "Roamie Traveler");
    setBio(profile?.bio || "");
  }, [profile, user]);

  useEffect(() => {
    setDevicePreferences(readDevicePreferences(user?.id));
  }, [user?.id]);

  useEffect(() => {
    try {
      window.localStorage.setItem(preferenceKey(user?.id), JSON.stringify(devicePreferences));
    } catch {
      // Device preferences still work for the current session when storage is unavailable.
    }

    document.documentElement.classList.toggle(
      "roamie-reduced-motion",
      devicePreferences.appearance.reducedMotion
    );
    document.documentElement.classList.toggle("roamie-larger-text", devicePreferences.appearance.largerText);
  }, [devicePreferences, user?.id]);

  async function handleSave(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      await onSave({ display_name: displayName.trim(), bio: bio.trim() });
      setEditing(false);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAvatarChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setBusy(true);
    setError("");

    try {
      await onAvatarUpload(file);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  function toggleSetting(setting) {
    setSettingNotice("");
    setActiveSetting((current) => (current === setting ? "" : setting));
  }

  function updateNotificationPreference(key, value) {
    setDevicePreferences((current) => ({
      ...current,
      notifications: {
        ...current.notifications,
        [key]: value,
      },
    }));
    setSettingNotice("Notification preference saved on this device.");
  }

  function updateAppearancePreference(key, value) {
    setDevicePreferences((current) => ({
      ...current,
      appearance: {
        ...current.appearance,
        [key]: value,
      },
    }));
    setSettingNotice("Appearance updated.");
  }

  async function handlePasswordReset() {
    if (!user?.email || !onPasswordReset) return;

    setSettingBusy("password");
    setSettingNotice("");

    try {
      await onPasswordReset(user.email);
      setSettingNotice(`Password reset instructions were sent to ${user.email}.`);
    } catch (nextError) {
      setSettingNotice(nextError.message);
    } finally {
      setSettingBusy("");
    }
  }

  async function handleNotificationPermission() {
    if (!("Notification" in window)) {
      setBrowserPermission("unsupported");
      setSettingNotice("Browser notifications are not supported on this device.");
      return;
    }

    setSettingBusy("notifications");
    setSettingNotice("");

    try {
      const permission = await window.Notification.requestPermission();
      setBrowserPermission(permission);
      setSettingNotice(
        permission === "granted"
          ? "Browser notifications are enabled."
          : "Notification permission was not enabled."
      );
    } finally {
      setSettingBusy("");
    }
  }

  function handleTravelBackup() {
    setSettingBusy("backup");
    setSettingNotice("");

    try {
      const exportedAt = new Date().toISOString();
      const backup = {
        schemaVersion: 1,
        exportedAt,
        account: {
          id: user?.id ?? "",
          email: user?.email ?? "",
          displayName,
          bio,
        },
        summary: {
          trips: analytics.trips ?? trips.length,
          cities: analytics.cities ?? 0,
          travelDays: analytics.travelDays ?? 0,
          moments: analytics.moments ?? 0,
          photos: analytics.photos ?? 0,
          places: analytics.places ?? 0,
          distanceKm: analytics.distanceKm ?? 0,
        },
        trips,
        moments: analytics.momentDetails ?? [],
        cities: analytics.cityDetails ?? [],
        places: analytics.placeDetails ?? [],
        stamps: analytics.stamps ?? [],
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `roamie-backup-${exportedAt.slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setDevicePreferences((current) => ({
        ...current,
        lastBackupAt: exportedAt,
      }));
      setSettingNotice("Travel backup downloaded successfully.");
    } catch (nextError) {
      setSettingNotice(nextError.message || "Unable to create the travel backup.");
    } finally {
      setSettingBusy("");
    }
  }

  function resetDevicePreferences() {
    setDevicePreferences({
      notifications: { ...defaultDevicePreferences.notifications },
      appearance: { ...defaultDevicePreferences.appearance },
      lastBackupAt: devicePreferences.lastBackupAt,
    });
    setSettingNotice("Device preferences restored to their defaults.");
  }

  const enabledNotifications = Object.values(devicePreferences.notifications).filter(Boolean).length;
  const settingItems = [
    {
      id: "account",
      label: "Account",
      description: user?.email || "Manage your profile",
      icon: User,
    },
    {
      id: "notifications",
      label: "Notification",
      description: `${enabledNotifications} of 3 reminders enabled`,
      icon: Bell,
    },
    {
      id: "backup",
      label: "Travel Backup",
      description: devicePreferences.lastBackupAt
        ? `Last export ${recapDate(devicePreferences.lastBackupAt)}`
        : "Export your travel archive",
      icon: BookOpen,
    },
    {
      id: "settings",
      label: "App Settings",
      description:
        devicePreferences.appearance.reducedMotion || devicePreferences.appearance.largerText
          ? "Custom appearance"
          : "Default appearance",
      icon: Settings,
    },
  ];

  return (
    <section className="space-y-5">
      <div className="pt-3 text-center">
        <label
          className={cn(
            "action-lift relative mx-auto block size-24 cursor-pointer",
            busy && "pointer-events-none opacity-75"
          )}
          aria-label="Change profile avatar"
        >
          {avatarUrl ? (
            <img src={avatarUrl} alt="" className="size-24 rounded-[34px] object-cover shadow-roamie" />
          ) : (
            <span className="grid size-24 place-items-center rounded-[34px] bg-coral text-white shadow-roamie">
              <User size={42} />
            </span>
          )}
          <span className="absolute -bottom-2 -right-2 grid size-9 place-items-center rounded-full border-4 border-cream bg-orange text-white">
            {busy ? (
              <span className="size-4 animate-spin rounded-full border-2 border-white/45 border-t-white" />
            ) : (
              <ImagePlus size={16} />
            )}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            onChange={handleAvatarChange}
            disabled={busy}
            className="sr-only"
            aria-label="Upload profile avatar"
          />
        </label>
        <h1 className="mt-4 font-display text-[34px] font-bold leading-none text-ink">{displayName}</h1>
        <p className="mt-2 text-sm font-semibold text-ink/56">{bio || user?.email}</p>
      </div>

      {(loadError || error) && (
        <div className="rounded-soft bg-coral/20 px-4 py-3 text-xs font-bold text-route" role="alert">
          {error || loadError}
        </div>
      )}

      {loading ? (
        <div className="rounded-cozy bg-white/75 p-5 text-center text-sm font-bold text-ink/55 shadow-sticker">
          Loading profile...
        </div>
      ) : editing ? (
        <form onSubmit={handleSave} className="space-y-3 rounded-cozy bg-white/78 p-4 shadow-sticker">
          <label className="block">
            <span className="text-xs font-extrabold text-ink/48">Display name</span>
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
              maxLength={80}
              className="mt-2 min-h-12 w-full rounded-2xl bg-cream px-4 text-sm font-bold text-ink outline-none focus:ring-2 focus:ring-orange/40"
            />
          </label>
          <label className="block">
            <span className="text-xs font-extrabold text-ink/48">Bio</span>
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={240}
              className="mt-2 h-24 w-full resize-none rounded-2xl bg-cream px-4 py-3 text-sm font-semibold text-ink outline-none focus:ring-2 focus:ring-orange/40"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-12 rounded-bubble bg-cream font-extrabold text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || displayName.trim().length < 2}
              className="min-h-12 rounded-bubble bg-orange font-extrabold text-white disabled:opacity-50"
            >
              {busy ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="action-lift min-h-12 w-full rounded-bubble bg-orange px-5 font-extrabold text-white shadow-sticker"
        >
          Edit Profile
        </button>
      )}

      <div className="grid grid-cols-2 gap-3">
        <MiniPanel
          title="Cities visited"
          value={analytics.cities}
          icon={MapPin}
          color="bg-mint"
          active={activeStat === "cities"}
          onClick={() => setActiveStat((current) => (current === "cities" ? "" : "cities"))}
        />
        <MiniPanel
          title="Travel days"
          value={analytics.travelDays}
          icon={CalendarDays}
          color="bg-yellow"
          active={activeStat === "days"}
          onClick={() => setActiveStat((current) => (current === "days" ? "" : "days"))}
        />
        <MiniPanel
          title="Moments saved"
          value={analytics.moments}
          icon={Camera}
          color="bg-sky"
          active={activeStat === "moments"}
          onClick={() => setActiveStat((current) => (current === "moments" ? "" : "moments"))}
        />
        <MiniPanel
          title="Stamps collected"
          value={analytics.stamps.length}
          icon={Stamp}
          color="bg-coral/80"
          active={activeStat === "stamps"}
          onClick={() => setActiveStat((current) => (current === "stamps" ? "" : "stamps"))}
        />
      </div>
      {activeStat && (
        <ProfileStatDetail metric={activeStat} analytics={analytics} onClose={() => setActiveStat("")} />
      )}
      <SectionTitle title="Favorite trips" />
      <div className="space-y-3">
        {trips.slice(0, 2).map((trip) => (
          <TripCard key={trip.id} trip={trip} />
        ))}
      </div>
      <div className="rounded-cozy border border-white/80 bg-white/78 p-4 shadow-sticker backdrop-blur-sm">
        {settingItems.map((setting) => {
          const Icon = setting.icon;
          const active = activeSetting === setting.id;

          return (
            <button
              key={setting.id}
              type="button"
              onClick={() => toggleSetting(setting.id)}
              className={cn(
                "action-lift group flex min-h-[66px] w-full items-center gap-3 border-b border-ink/8 px-1 text-left last:border-0",
                active && "text-orange"
              )}
              aria-expanded={active}
              aria-controls={`profile-setting-${setting.id}`}
            >
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-2xl transition-colors",
                  active ? "bg-orange text-white" : "bg-cream text-ink"
                )}
              >
                <Icon size={19} strokeWidth={2.4} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-extrabold text-ink">{setting.label}</span>
                <span className="mt-0.5 block truncate text-[10px] font-semibold text-ink/42">
                  {setting.description}
                </span>
              </span>
              <ChevronRight
                size={18}
                className={cn(
                  "text-ink/35 transition-transform duration-300",
                  active ? "rotate-90 text-orange" : "group-hover:translate-x-0.5"
                )}
              />
            </button>
          );
        })}
      </div>

      {activeSetting === "account" && (
        <ProfileSettingPanel
          id="account"
          title="Account"
          subtitle="Review your Supabase account and security details."
          icon={User}
          notice={settingNotice}
          onClose={() => setActiveSetting("")}
        >
          <div className="space-y-3">
            <div className="rounded-soft border border-white/90 bg-white/75 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-ink/40">
                    Email address
                  </p>
                  <p className="mt-1 truncate text-xs font-extrabold text-ink">{user?.email}</p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-bubble bg-mint/80 px-2.5 py-1 text-[10px] font-extrabold text-ink">
                  <ShieldCheck size={12} />
                  {user?.email_confirmed_at ? "Verified" : "Pending"}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-ink/8 pt-3">
                <div>
                  <p className="text-[10px] font-bold text-ink/40">Member since</p>
                  <p className="mt-1 text-[10px] font-extrabold text-ink">
                    {user?.created_at ? recapDate(user.created_at) : "Unavailable"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-ink/40">Profile</p>
                  <p className="mt-1 text-[10px] font-extrabold text-ink">
                    {profile?.display_name ? "Complete" : "Needs details"}
                  </p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setActiveSetting("");
                }}
                className="action-lift min-h-12 rounded-bubble bg-mint px-3 text-xs font-extrabold text-ink"
              >
                Edit profile
              </button>
              <button
                type="button"
                onClick={handlePasswordReset}
                disabled={settingBusy === "password" || !user?.email || !onPasswordReset}
                className="action-lift min-h-12 rounded-bubble bg-orange px-3 text-xs font-extrabold text-white disabled:opacity-50"
              >
                {settingBusy === "password" ? "Sending..." : "Reset password"}
              </button>
            </div>
          </div>
        </ProfileSettingPanel>
      )}

      {activeSetting === "notifications" && (
        <ProfileSettingPanel
          id="notifications"
          title="Notification"
          subtitle="Choose which travel updates you want to receive."
          icon={Bell}
          notice={settingNotice}
          onClose={() => setActiveSetting("")}
        >
          <div className="space-y-3">
            <div className="flex items-center gap-3 rounded-soft border border-white/90 bg-white/75 p-3 shadow-sm">
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-2xl",
                  browserPermission === "granted" ? "bg-mint" : "bg-yellow"
                )}
              >
                <Bell size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-extrabold text-ink">Browser notifications</span>
                <span className="mt-1 block text-[10px] font-semibold capitalize text-ink/45">
                  Permission: {browserPermission}
                </span>
              </span>
              {browserPermission !== "granted" && browserPermission !== "unsupported" && (
                <button
                  type="button"
                  onClick={handleNotificationPermission}
                  disabled={settingBusy === "notifications"}
                  className="rounded-bubble bg-orange px-3 py-2 text-[10px] font-extrabold text-white disabled:opacity-50"
                >
                  Enable
                </button>
              )}
            </div>
            <SettingSwitch
              label="Trip reminders"
              description="Remind me about upcoming and ongoing trips."
              checked={devicePreferences.notifications.tripReminders}
              onChange={(value) => updateNotificationPreference("tripReminders", value)}
            />
            <SettingSwitch
              label="Weekly recap"
              description="Show a weekly summary of cities, moments and photos."
              checked={devicePreferences.notifications.weeklyRecap}
              onChange={(value) => updateNotificationPreference("weeklyRecap", value)}
            />
            <SettingSwitch
              label="Backup updates"
              description="Notify me after travel exports and sync updates."
              checked={devicePreferences.notifications.backupUpdates}
              onChange={(value) => updateNotificationPreference("backupUpdates", value)}
            />
          </div>
        </ProfileSettingPanel>
      )}

      {activeSetting === "backup" && (
        <ProfileSettingPanel
          id="backup"
          title="Travel Backup"
          subtitle="Download a portable copy of your Supabase travel data."
          icon={BookOpen}
          notice={settingNotice}
          onClose={() => setActiveSetting("")}
        >
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {[
                ["Trips", analytics.trips ?? trips.length],
                ["Moments", analytics.moments ?? 0],
                ["Photos", analytics.photos ?? 0],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/90 bg-white/75 px-2 py-3 text-center shadow-sm"
                >
                  <p className="font-display text-xl font-bold text-ink">{value}</p>
                  <p className="mt-1 text-[10px] font-extrabold text-ink/42">{label}</p>
                </div>
              ))}
            </div>
            <div className="rounded-soft bg-mint/45 p-3">
              <p className="text-xs font-extrabold text-ink">Supabase cloud data</p>
              <p className="mt-1 text-[10px] font-semibold leading-4 text-ink/50">
                The export includes profile details, trips, moments, cities, places and stamp summaries. Photo
                files remain securely stored in Supabase.
              </p>
              <p className="mt-2 text-[10px] font-bold text-ink/45">
                Last export:{" "}
                {devicePreferences.lastBackupAt
                  ? recapDate(devicePreferences.lastBackupAt, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "Not exported yet"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleTravelBackup}
              disabled={settingBusy === "backup"}
              className="action-lift flex min-h-12 w-full items-center justify-center gap-2 rounded-bubble bg-orange px-4 text-xs font-extrabold text-white shadow-sticker disabled:opacity-50"
            >
              <Download size={17} />
              {settingBusy === "backup" ? "Preparing backup..." : "Download JSON backup"}
            </button>
          </div>
        </ProfileSettingPanel>
      )}

      {activeSetting === "settings" && (
        <ProfileSettingPanel
          id="settings"
          title="App Settings"
          subtitle="Adjust how Roamie looks and moves on this device."
          icon={Settings}
          notice={settingNotice}
          onClose={() => setActiveSetting("")}
        >
          <div className="space-y-3">
            <SettingSwitch
              label="Reduce motion"
              description="Disable decorative movement and hover scaling."
              checked={devicePreferences.appearance.reducedMotion}
              onChange={(value) => updateAppearancePreference("reducedMotion", value)}
            />
            <SettingSwitch
              label="Larger interface text"
              description="Increase the base text size for easier reading."
              checked={devicePreferences.appearance.largerText}
              onChange={(value) => updateAppearancePreference("largerText", value)}
            />
            <button
              type="button"
              onClick={resetDevicePreferences}
              className="min-h-11 w-full rounded-bubble border border-ink/10 bg-white/75 px-4 text-xs font-extrabold text-ink"
            >
              Restore default settings
            </button>
          </div>
        </ProfileSettingPanel>
      )}

      <button
        type="button"
        onClick={onSignOut}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-bubble bg-white px-5 font-extrabold text-route shadow-sticker transition-all duration-300 active:scale-95"
      >
        <LogOut size={19} />
        Log Out
      </button>
    </section>
  );
}

function SectionTitle({ title, action, onAction }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-display text-2xl font-bold text-ink">{title}</h2>
      {action && (
        <button
          type="button"
          onClick={onAction}
          className="rounded-bubble bg-white/76 px-3 py-1.5 text-xs font-extrabold text-ink shadow-sm"
        >
          {action}
        </button>
      )}
    </div>
  );
}

function StatusPanel({ message, action, onAction, tone = "default" }) {
  return (
    <div
      className={cn(
        "rounded-cozy p-5 text-center text-sm font-bold shadow-sticker",
        tone === "error" ? "bg-coral/20 text-route" : "bg-white/75 text-ink/60"
      )}
      role={tone === "error" ? "alert" : "status"}
    >
      <p>{message}</p>
      {action && (
        <button
          type="button"
          onClick={onAction}
          className="mt-3 rounded-bubble bg-orange px-4 py-2 text-xs font-extrabold text-white"
        >
          {action}
        </button>
      )}
    </div>
  );
}

function MiniPanel({ title, value, icon: Icon, color, active = false, onClick }) {
  const Component = onClick ? "button" : "div";

  return (
    <Component
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "rounded-soft border p-4 text-left shadow-sticker transition-all duration-300",
        onClick && "action-lift group",
        active ? "border-orange bg-yellow/45 ring-4 ring-orange/12" : "border-white/75 bg-white/82"
      )}
      aria-expanded={onClick ? active : undefined}
    >
      <div className={cn("grid size-10 place-items-center rounded-2xl text-ink", color)}>
        <Icon size={20} strokeWidth={2.4} />
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold leading-4 text-ink/48">{title}</p>
        {onClick && (
          <ChevronRight
            size={16}
            className={cn(
              "text-ink/30 transition-transform duration-300",
              active ? "rotate-90 text-orange" : "group-hover:translate-x-0.5"
            )}
          />
        )}
      </div>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{value}</p>
    </Component>
  );
}

function StatPill({ value, label }) {
  return (
    <div className="rounded-[24px] bg-white/82 px-2 py-3 text-center shadow-sm">
      <p className="font-display text-xl font-bold leading-none text-ink">{value}</p>
      <p className="mt-1 text-[10px] font-extrabold leading-tight text-ink/48">{label}</p>
    </div>
  );
}

function TextInput({ label, value, icon: Icon, onChange, type = "text", placeholder, min }) {
  return (
    <label className="block rounded-soft bg-cream/86 p-4 shadow-sm">
      <span className="flex items-center gap-2 text-xs font-extrabold text-ink/46">
        <Icon size={15} />
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={onChange}
        readOnly={!onChange}
        placeholder={placeholder}
        min={min}
        className="mt-2 w-full bg-transparent text-sm font-extrabold text-ink outline-none"
      />
    </label>
  );
}

function EmptyState({ onCreate }) {
  return (
    <div className="rounded-cozy bg-white/78 p-5 text-center shadow-sticker">
      <TravelIllustration variant="suitcase" className="max-w-[220px]" />
      <h3 className="mt-5 font-display text-2xl font-bold text-ink">No trips yet.</h3>
      <p className="mt-2 text-sm font-semibold text-ink/58">Let's start your first little journey!</p>
      <button
        type="button"
        onClick={onCreate}
        className="action-lift mt-5 rounded-bubble bg-orange px-5 py-3 text-sm font-extrabold text-white shadow-sticker transition-all duration-300 active:scale-95"
      >
        Create Trip
      </button>
    </div>
  );
}

export default App;
