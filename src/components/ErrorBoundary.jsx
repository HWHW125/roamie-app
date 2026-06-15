import { Component } from "react";

export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("ROAMIE crashed", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="soft-bg grid min-h-screen place-items-center p-6 text-ink">
          <section className="w-full max-w-md rounded-cozy bg-white/85 p-6 text-center shadow-roamie">
            <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-orange">ROAMIE</p>
            <h1 className="mt-2 font-display text-3xl font-bold">This journey hit a dead end.</h1>
            <p className="mt-3 text-sm font-semibold leading-5 text-ink/60">
              Reload the app to try again. Your saved Supabase data is not affected.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-12 w-full rounded-bubble bg-orange px-5 font-extrabold text-white"
            >
              Reload App
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
