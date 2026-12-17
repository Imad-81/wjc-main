"use client"

import Link from "next/link"
import AppImage from "../app-image"
import { useReveal } from "../use-reveal"
import { localizePath, type Locale } from "@/i18n/config"

export default function HonoursSection({ locale }: { locale: Locale }) {
  const sectionRef = useReveal<HTMLElement>()

  return (
    <section
      id="honours"
      ref={sectionRef}
      className="theme-transition relative overflow-hidden"
      style={{
        backgroundColor: "#F8F7F4",
        padding: "120px 0",
        borderTop: "1px solid rgba(35,35,35,0.08)",
      }}
      aria-labelledby="honours-heading"
    >
      {/* Subtle decorative Japanese kanji watermark */}
      <span
        aria-hidden="true"
        className="font-jp pointer-events-none hidden select-none lg:block"
        style={{
          position: "absolute",
          right: "5%",
          top: "50%",
          transform: "translateY(-50%)",
          fontSize: "240px",
          lineHeight: 1,
          color: "#232323",
          opacity: 0.035,
          fontWeight: 400,
        }}
      >
        誉
      </span>

      <div className="max-w-content relative z-10 mx-auto px-8">
        <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-12 lg:gap-20">
          {/* Left — Honours Poster */}
          <div
            className="fade-up flex justify-center lg:col-span-5"
            style={{ opacity: 0 }}
          >
            <Link
              href={`${localizePath("/events", locale)}#next`}
              className="btn-lift group block w-full"
              style={{
                maxWidth: "340px",
                padding: "12px",
                backgroundColor: "#FFFFFF",
                border: "1px solid rgba(35,35,35,0.12)",
                borderRadius: "2px",
                boxShadow: "0 20px 48px rgba(35,35,35,0.08)",
              }}
            >
              <AppImage
                src="/images/hero-banner/toshiba-honours.webp"
                alt={
                  locale === "ja"
                    ? "ウォクセン大学栄誉 — 東芝トランスミッション＆ディストリビューションシステムズ（インド）会長兼マネージングディレクター、古田博氏。ウォクセン・リーダーシップ・ディスティンクション賞2026受賞。"
                    : "Woxsen University Honours — Mr. Hiroshi Furuta, Chairman & Managing Director, Toshiba Transmission & Distribution Systems (India) Pvt. Ltd., recipient of the Woxsen Leadership Distinction Award 2026."
                }
                width={380}
                height={507}
                sizes="(max-width: 768px) 300px, 340px"
                style={{
                  width: "100%",
                  height: "auto",
                  display: "block",
                  borderRadius: "1px",
                }}
              />
            </Link>
          </div>

          {/* Right — Editorial Citation */}
          <div className="lg:col-span-7">
            <div className="fade-up" style={{ opacity: 0 }}>
              <span
                className="section-label"
                style={{
                  display: "block",
                  marginBottom: "16px",
                  color: "var(--theme-accent)",
                }}
              >
                {locale === "ja"
                  ? "ウォクセン大学栄誉 · 2026"
                  : "Woxsen University Honours · 2026"}
              </span>
            </div>

            <h2
              id="honours-heading"
              className="fade-up font-serif"
              style={{
                fontSize: "clamp(32px, 3.6vw, 48px)",
                fontWeight: 600,
                lineHeight: 1.12,
                letterSpacing: "-0.01em",
                color: "#232323",
                marginBottom: "10px",
                opacity: 0,
              }}
            >
              {locale === "ja" ? "古田 博 氏" : "Mr. Hiroshi Furuta"}
            </h2>

            <p
              className="fade-up"
              style={{
                fontSize: "17.5px",
                fontWeight: 500,
                lineHeight: 1.5,
                color: "#4A4A4A",
                marginBottom: "24px",
                opacity: 0,
              }}
            >
              {locale === "ja"
                ? "東芝トランスミッション＆ディストリビューションシステムズ（インド）会長兼マネージングディレクター"
                : "Chairman & Managing Director, Toshiba Transmission & Distribution Systems (India) Pvt. Ltd."}
            </p>

            <div
              className="fade-up"
              style={{
                width: "40px",
                height: "1px",
                backgroundColor: "var(--theme-accent)",
                marginBottom: "24px",
                opacity: 0,
              }}
              aria-hidden="true"
            />

            <p
              className="fade-up"
              style={{
                fontSize: "18px",
                lineHeight: 1.8,
                color: "#333333",
                maxWidth: "560px",
                marginBottom: "36px",
                opacity: 0,
              }}
            >
              {locale === "ja"
                ? "ウォクセン大学は、日印の産業連携および産学協働の発展における卓越したリーダーシップを称え、古田博氏に「ウォクセン・リーダーシップ・ディスティンクション賞 2026」を授与いたします。"
                : "Woxsen University confers the Woxsen Leadership Distinction Award 2026 on Mr. Hiroshi Furuta in recognition of his exemplary leadership in strengthening Indo-Japanese industrial partnership and academic-industry collaboration."}
            </p>

            {/* Architectural metadata strip */}
            <div
              className="fade-up mb-9 grid grid-cols-1 gap-6 sm:grid-cols-2"
              style={{
                borderTop: "1px solid rgba(35,35,35,0.10)",
                borderBottom: "1px solid rgba(35,35,35,0.10)",
                padding: "18px 0",
                maxWidth: "560px",
                opacity: 0,
              }}
            >
              <div>
                <span
                  style={{
                    display: "block",
                    fontSize: "12px",
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: "#666666",
                    fontWeight: 600,
                    marginBottom: "6px",
                  }}
                >
                  {locale === "ja" ? "栄誉" : "Distinction"}
                </span>
                <span
                  style={{
                    fontSize: "15.5px",
                    fontWeight: 500,
                    color: "#232323",
                  }}
                >
                  {locale === "ja"
                    ? "リーダーシップ・ディスティンクション賞 2026"
                    : "Woxsen Leadership Distinction Award 2026"}
                </span>
              </div>
              <div>
                <span
                  style={{
                    display: "block",
                    fontSize: "12px",
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: "#666666",
                    fontWeight: 600,
                    marginBottom: "6px",
                  }}
                >
                  {locale === "ja" ? "授与日" : "Conferred"}
                </span>
                <span
                  style={{
                    fontSize: "15.5px",
                    fontWeight: 500,
                    color: "#232323",
                  }}
                >
                  {locale === "ja" ? "2026年8月24日" : "24 August 2026"}
                </span>
              </div>
            </div>

            <div className="fade-up" style={{ opacity: 0 }}>
              <Link
                href={`${localizePath("/events", locale)}#next`}
                className="inline-flex items-center gap-2"
                style={{
                  fontSize: "15.5px",
                  fontWeight: 600,
                  letterSpacing: "0.05em",
                  color: "var(--theme-accent)",
                  textDecoration: "none",
                  transition: "gap 0.3s ease",
                }}
              >
                {locale === "ja" ? "詳細を見る" : "View Distinction Details"}
                <span>→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
