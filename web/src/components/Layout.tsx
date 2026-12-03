import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";

import { api, type Health } from "../api";

const BANNER_KEY = "insightflow:demo-banner-dismissed";

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="brand-gradient grid size-8 place-items-center rounded-lg text-sm font-extrabold text-white shadow-sm">IF</span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold tracking-tight">InsightFlow</span>
        <span className="block text-[9px] font-semibold tracking-[0.22em] text-ink-faint">DATA INTELLIGENCE</span>
      </span>
    </span>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [health, setHealth] = useState<Health | null>(null);
  const [banner, setBanner] = useState(() => localStorage.getItem(BANNER_KEY) !== "1");

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
  }, []);

  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-1.5 text-sm font-medium transition ${isActive ? "bg-brand/10 text-brand" : "text-ink-soft hover:text-ink"}`;

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-rule bg-card/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Link to="/" aria-label="InsightFlow home">
            <Logo />
          </Link>
          <nav aria-label="Primary" className="flex gap-1">
            <NavLink to="/" end className={link}>
              Overview
            </NavLink>
            <NavLink to="/datasets" className={link}>
              Datasets
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            {health && (
              <span
                className="hidden items-center gap-1.5 rounded-full border border-rule px-2.5 py-1 text-xs text-ink-soft sm:inline-flex"
                title={health.llm_configured ? "An LLM provider adds narrative to calculated answers" : "Assistant answers are calculated directly with pandas; no LLM is configured"}
              >
                <span className={`size-1.5 rounded-full ${health.database === "ok" ? "bg-emerald-500" : "bg-amber-500"}`} aria-hidden="true" />
                API {health.version} · {health.llm_configured ? "LLM on" : "calculations-only"}
              </span>
            )}
            <a className="text-ink-soft hover:text-ink" href="/docs">
              API docs
            </a>
            <a className="text-ink-soft hover:text-ink" href="https://github.com/smartytinker/Insightflow" rel="noreferrer" target="_blank">
              Source
            </a>
          </div>
        </div>
        {banner && (
          <div className="border-t border-amber-200/70 bg-amber-50 text-amber-950">
            <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 py-2 text-xs sm:px-6">
              <p className="flex-1">
                <strong>Public demo.</strong> Anything you upload is visible to other visitors and the demo resets daily to two
                synthetic sample datasets. Please don’t upload personal or confidential data. Uploads are limited to 4&nbsp;MB.
              </p>
              <button
                type="button"
                className="rounded px-1.5 font-semibold hover:bg-amber-100"
                onClick={() => {
                  localStorage.setItem(BANNER_KEY, "1");
                  setBanner(false);
                }}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
      <footer className="border-t border-rule bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-4 py-4 text-xs text-ink-faint sm:px-6">
          <span>InsightFlow · FastAPI, pandas, scikit-learn and PostgreSQL</span>
          <span>
            Built by{" "}
            <a className="font-medium text-ink-soft hover:text-ink" href="https://smartytinker.online" rel="noreferrer">
              smartytinker
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}
