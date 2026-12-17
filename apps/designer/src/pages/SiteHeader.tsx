import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ModuleGlyph, type ModuleSlug } from "../sequenceModules";
import { MARKETING_MODULES } from "./marketingModules";
import { SUPPORT } from "./pricingQuote";

type MenuId = "products" | "services";

function MenuChevron() {
  return (
    <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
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

export function SiteHeader() {
  const productsMenuId = useId();
  const servicesMenuId = useId();
  const navRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState<MenuId | null>(null);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      if (!navRef.current?.contains(event.target as Node)) setOpen(null);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function openPlan() {
    const event = new CustomEvent("carescope-build-plan", { cancelable: true });
    if (!window.dispatchEvent(event)) return;
    navigate("/pricing", { state: { buildPlan: true } });
  }

  function toggle(menu: MenuId) {
    setOpen((current) => (current === menu ? null : menu));
  }

  return (
    <header className="lp-nav">
      <div className="lp-nav-bar">
        <div className="lp-brand">
          <Link to="/" className="lp-logo" aria-label="Carescope Sequence home">
            <img
              className="lp-header-logo"
              src="/carescope-mark.png"
              width={86}
              height={97}
              alt=""
            />
            <span className="lp-logo-rule" aria-hidden="true" />
            <img className="lp-logo-sequence" src="/sequence-logo.png" width={1790} height={291} alt="Sequence" />
          </Link>
        </div>

        <nav className="lp-nav-links" aria-label="Primary" ref={navRef}>
          <Link to="/" aria-current={pathname === "/" ? "page" : undefined}>
            Home
          </Link>
          <div className={`lp-modules${open === "products" ? " is-open" : ""}`}>
            <button
              type="button"
              className="lp-modules-btn"
              aria-expanded={open === "products"}
              aria-haspopup="menu"
              aria-controls={productsMenuId}
              aria-current={pathname.startsWith("/modules") ? "page" : undefined}
              onClick={() => toggle("products")}
            >
              Products
              <MenuChevron />
            </button>
            {open === "products" ? (
              <div className="lp-product-menu" id={productsMenuId} role="menu">
                <div className="lp-product-main">
                  <p className="lp-product-kicker">Modules</p>
                  <div className="lp-product-grid">
                    {MARKETING_MODULES.map((item) => (
                      <Link key={item.slug} role="menuitem" to={`/modules/${item.slug}`} onClick={() => setOpen(null)}>
                        <ModuleGlyph slug={item.slug as ModuleSlug} size={18} />
                        {item.title.replace(/^Sequence /, "")}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
          <div className={`lp-modules${open === "services" ? " is-open" : ""}`}>
            <button
              type="button"
              className="lp-modules-btn"
              aria-expanded={open === "services"}
              aria-haspopup="menu"
              aria-controls={servicesMenuId}
              aria-current={pathname.startsWith("/implementation-services") ? "page" : undefined}
              onClick={() => toggle("services")}
            >
              Services
              <MenuChevron />
            </button>
            {open === "services" ? (
              <div className="lp-product-menu lp-service-menu" id={servicesMenuId} role="menu">
                <p className="lp-product-kicker">Implementation</p>
                <div className="lp-product-grid">
                  <Link role="menuitem" to="/implementation-services" onClick={() => setOpen(null)}>
                    Implementation services
                  </Link>
                </div>
                <p className="lp-product-kicker">Support</p>
                <div className="lp-product-grid">
                  {SUPPORT.map((item) => (
                    <Link key={item.id} role="menuitem" to="/implementation-services#support-heading" onClick={() => setOpen(null)}>
                      {item.name}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
          <Link to="/pricing" aria-current={pathname === "/pricing" ? "page" : undefined}>
            Pricing
          </Link>
          <a href="/#compliance">About</a>
        </nav>

        <div className="lp-nav-actions">
          <Link to="/intrasite" className="lp-nav-login">
            Log in
          </Link>
          <button type="button" className="lp-nav-outline" onClick={openPlan}>
            Build your plan
          </button>
          <Link to="/app" className="lp-nav-solid">
            Try free for 30 days
          </Link>
        </div>
      </div>
    </header>
  );
}
