/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { HomeView } from "./components/HomeView";
import { HowItWorksView } from "./components/HowItWorksView";
import { EcosystemView } from "./components/EcosystemView";
import { ReleasesView } from "./components/ReleasesView";
import { GetStartedView } from "./components/GetStartedView";
import { ExamplesView } from "./components/ExamplesView";
import { ContactView } from "./components/ContactView";
import { routes, updatePageHead } from "./siteMetadata";

function getRoute(path: string) {
  const normalized = path.replace(/\/$/, "") || "/";
  return routes.find((route) => route === normalized) || "/";
}

export default function App({ initialPath = typeof window === "undefined" ? "/" : window.location.pathname }: { initialPath?: string }) {
  const [currentPath, setCurrentPath] = useState(() => getRoute(initialPath));
  const currentView = currentPath === "/" ? "home" : currentPath.slice(1);

  // Handle route simulation from anchor hash changes if any, or standard navigation
  const handleNavigate = (view: string) => {
    const path = getRoute(view === "home" ? "/" : "/" + view);
    if (path !== currentPath) window.history.pushState(null, "", path);
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  useEffect(() => {
    const syncRoute = () => {
      const url = new URL(window.location.href);
      const legacy = getRoute("/" + url.hash.slice(1));
      if (url.pathname === "/" && legacy !== "/") {
        window.history.replaceState(null, "", legacy + url.search);
        setCurrentPath(legacy);
      } else {
        setCurrentPath(getRoute(url.pathname));
      }
    };
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    syncRoute();
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, []);
  useEffect(() => updatePageHead(currentPath), [currentPath]);

  return (
    <div id="tigrbl-com-root" className="min-h-screen bg-[#0A0A0B] text-slate-200 font-sans antialiased flex flex-col justify-between selection:bg-orange-600/30 selection:text-orange-300">
      {/* Global Responsive Navigation Header */}
      <Header currentView={currentView} onNavigate={handleNavigate} />

      {/* Main View Swapper */}
      <main className="flex-grow">
        {currentView === "home" && <HomeView onNavigate={handleNavigate} />}
        {currentView === "how-it-works" && <HowItWorksView />}
        {currentView === "ecosystem" && <EcosystemView />}
        {currentView === "releases" && <ReleasesView />}
        {currentView === "examples" && <ExamplesView />}
        {currentView === "get-started" && <GetStartedView />}
        {currentView === "contact" && <ContactView />}
      </main>

      {/* Standardized Verified Footer */}
      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
