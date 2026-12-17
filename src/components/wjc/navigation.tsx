"use client"

import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState, type CSSProperties } from "react"

import { localizePath, stripLocale, type Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/types"
import { useTheme } from "./theme-provider"

export default function Navigation({
  locale,
  dict,
}: {
  locale: Locale
  dict: Dictionary
}) {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const pathname = usePathname() || "/"
  const currentPath = stripLocale(pathname)
  const { season } = useTheme()
  const accent = season.accent

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60)
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [mobileOpen])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const navLinks = [
    { label: dict.nav.home, href: "/" },
    { label: dict.nav.about, href: "/about" },
    { label: dict.nav.events, href: "/events" },
    { label: dict.nav.gallery, href: "/gallery" },
    { label: dict.nav.team, href: "/team" },
    { label: dict.nav.jlpt, href: "/jlpt" },
    { label: dict.nav.joinUs, href: "/join-us" },
  ]

  const isActive = (href: string) =>
    href === "/" ? currentPath === "/" : currentPath.startsWith(href)

  const otherLocale: Locale = locale === "en" ? "ja" : "en"

  return (
    <>
      <header
        className="fixed left-0 right-0 top-0 z-50"
        style={{
          height: "82px",
          backgroundColor: scrolled ? "rgba(35,35,35,0.96)" : "transparent",
          backdropFilter: scrolled ? "blur(22px)" : "none",
          WebkitBackdropFilter: scrolled ? "blur(22px)" : "none",
          borderBottom: scrolled
            ? "1px solid rgba(255,255,255,0.06)"
            : "1px solid transparent",
          transition:
            "background-color 0.4s ease, backdrop-filter 0.4s ease, border-color 0.4s ease",
        }}
        role="banner"
      >
        <div
          style={{
            maxWidth: "1440px",
            margin: "0 auto",
            padding: "0 40px",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Logo — left */}
          <Link
            href={localizePath("/", locale)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
              flexShrink: 0,
            }}
            aria-label={`${dict.footer.tagline} — ${dict.nav.home}`}
          >
            <Image
              src="/wjc-logo.png"
              alt="Woxsen Japan Centre logo"
              width={56}
              height={56}
              style={{
                objectFit: "contain",
                flexShrink: 0,
              }}
              priority
            />
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
              <span
                style={{
                  fontFamily: "var(--font-dm-sans)",
                  fontSize: "14px",
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: "#FFFFFF",
                  textTransform: "uppercase",
                  lineHeight: 1.2,
                }}
              >
                Woxsen
              </span>
              <span
                style={{
                  fontFamily: "var(--font-dm-sans)",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  letterSpacing: "0.12em",
                  color: "rgba(255,255,255,0.75)",
                  textTransform: "uppercase",
                  lineHeight: 1.2,
                  marginTop: "2px",
                }}
              >
                {dict.nav.brandSub}
              </span>
            </div>
          </Link>

          {/* Desktop nav — centre */}
          <nav
            className="hidden items-center md:flex"
            style={{ gap: 0 }}
            aria-label={dict.nav.primary}
          >
            {navLinks.map((link) => {
              const active = isActive(link.href)
              return (
                <Link
                  key={link.href}
                  href={localizePath(link.href, locale)}
                  className={`nav-link-underline${active ? " active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  style={
                    {
                      fontSize: "15px",
                      fontWeight: active ? 600 : 500,
                      letterSpacing: "0.03em",
                      color: active ? "#FFFFFF" : "rgba(255,255,255,0.80)",
                      textDecoration: "none",
                      padding: "6px 15px",
                      fontFamily: "var(--font-dm-sans)",
                      position: "relative",
                      transition: "color 0.22s ease",
                      "--theme-accent": accent,
                    } as CSSProperties
                  }
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = "#FFFFFF"
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = active
                      ? "#FFFFFF"
                      : "rgba(255,255,255,0.80)"
                  }}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>

          {/* Right — Woxsen University logo */}
          <div className="hidden items-center md:flex">
            <a
              href="https://woxsen.edu.in"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Woxsen University"
              style={{
                display: "flex",
                alignItems: "center",
                textDecoration: "none",
                transition: "opacity 0.22s ease, transform 0.22s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = "0.8"
                e.currentTarget.style.transform = "translateY(-1px)"
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = "1"
                e.currentTarget.style.transform = "translateY(0)"
              }}
            >
              <Image
                src="/images/logos/woxsen-university-white.png"
                alt="Woxsen University"
                width={130}
                height={58}
                style={{
                  height: "58px",
                  width: "auto",
                  objectFit: "contain",
                }}
                priority
              />
            </a>
          </div>

          {/* Mobile hamburger */}
          <button
            className="flex flex-col gap-1.5 p-2 md:hidden"
            style={{ color: "#FFFFFF" }}
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? dict.nav.closeMenu : dict.nav.openMenu}
            aria-expanded={mobileOpen}
          >
            <span
              className="block h-px w-6 bg-current"
              style={{
                transition: "transform 0.3s ease",
                transform: mobileOpen
                  ? "translateY(6px) rotate(45deg)"
                  : "none",
              }}
            />
            <span
              className="block h-px w-6 bg-current"
              style={{
                transition: "opacity 0.3s ease",
                opacity: mobileOpen ? 0 : 1,
              }}
            />
            <span
              className="block h-px w-6 bg-current"
              style={{
                transition: "transform 0.3s ease",
                transform: mobileOpen
                  ? "translateY(-6px) rotate(-45deg)"
                  : "none",
              }}
            />
          </button>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex flex-col"
          style={{
            backgroundColor: "rgba(4,3,2,0.97)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            paddingTop: "82px",
          }}
          role="dialog"
          aria-label={dict.nav.primary}
        >
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              right: "24px",
              top: "80px",
              fontFamily: "var(--font-noto-serif-jp), 'Noto Serif JP', serif",
              fontSize: "120px",
              fontWeight: 400,
              color: accent,
              opacity: 0.05,
              lineHeight: 1,
              userSelect: "none",
              pointerEvents: "none",
              transition: "color 0.7s ease",
            }}
          >
            和
          </div>

          <nav
            className="flex flex-col gap-1 px-8 py-12"
            aria-label={dict.nav.primary}
          >
            {navLinks.map((link, i) => {
              const active = isActive(link.href)
              return (
                <Link
                  key={link.href}
                  href={localizePath(link.href, locale)}
                  aria-current={active ? "page" : undefined}
                  style={{
                    fontSize: "clamp(28px, 6vw, 40px)",
                    fontFamily:
                      "var(--font-cormorant), 'Cormorant Garamond', Georgia, serif",
                    fontWeight: active ? 600 : 500,
                    color: active ? "#FFFFFF" : "rgba(255,255,255,0.80)",
                    textDecoration: "none",
                    padding: "10px 0",
                    borderBottom: "1px solid rgba(255,255,255,0.08)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    transition: "color 0.22s ease",
                    animationDelay: `${i * 0.05}s`,
                  }}
                  className="shoji-enter"
                >
                  {link.label}
                  {active && (
                    <span
                      style={{
                        fontSize: "14px",
                        color: accent,
                        transition: "color 0.7s ease",
                      }}
                    >
                      →
                    </span>
                  )}
                </Link>
              )
            })}

            <Link
              href={localizePath(currentPath, otherLocale)}
              hrefLang={otherLocale}
              className="shoji-enter"
              style={{
                marginTop: "24px",
                fontSize: "16px",
                letterSpacing: "0.1em",
                color: accent,
                textDecoration: "none",
                fontFamily: "var(--font-dm-sans)",
              }}
            >
              {locale === "en" ? "日本語" : "English"}
            </Link>
          </nav>

          <div className="mt-auto px-8 pb-12">
            <p
              style={{
                fontSize: "13.5px",
                color: "rgba(255,255,255,0.70)",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                fontWeight: 500,
              }}
            >
              Woxsen Japan Centre · 和敬清寂
            </p>
          </div>
        </div>
      )}
    </>
  )
}
