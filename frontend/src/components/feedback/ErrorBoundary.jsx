import { Component } from "react";
import ErrorState from "./ErrorState";

// Catches crashes while drawing the page, so users see a message instead of a blank screen
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("UI error:", error, info.componentStack);
  }

  /* ------------------------------- Handlers ------------------------------ */

  // Soft reset — try to re-render the children again without a full reload.
  // Useful if the crash was transient (e.g., a stale prop during a fast update).
  resetError = () => {
    this.setState({ error: null });
  };

  // Hard reset — full page reload. Kept for cases where the app is truly stuck.
  reload = () => {
    window.location.reload();
  };

  /* -------------------------------- Render ------------------------------- */

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <ErrorState
        title="This page hit a problem"
        message="Something unexpected broke. You can try again, or reload the page if the problem persists."
        onRetry={this.reload}
        onReset={this.resetError}
      />
    );
  }
}