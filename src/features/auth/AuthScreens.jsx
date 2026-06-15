import { Backpack, ChevronRight, Eye, EyeOff, LockKeyhole, Mail, MapPin, Sparkles, User } from "lucide-react";
import { useState } from "react";
import { TopBar } from "../../components/ui/TopBar.jsx";
import { cn } from "../../lib/classNames.js";

function AuthField({ label, icon: Icon, type = "text", value, onChange, placeholder, autoComplete, error }) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";

  return (
    <label className="block">
      <span className="mb-2 block text-xs font-extrabold text-ink/58">{label}</span>
      <span
        className={cn(
          "flex min-h-[56px] items-center gap-3 rounded-soft border bg-white/86 px-4 shadow-sm transition-colors",
          error ? "border-coral" : "border-white/80 focus-within:border-orange"
        )}
      >
        <Icon size={19} className="shrink-0 text-orange" strokeWidth={2.4} />
        <input
          type={isPassword && showPassword ? "text" : type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="min-w-0 flex-1 bg-transparent text-sm font-bold text-ink outline-none placeholder:font-semibold placeholder:text-ink/30"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            className="grid size-9 shrink-0 place-items-center rounded-full text-ink/45 transition-colors hover:bg-mint/45 hover:text-ink"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </span>
      {error && <span className="mt-1.5 block px-2 text-[11px] font-bold text-route">{error}</span>}
    </label>
  );
}

function AuthMessage({ children, tone = "error" }) {
  if (!children) return null;

  return (
    <div
      className={cn(
        "rounded-2xl px-4 py-3 text-xs font-bold leading-5",
        tone === "error" ? "bg-coral/20 text-route" : "bg-mint/55 text-ink"
      )}
      role={tone === "error" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}

export function LoginScreen({
  onBack,
  onRegister,
  onSuccess,
  onForgotPassword,
  busy = false,
  errorMessage,
  notice,
  configurationMessage,
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};

    if (!/^\S+@\S+\.\S+$/.test(email)) nextErrors.email = "Enter a valid email address.";
    if (password.length < 6) nextErrors.password = "Password must be at least 6 characters.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) onSuccess({ email, password, remember });
  }

  function handleForgotPassword() {
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setErrors((current) => ({ ...current, email: "Enter your email first." }));
      return;
    }

    onForgotPassword(email);
  }

  return (
    <section className="flex min-h-full flex-col py-2">
      <TopBar title="Welcome Back" onBack={onBack} />
      <div className="mt-4 text-center">
        <div className="mx-auto grid size-20 place-items-center rounded-[28px] bg-orange text-white shadow-roamie animate-softPop">
          <MapPin size={36} fill="currentColor" />
        </div>
        <h1 className="mt-5 font-display text-[36px] font-bold leading-none text-ink">Roam back in.</h1>
        <p className="mx-auto mt-3 max-w-[280px] text-sm font-semibold leading-5 text-ink/58">
          Your little travel memories are waiting right where you left them.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-7 space-y-4 rounded-cozy bg-white/58 p-4 shadow-sticker"
      >
        <AuthMessage tone="notice">{configurationMessage || notice}</AuthMessage>
        <AuthMessage>{errorMessage}</AuthMessage>
        <AuthField
          label="Email"
          icon={Mail}
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setErrors((current) => ({ ...current, email: undefined }));
          }}
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email}
        />
        <AuthField
          label="Password"
          icon={LockKeyhole}
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setErrors((current) => ({ ...current, password: undefined }));
          }}
          placeholder="At least 6 characters"
          autoComplete="current-password"
          error={errors.password}
        />

        <div className="flex items-center justify-between gap-3 px-1">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-ink/60">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="size-4 accent-orange"
            />
            Remember me
          </label>
          <button
            type="button"
            onClick={handleForgotPassword}
            disabled={busy}
            className="text-xs font-extrabold text-orange disabled:opacity-50"
          >
            Forgot password?
          </button>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="action-lift flex min-h-[56px] w-full items-center justify-center gap-2 rounded-bubble bg-orange px-6 text-base font-extrabold text-white shadow-roamie transition-all duration-300 active:scale-95 disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? "Logging in..." : "Log In"}
          <ChevronRight size={20} />
        </button>
      </form>

      <p className="mt-auto pt-6 text-center text-sm font-bold text-ink/55">
        New to Roamie?{" "}
        <button type="button" onClick={onRegister} className="font-extrabold text-orange">
          Create an account
        </button>
      </p>
    </section>
  );
}

