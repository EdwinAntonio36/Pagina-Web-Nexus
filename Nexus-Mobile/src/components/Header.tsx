import { useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

const navLinks = [
  { label: "Inicio", href: "/" },
  { label: "Equipos", href: "/equipos" },
  { label: "Empresas", href: "/empresas" },
  { label: "FAQs", href: "/faqs" },
  { label: "Nosotros", href: "/nosotros" },
];

export default function Header() {
  const location = useLocation();
  const [openLocation, setOpenLocation] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const isOpen = openLocation === location.key;
  const closeMenu = () => setOpenLocation(null);

  return (
    <header onKeyDown={(event) => {
      if (event.key === "Escape" && isOpen && menuButton.current?.offsetParent) {
        closeMenu();
        menuButton.current.focus();
      }
    }}>
      <div className="wrap nav">
        <Link to="/" className="logo-slot" title="Nexus Mobile" onClick={closeMenu}>
          <img src="/logov2.png" alt="Nexus Mobile" />
        </Link>

        <button
          ref={menuButton}
          type="button"
          className="header-menu-toggle"
          aria-expanded={isOpen}
          aria-controls="header-menu"
          onClick={() => setOpenLocation(isOpen ? null : location.key)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d={isOpen ? "M6 6l12 12M18 6L6 18" : "M3 6h18M3 12h18M3 18h18"} />
          </svg>
          Menú
        </button>

        <div id="header-menu" className={isOpen ? "header-menu is-open" : "header-menu"}>
          <nav className="navlinks" aria-label="Navegación principal">
            {navLinks.map((link) => (
              <NavLink key={link.href} to={link.href} end onClick={closeMenu}>
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <Link to="/clientes" className="header-client-link" onClick={closeMenu}>Acceso de clientes</Link>
            <Link to="/cotizacion" className="btn-outline" onClick={closeMenu}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2" />
                <rect x="9" y="3" width="6" height="4" rx="1" />
              </svg>
              Cotizar ahora
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
