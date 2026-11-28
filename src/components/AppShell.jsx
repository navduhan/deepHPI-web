import { useEffect, useRef } from "react";
import { manuscriptCitation, navigationItems } from "../content/siteContent";
import { withBasePath } from "../lib/base-path";

function isActive(currentPath, href) {
  return currentPath === href || (href !== "/" && currentPath.startsWith(`${href}/`));
}

function DeepHpiLogoMark({ className = "h-8 w-auto" }) {
  return (
    <svg
      viewBox="0 0 120 76"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <line x1="31" y1="11" x2="55" y2="25" stroke="#4582ec" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="11" y1="33" x2="41" y2="43" stroke="#3b78e7" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="17" y1="65" x2="41" y2="43" stroke="#3b78e7" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="41" y1="43" x2="47" y2="65" stroke="#8b7cc8" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="47" y1="65" x2="68" y2="56" stroke="#8b7cc8" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="55" y1="25" x2="68" y2="56" stroke="#8b7cc8" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="68" y1="56" x2="84" y2="25" stroke="#d97a66" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="68" y1="56" x2="92" y2="65" stroke="#d97a66" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="84" y1="25" x2="109" y2="11" stroke="#e06363" strokeWidth="3.4" strokeLinecap="round" />
      <line x1="84" y1="25" x2="110" y2="33" stroke="#e06363" strokeWidth="3.4" strokeLinecap="round" />

      <circle cx="31" cy="11" r="6.8" fill="#1255cc" />
      <circle cx="11" cy="33" r="6.8" fill="#1255cc" />
      <circle cx="17" cy="65" r="4.8" fill="#1255cc" />

      <circle cx="55" cy="25" r="6.8" fill="#341b75" />
      <circle cx="41" cy="43" r="9.6" fill="#341b75" />
      <circle cx="47" cy="65" r="6.8" fill="#341b75" />

      <circle cx="68" cy="56" r="9.6" fill="#c80808" />
      <circle cx="84" cy="25" r="7" fill="#c80808" />

      <circle cx="109" cy="11" r="4.8" fill="#fcae38" />
      <circle cx="110" cy="33" r="4.8" fill="#fcae38" />
      <circle cx="92" cy="65" r="7" fill="#fcae38" />
    </svg>
  );
}

export function RouteLink({ href, navigate, className = "", onClick: extraOnClick, children, ...rest }) {
  const handleClick = (event) => {
    if (extraOnClick) {
      extraOnClick(event);
    }
    if (!event.defaultPrevented && href.startsWith("/")) {
      event.preventDefault();
      navigate(href);
    }
  };

  return (
    <a href={withBasePath(href)} onClick={handleClick} className={className} {...rest}>
      {children}
    </a>
  );
}

