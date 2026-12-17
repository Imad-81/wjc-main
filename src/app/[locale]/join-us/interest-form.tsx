"use client"

import { useState, type FormEvent } from "react"
import { REGISTRATION_FORMS } from "@/data/membership"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/types"

const FIELD_STYLE = {
  width: "100%",
  height: "52px",
  backgroundColor: "transparent",
  border: "1px solid rgba(255,255,255,0.1)",
  padding: "0 16px",
  fontSize: "17px",
  color: "#F7F5F0",
  fontFamily: "var(--font-dm-sans)",
  outline: "none",
} as const

const LABEL_STYLE = {
  display: "block",
  fontSize: "13.5px",
  letterSpacing: "0.1em",
  color: "rgba(247,245,240,0.85)",
  fontFamily: "var(--font-dm-sans)",
  fontWeight: 600,
  marginBottom: "8px",
  textTransform: "uppercase",
} as const

/**
 * Expression-of-interest form.
 *
 * The prototype's version only flipped a local `submitted` flag — everything
 * the visitor typed was discarded. The layout here is unchanged, but submit
 * composes a message to the Centre so the enquiry actually arrives, and the
 * confirmation panel links on to the matching official registration form.
 */
export default function InterestForm({
  locale,
  dict,
}: {
  locale: Locale
  dict: Dictionary
}) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    program: "",
    message: "",
  })
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const t = dict.joinUs.interest

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setErrorMessage(null)

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          program: form.program,
          message: form.message || undefined,
          locale,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(
          data.error ||
            (locale === "ja"
              ? "送信に失敗しました。もう一度お試しください。"
              : "Failed to submit your inquiry. Please try again.")
        )
      }
      setSubmitted(true)
    } catch (err: unknown) {
      setErrorMessage(
        (err as Error).message ||
          (locale === "ja" ? "通信エラーが発生しました。" : "A network error occurred.")
      )
    } finally {
      setSubmitting(false)
    }
  }

  // Cultural-only interest goes to the community form; anything involving
  // JLPT goes to the course form.
  const followUpForm =
    form.program === "cultural"
      ? REGISTRATION_FORMS.community
      : REGISTRATION_FORMS.jlptCourse

  if (submitted) {
    return (
      <div
        style={{ border: "1px solid rgba(255,255,255,0.06)", padding: "48px" }}
      >
        <div className="py-12 text-center" role="status">
          <div
            className="font-serif font-jp"
            style={{
              fontSize: "64px",
              color: "var(--theme-accent)",
              opacity: 0.4,
              lineHeight: 1,
              marginBottom: "24px",
            }}
          >
            和
          </div>
          <h3
            className="font-serif"
            style={{
              fontSize: "28px",
              fontWeight: 600,
              color: "#F7F5F0",
              marginBottom: "16px",
            }}
          >
            {t.thanksTitle}
          </h3>
          <p
            style={{
              fontSize: "17.5px",
              color: "rgba(247,245,240,0.88)",
              lineHeight: 1.7,
              fontWeight: 400,
              marginBottom: "32px",
            }}
          >
            {t.thanksBody}
          </p>
          <a
            href={followUpForm}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-lift inline-flex items-center gap-2"
            style={{
              backgroundColor: "var(--theme-accent)",
              color: "var(--theme-ivory)",
              fontSize: "14px",
              letterSpacing: "0.1em",
              fontWeight: 600,
              padding: "16px 40px",
              textTransform: "uppercase",
              fontFamily: "var(--font-dm-sans)",
              textDecoration: "none",
            }}
          >
            {t.completeRegistration}
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    )
  }

  return (
    <div style={{ border: "1px solid rgba(255,255,255,0.06)", padding: "48px" }}>
      <h3
        className="font-serif"
        style={{
          fontSize: "26px",
          fontWeight: 600,
          color: "#F7F5F0",
          marginBottom: "8px",
        }}
      >
        {t.title}
      </h3>
      <p
        style={{
          fontSize: "15.5px",
          color: "rgba(247,245,240,0.82)",
          marginBottom: "40px",
          fontFamily: "var(--font-dm-sans)",
          fontWeight: 400,
        }}
      >
        {t.subtitle}
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {errorMessage && (
          <div
            role="alert"
            style={{
              padding: "12px 16px",
              border: "1px solid rgba(244,63,94,0.4)",
              backgroundColor: "rgba(136,19,55,0.25)",
              color: "#fecdd3",
              fontSize: "14.5px",
            }}
          >
            {errorMessage}
          </div>
        )}
        <div>
          <label htmlFor="join-name" style={LABEL_STYLE}>
            {t.nameLabel}
          </label>
          <input
            id="join-name"
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            style={FIELD_STYLE}
            placeholder={t.namePlaceholder}
          />
        </div>

        <div>
          <label htmlFor="join-email" style={LABEL_STYLE}>
            {t.emailLabel}
          </label>
          <input
            id="join-email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            style={FIELD_STYLE}
            placeholder="your@email.com"
          />
        </div>

        <div>
          <label htmlFor="join-program" style={LABEL_STYLE}>
            {t.selectLabel}
          </label>
          <select
            id="join-program"
            required
            value={form.program}
            onChange={(e) => setForm({ ...form, program: e.target.value })}
            style={{
              ...FIELD_STYLE,
              backgroundColor: "#0F0F0F",
              color: form.program ? "#F7F5F0" : "rgba(247,245,240,0.65)",
              cursor: "pointer",
            }}
          >
            <option value="" disabled>
              {t.selectPlaceholder}
            </option>
            <option value="jlpt-n5">{t.optionN5}</option>
            <option value="jlpt-n4">{t.optionN4}</option>
            <option value="cultural">{t.optionCultural}</option>
            <option value="both">{t.optionBoth}</option>
          </select>
        </div>

        <div>
          <label htmlFor="join-message" style={LABEL_STYLE}>
            {t.messageLabel}{" "}
            <span style={{ color: "rgba(247,245,240,0.2)" }}>
              ({t.optional})
            </span>
          </label>
          <textarea
            id="join-message"
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            rows={3}
            style={{
              ...FIELD_STYLE,
              height: "auto",
              padding: "14px 16px",
              resize: "vertical",
            }}
            placeholder={t.messagePlaceholder}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-lift"
          style={{
            backgroundColor: "var(--theme-accent)",
            color: "var(--theme-ivory)",
            fontSize: "14px",
            letterSpacing: "0.1em",
            fontWeight: 600,
            padding: "16px 40px",
            textTransform: "uppercase",
            fontFamily: "var(--font-dm-sans)",
            border: "none",
            cursor: submitting ? "not-allowed" : "pointer",
            opacity: submitting ? 0.7 : 1,
            width: "100%",
          }}
        >
          {submitting ? (locale === "ja" ? "送信中..." : "Submitting...") : `${t.cta} →`}
        </button>
      </form>
    </div>
  )
}
