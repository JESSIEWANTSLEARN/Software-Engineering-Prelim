import { Link } from 'react-router-dom'
import hainLogo from '../assets/hain-logo.png'
import { ThemeToggle } from './ThemeToggle'

export function PublicPageShell({
  title,
  mainId,
  skipLabel,
  brandTo = '/login',
  navActions,
  footerLinkTo,
  footerLinkLabel,
  backdrop,
  pageClassName = '',
  mainClassName = '',
  children,
}) {
  return (
    <div className={`civic-page ${pageClassName}`.trim()}>
      <title>{title}</title>

      {backdrop}

      <a href={`#${mainId}`} className="visually-hidden civic-skip-link">
        {skipLabel}
      </a>

      <header className="civic-topbar">
        <div className="civic-topbar-inner">
          <Link to={brandTo} className="civic-brand" aria-label="Cabuyao HAIN Center home">
            <div className="civic-brand-logo">
              <img src={hainLogo} alt="HAIN Center — Helping All In Need" width="162" height="104" />
            </div>
            <div className="civic-brand-text">
              <strong>Cabuyao HAIN Center</strong>
              <span>City of Cabuyao · Community Health Portal</span>
            </div>
          </Link>

          <nav className="civic-nav" aria-label="Public navigation">
            {navActions}
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main id={mainId} tabIndex={-1} className={`civic-main ${mainClassName}`.trim()}>
        {children}
      </main>

      <footer className="civic-footer">
        <div className="civic-footer-inner">
          <span>City of Cabuyao HAIN Center · CSP109 Software Engineering 1 (Group 11)</span>
          {footerLinkTo && footerLinkLabel && <Link to={footerLinkTo}>{footerLinkLabel}</Link>}
        </div>
      </footer>
    </div>
  )
}