export function AppShell({ currentPath, navigate, children }) {
  const headerRef = useRef(null);
  const innerRef = useRef(null);
  const menuRef = useRef(null);
  const lastCollapsedWidth = useRef(0);

  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const menu = menuRef.current;
    if (!header || !inner || !menu) return undefined;

    const supportsPopover =
      typeof HTMLElement !== "undefined" && Object.hasOwn(HTMLElement.prototype, "popover");
    if (!supportsPopover) {
      menu.setAttribute("data-fallback-mode", "true");
    }

    const syncLayout = (isResizeNotification = false) => {
      if (typeof window !== "undefined" && window.getComputedStyle(header).position !== "sticky") {
        return;
      }

      const currentlyWide = header.classList.contains("is-wide");
      const currentWidth = header.clientWidth;

      if (isResizeNotification && !currentlyWide && currentWidth < lastCollapsedWidth.current) {
        lastCollapsedWidth.current = currentWidth;
        return;
      }

      const wasOpen =
        (supportsPopover && menu.matches(":popover-open")) ||
        menu.getAttribute("data-fallback-open") === "true";

      header.classList.add("is-measuring", "is-wide");
      menu.removeAttribute("popover");

      const fits = inner.scrollWidth <= inner.clientWidth + 1;
      if (fits) {
        header.classList.add("is-wide");
        lastCollapsedWidth.current = 0;
        menu.removeAttribute("data-fallback-open");
      } else {
        header.classList.remove("is-wide");
        lastCollapsedWidth.current = currentWidth;
        menu.setAttribute("popover", "auto");
        if (wasOpen) {
          if (supportsPopover && typeof menu.showPopover === "function") {
            try {
              menu.showPopover();
            } catch {
              // Ignore when detached
            }
          } else {
            menu.setAttribute("data-fallback-open", "true");
          }
        }
      }

      requestAnimationFrame(() => {
        header.classList.remove("is-measuring");
      });
    };

    syncLayout(false);
    const onLoad = () => syncLayout(false);
    window.addEventListener("load", onLoad);
    document.fonts?.ready?.then(() => syncLayout(false)).catch(() => {});

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => syncLayout(true));
    observer?.observe(header);

    return () => {
      window.removeEventListener("load", onLoad);
      observer?.disconnect();
    };
  }, []);

  const handleMenuButtonClick = () => {
    const menu = menuRef.current;
    if (!menu) return;
    const supportsPopover =
      typeof HTMLElement !== "undefined" && Object.hasOwn(HTMLElement.prototype, "popover");
    if (!supportsPopover) {
      const next = menu.getAttribute("data-fallback-open") === "true" ? "false" : "true";
      menu.setAttribute("data-fallback-open", next);
    }
  };

  const closeMobileMenu = () => {
    const header = headerRef.current;
    const menu = menuRef.current;
    if (!header || !menu || header.classList.contains("is-wide")) return;
    if (typeof menu.hidePopover === "function") {
      try {
        menu.hidePopover();
      } catch {
        // Ignore when already closed
      }
    }
    menu.removeAttribute("data-fallback-open");
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header ref={headerRef} className="site-header is-wide">
        <div
          ref={innerRef}
          className="header-inner mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-5 px-4 sm:px-6"
        >
          {/* Left: Official deepHPI Network Mark + Wordmark + Divider Tagline */}
          <div className="flex items-center gap-3">
            <RouteLink href="/" navigate={navigate} className="flex items-center gap-2.5">
              <DeepHpiLogoMark className="h-8 w-auto shrink-0" />
              <span className="font-display text-xl font-extrabold tracking-tight text-[#0d3b66]">
                deep<span className="text-[var(--brand)]">HPI</span>
              </span>
            </RouteLink>
            <span
              className="hidden h-7 w-[1.5px] bg-[#1e4e79]/40 xl:inline-block"
              aria-hidden="true"
            />
            <span className="hidden text-[11.5px] leading-[1.28] text-[#1e4e79] xl:inline-block">
              Deep learning framework to predict
              <br />
              Host–Pathogen interactions
            </span>
          </div>

          {/* Center/Right: Single Semantic Navigation Tree + KAABiL Lab Logo */}
          <div className="flex items-center gap-4">
            <nav className="site-nav flex items-center" aria-label="Primary">
              <button
                className="menu-button btn-outline !min-h-0 !px-3 !py-1.5 !text-xs"
                type="button"
                popoverTarget="hpi-site-menu"
                popoverTargetAction="toggle"
                aria-controls="hpi-site-menu"
                onClick={handleMenuButtonClick}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <path d="M2 4h12M2 8h12M2 12h12" />
                </svg>
                <span>Menu</span>
              </button>

              <ul id="hpi-site-menu" ref={menuRef} className="site-menu">
                {navigationItems.map((item) => {
                  const active = isActive(currentPath, item.href);
                  return (
                    <li key={item.href}>
                      <RouteLink
                        href={item.href}
                        navigate={navigate}
                        onClick={closeMobileMenu}
                        aria-current={active ? "page" : undefined}
                        className="hpi-nav-link"
                      >
                        {item.label}
                      </RouteLink>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <span className="hidden h-6 w-px bg-[var(--line)] sm:inline-block" aria-hidden="true" />

            <a
              href="https://kaabil.net"
              target="_blank"
              rel="noreferrer"
              title="KAABiL — Kaundal Artificial Intelligence & Advanced Bioinformatics Lab"
              className="hidden shrink-0 items-center sm:inline-flex"
            >
              <img
                src={withBasePath("/assets/lab_logo_red.png")}
                alt="KAABiL Lab"
                className="h-7 w-auto object-contain"
              />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>

      <footer className="mt-14 border-t border-[var(--line)] bg-[var(--subtle)]">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-4 px-4 py-7 sm:px-6 lg:flex-row lg:items-center">
          <div className="space-y-1 text-xs text-[var(--muted)]">
            <p className="font-semibold text-[var(--ink)]">
              deepHPI — Kaundal Artificial Intelligence &amp; Advanced Bioinformatics Lab (KAABiL), Utah State University
            </p>
            <p>
              Department of Plants, Soils &amp; Climate · Published in{" "}
              <a
                href={manuscriptCitation.doiUrl}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[var(--brand)] underline underline-offset-2"
              >
                Briefings in Bioinformatics (2022; 23(3):bbac125)
              </a>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <a href="https://kaabil.net" target="_blank" rel="noreferrer">
              <img
                src={withBasePath("/assets/lab_logo_red.png")}
                alt="KAABiL — Kaundal Bioinformatics Laboratory"
                className="h-7 w-auto object-contain"
              />
            </a>
            <a href="https://www.usu.edu" target="_blank" rel="noreferrer">
              <img
                src={withBasePath("/assets/usu-logo.png")}
                alt="Utah State University"
                className="h-8 w-auto object-contain"
              />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
