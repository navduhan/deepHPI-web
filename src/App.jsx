import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "./components/AppShell";
import { BASE_PATH } from "./lib/base-path";
import {
  AboutPage,
  CovidPage,
  DatasetsPage,
  HelpPage,
  HomePage,
  NetworkPage,
  NotFoundPage,
  ResultsPage,
  SubmitPage,
} from "./pages";

function normalizePath(pathname) {
  if (!pathname) return "/";
  const clean = pathname.split("?")[0] || "/";
  const normalized = clean.endsWith("/") && clean !== "/" ? clean.slice(0, -1) : clean;
  return normalized || "/";
}

function matchRoute(pathname, search = "") {
  const path = normalizePath(pathname);
  const query = new URLSearchParams(search);

  if (path === "/") return { page: "home", params: {} };
  if (path === "/submit") {
    return {
      page: "submit",
      params: { model: query.get("model"), demo: query.get("demo") === "1" },
    };
  }
  if (path === "/about") return { page: "about", params: {} };
  if (path === "/datasets") return { page: "datasets", params: {} };
  if (path === "/help") return { page: "help", params: {} };
  if (path === "/human-covid-ppi") return { page: "covid", params: {} };

  const covidNetworkMatch = path.match(/^\/human-covid-ppi\/([^/]+)$/);
  if (covidNetworkMatch) {
    return { page: "covid-network", params: { protein: decodeURIComponent(covidNetworkMatch[1]) } };
  }

  const resultsMatch = path.match(/^\/results\/([^/]+)$/);
  if (resultsMatch) {
    return { page: "results", params: { jobId: resultsMatch[1] } };
  }

  const networkMatch = path.match(/^\/network\/([^/]+)$/);
  if (networkMatch) {
    return { page: "network", params: { jobId: networkMatch[1] } };
  }

  return { page: "not-found", params: {} };
}

export default function App() {
  const basePath = BASE_PATH;
  const readLocation = useCallback(() => {
    const rawPath = window.location.pathname;
    const stripped =
      basePath && rawPath.startsWith(basePath)
        ? rawPath.slice(basePath.length) || "/"
        : rawPath;
    return {
      pathname: normalizePath(stripped),
      search: window.location.search || "",
    };
  }, [basePath]);

  const [loc, setLoc] = useState({ pathname: "/", search: "" });

  useEffect(() => {
    setLoc(readLocation());
    const onPopState = () => setLoc(readLocation());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [readLocation]);

  const navigate = useCallback(
    (target) => {
      const [rawTargetPath, rawQuery = ""] = String(target).split("?");
      const nextPath = normalizePath(rawTargetPath);
      const nextSearch = rawQuery ? `?${rawQuery}` : "";
      if (nextPath === loc.pathname && nextSearch === loc.search) return;

      const destination =
        nextPath === "/" && basePath
          ? `${basePath}${nextSearch}`
          : `${basePath}${nextPath}${nextSearch}`;
      window.history.pushState({}, "", destination);
      setLoc({ pathname: nextPath, search: nextSearch });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [basePath, loc.pathname, loc.search],
  );

  const route = useMemo(() => matchRoute(loc.pathname, loc.search), [loc.pathname, loc.search]);

  let page = <NotFoundPage navigate={navigate} />;
  if (route.page === "home") {
    page = <HomePage navigate={navigate} />;
  } else if (route.page === "submit") {
    page = (
      <SubmitPage
        navigate={navigate}
        initialModel={route.params.model}
        initialDemo={route.params.demo}
      />
    );
  } else if (route.page === "about") {
    page = <AboutPage navigate={navigate} />;
  } else if (route.page === "datasets") {
    page = <DatasetsPage navigate={navigate} />;
  } else if (route.page === "help") {
    page = <HelpPage navigate={navigate} />;
  } else if (route.page === "covid") {
    page = <CovidPage navigate={navigate} />;
  } else if (route.page === "covid-network") {
    page = <CovidPage protein={route.params.protein} navigate={navigate} />;
  } else if (route.page === "results") {
    page = <ResultsPage jobId={route.params.jobId} navigate={navigate} />;
  } else if (route.page === "network") {
    page = <NetworkPage jobId={route.params.jobId} navigate={navigate} />;
  }

  return (
    <AppShell currentPath={loc.pathname} navigate={navigate}>
      {page}
    </AppShell>
  );
}
