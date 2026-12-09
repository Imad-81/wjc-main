import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { getDictionary } from "@/i18n"
import { alternatesFor } from "@/i18n/metadata"
import { isLocale, type Locale } from "@/i18n/config"
import { getGalleryItems } from "@/lib/db/gallery"
import GalleryHero from "./hero"
import GalleryGrid from "./gallery-grid"

export const dynamic = "force-dynamic"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) return {}
  const dict = getDictionary(locale)
  return {
    title: dict.gallery.metaTitle,
    description: dict.gallery.metaDescription,
    alternates: alternatesFor("/gallery", locale),
  }
}

export default async function GalleryPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale: raw } = await params
  if (!isLocale(raw)) notFound()
  const locale = raw as Locale
  const dict = getDictionary(locale)
  const items = await getGalleryItems()

  return (
    <>
      <GalleryHero locale={locale} dict={dict} />
      <GalleryGrid locale={locale} dict={dict} items={items} />
    </>
  )
}
