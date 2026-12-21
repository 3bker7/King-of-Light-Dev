// V3.1034 — Instinct defect (2026-12-19, phone 390x844, twice):
// «فتح صندوق الماس» opened a completely empty green screen. The store
// is a React.lazy panel behind Suspense with no error boundary
// anywhere, so a failed chunk import (stale tab after a deploy) or a
// render throw unmounted the whole app and left only the green body
// background — no content, no return path. This boundary keeps the
// kingdom alive behind a short plain-Arabic card with a clear
// «رجوع» button; closing it returns to the kingdom exactly as the
// panel's own close does. Wording stays under the 12-word law.
import { Component, type ReactNode } from 'react';

interface PanelErrorBoundaryProps {
  /** Return path: closes the panel, back to the kingdom. */
  onClose: () => void;
  children: ReactNode;
}

interface PanelErrorBoundaryState {
  failed: boolean;
}

export class PanelErrorBoundary extends Component<
  PanelErrorBoundaryProps,
  PanelErrorBoundaryState
> {
  state: PanelErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): PanelErrorBoundaryState {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/50"
        dir="rtl"
      >
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="صندوق الماس قافل دلوقتي، ارجع تاني"
          className="w-full max-w-[360px] rounded-2xl bg-[#FBF3DF] border-2 border-[#C9962E] shadow-2xl px-5 py-4 text-center space-y-3"
        >
          <p className="text-sm font-extrabold text-[#2B2118]">
            صندوق الماس قافل دلوقتي، ارجع تاني
          </p>
          <button
            type="button"
            onClick={this.props.onClose}
            className="min-h-11 px-4 py-2 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-sm font-extrabold transition-colors"
          >
            رجوع
          </button>
        </div>
      </div>
    );
  }
}
