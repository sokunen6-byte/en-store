import React from "react";

/**
 * Catches unexpected render/effect/chunk-load failures so the app never
 * ends up as a silent blank page.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("EnStore UI error:", error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const message =
      (this.state.error && this.state.error.message) || "Unexpected error";

    return (
      <div
        role="alert"
        className="container-page flex min-h-screen flex-col items-center justify-center gap-4 py-16 text-center"
      >
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-(--accent-highlight)">
          EnStore
        </p>
        <h1 className="text-2xl font-bold text-(--text-primary)">
          Something went wrong
        </h1>
        <p className="max-w-md text-sm text-(--text-secondary)">
          The page could not be displayed. Reload to try again.
        </p>
        <p className="max-w-md break-words text-xs text-(--text-muted)">
          {message}
        </p>
        <button
          type="button"
          onClick={this.handleReload}
          className="mt-2 inline-flex items-center justify-center rounded-full bg-(--accent-cta) px-5 py-2.5 text-sm font-bold text-(--accent-cta-text) transition-colors hover:bg-(--accent-cta-hover)"
        >
          Reload page
        </button>
      </div>
    );
  }
}
