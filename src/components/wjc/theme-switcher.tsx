"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { localizePath, stripLocale, type Locale } from "@/i18n/config"
import { useTheme } from "./theme-provider"

export default function ThemeSwitcher({ locale }: { locale: Locale }) {
  const { season } = useTheme()
  const pathname = usePathname() || "/"
  const currentPath = stripLocale(pathname)
  const otherLocale: Locale = locale === "en" ? "ja" : "en"

  return (
    <div
      className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-3"
      role="region"
      aria-label={locale === "ja" ? "言語切り替え" : "Language switcher"}
    >
      <div className="flex items-center gap-2.5">
        {/* Language switch */}
        <Link
          href={localizePath(currentPath, otherLocale)}
          hrefLang={otherLocale}
          style={{
            height: "48px",
            padding: "0 16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            backgroundColor: "rgba(10,10,10,0.88)",
            border: "1px solid rgba(255,255,255,0.15)",
            color: "#FFFFFF",
            fontSize: "13.5px",
            fontWeight: 600,
            letterSpacing: "0.05em",
            textDecoration: "none",
            fontFamily: "var(--font-dm-sans)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
            cursor: "pointer",
            transition:
              "border-color 0.25s ease, color 0.25s ease, transform 0.25s ease",
          }}
          aria-label={
            locale === "en" ? "日本語に切り替える" : "Switch to English"
          }
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-2px)"
            e.currentTarget.style.borderColor = season.accent
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)"
            e.currentTarget.style.borderColor = "rgba(255,255,255,0.15)"
          }}
        >
          <span
            className={locale === "en" ? "font-jp" : undefined}
            style={{ fontSize: "13.5px", lineHeight: 1 }}
          >
            {locale === "en" ? "日本語" : "EN"}
          </span>
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
        </Link>
      </div>
    </div>
  )
}
