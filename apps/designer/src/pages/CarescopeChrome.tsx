import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";

function MenuChevron() {
  return (
    <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
      <path
        d="M2.2 4.3 6 8.1l3.8-3.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CarescopeWordmark({ to = "/carescope" }: { to?: string }) {
  return (
    <Link to={to} className="cs-wordmark" aria-label="CareScope home">
      <img src="/carescope-mark.png" width={86} height={97} alt="" />
      <span>CareScope</span>
    </Link>
  );
}

export function CarescopeHeader() {
  const productsMenuId = useId();
  const navRef = useRef<HTMLElement>(null);
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
    setMenuOpen(false);
  }, [pathname, hash]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!navRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="cs-header">
      <div className="cs-header-bar">
        <CarescopeWordmark />
        <button
          type="button"
          className="cs-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="cs-primary-nav"
          onClick={() => setMenuOpen((current) => !current)}
        >
          Menu
        </button>
        <nav
          id="cs-primary-nav"
          className={`cs-nav${menuOpen ? " is-open" : ""}`}
          aria-label="Primary"
          ref={navRef}
        >
          <div className={`cs-products${open ? " is-open" : ""}`}>
            <button
              type="button"
              className="cs-products-btn"
              aria-expanded={open}
              aria-haspopup="menu"
              aria-controls={productsMenuId}
              onClick={() => setOpen((current) => !current)}
            >
              Our Products
              <MenuChevron />
            </button>
            {open ? (
              <div className="cs-product-menu" id={productsMenuId} role="menu">
                <Link role="menuitem" to="/carescope/id">
                  CareScope ID
                </Link>
                <Link role="menuitem" to="/">
                  Sequence
                </Link>
              </div>
            ) : null}
          </div>
          <a href="/carescope#about">About</a>
          <a href="/carescope#resources">Resources</a>
          <a href="/carescope#contact" className="cs-contact">
            Contact Us
          </a>
        </nav>
      </div>
    </header>
  );
}

export function CarescopeFooter() {
  return (
    <footer className="cs-footer">
      <CarescopeWordmark />
      <p>Building Better Healthcare for Everyone.</p>
    </footer>
  );
}

export function useCarescopeTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);
}

export function useHashScroll() {
  const { hash, pathname } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const id = hash.slice(1);
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [hash, pathname]);
}