export function RegisterScreen({
  onBack,
  onLogin,
  onSuccess,
  busy = false,
  errorMessage,
  configurationMessage,
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState({});

  function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};

    if (name.trim().length < 2) nextErrors.name = "Tell us what we should call you.";
    if (!/^\S+@\S+\.\S+$/.test(email)) nextErrors.email = "Enter a valid email address.";
    if (password.length < 6) nextErrors.password = "Password must be at least 6 characters.";
    if (confirmPassword !== password) nextErrors.confirmPassword = "Passwords do not match.";
    if (!accepted) nextErrors.accepted = "Please accept the terms to continue.";

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length === 0) onSuccess({ name: name.trim(), email, password });
  }

  return (
    <section className="flex min-h-full flex-col py-2">
      <TopBar title="Create Account" onBack={onBack} />
      <div className="mt-3 text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-[24px] bg-mint text-ink shadow-sticker">
          <Backpack size={30} />
        </div>
        <h1 className="mt-4 font-display text-[34px] font-bold leading-none text-ink">
          Start your memory map.
        </h1>
        <p className="mx-auto mt-2 max-w-[290px] text-sm font-semibold leading-5 text-ink/58">
          One account for every tiny street, big view, and favorite detour.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-5 space-y-3 rounded-cozy bg-white/58 p-4 shadow-sticker"
      >
        <AuthMessage tone="notice">{configurationMessage}</AuthMessage>
        <AuthMessage>{errorMessage}</AuthMessage>
        <AuthField
          label="Display Name"
          icon={User}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setErrors((current) => ({ ...current, name: undefined }));
          }}
          placeholder="Mina Roams"
          autoComplete="name"
          error={errors.name}
        />
        <AuthField
          label="Email"
          icon={Mail}
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setErrors((current) => ({ ...current, email: undefined }));
          }}
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email}
        />
        <div className="grid grid-cols-2 gap-3">
          <AuthField
            label="Password"
            icon={LockKeyhole}
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
            placeholder="6+ characters"
            autoComplete="new-password"
            error={errors.password}
          />
          <AuthField
            label="Confirm"
            icon={LockKeyhole}
            type="password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setErrors((current) => ({ ...current, confirmPassword: undefined }));
            }}
            placeholder="Repeat it"
            autoComplete="new-password"
            error={errors.confirmPassword}
          />
        </div>

        <label className="flex cursor-pointer items-start gap-2 px-1 pt-1 text-xs font-bold leading-4 text-ink/58">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(event) => {
              setAccepted(event.target.checked);
              setErrors((current) => ({ ...current, accepted: undefined }));
            }}
            className="mt-0.5 size-4 shrink-0 accent-orange"
          />
          <span>I agree to Roamie's Terms and Privacy Policy.</span>
        </label>
        {errors.accepted && <p className="px-2 text-[11px] font-bold text-route">{errors.accepted}</p>}

        <button
          type="submit"
          disabled={busy}
          className="action-lift flex min-h-[56px] w-full items-center justify-center gap-2 rounded-bubble bg-orange px-6 text-base font-extrabold text-white shadow-roamie transition-all duration-300 active:scale-95 disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? "Creating account..." : "Create My Account"}
          <Sparkles size={19} />
        </button>
      </form>

      <p className="mt-auto pt-5 text-center text-sm font-bold text-ink/55">
        Already have an account?{" "}
        <button type="button" onClick={onLogin} className="font-extrabold text-orange">
          Log in
        </button>
      </p>
    </section>
  );
}
