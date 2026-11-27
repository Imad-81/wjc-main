import { z } from "zod"

// -----------------------------------------------------------------
// Shared Validators
// -----------------------------------------------------------------
const isSafeMediaRef = (val: string) =>
  val.startsWith("/") || val.startsWith("https://") || val.startsWith("http://")

export const mediaUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required")
  .max(2048, "Image URL is too long")
  .refine(isSafeMediaRef, "Image URL must be a relative path (/...) or http(s) URL")

export const optionalMediaUrlSchema = z
  .string()
  .trim()
  .max(2048, "Image URL is too long")
  .refine((val) => val === "" || isSafeMediaRef(val), "Image URL must be a relative path (/...) or http(s) URL")
  .nullable()
  .optional()

const normalizedEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please provide a valid email address")
  .max(254, "Email address is too long")

const normalizedSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters")
  .max(120, "Slug must be at most 120 characters")
  .regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens")

const imagesFieldSchema = z
  .union([z.array(mediaUrlSchema), z.string().trim()])
  .transform((val) => {
    if (Array.isArray(val)) return val
    return val ? [val] : []
  })
  .refine((arr) => arr.every(isSafeMediaRef), "All image URLs must be relative paths or http(s) URLs")

// -----------------------------------------------------------------
// Events Schemas
// -----------------------------------------------------------------
export const eventTabEnum = z.enum(["culture", "delegations", "outreach", "next"])
export const eventFilterEnum = z.enum(["cultural", "academic", "festival"])

const eventBaseFields = {
  slug: normalizedSlugSchema,
  tab: eventTabEnum,
  filter: eventFilterEnum,
  isoDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must follow YYYY-MM-DD format (e.g. 2026-04-15)"),
  displayDateEn: z.string().trim().max(120).optional(),
  displayDateJa: z.string().trim().max(120).optional(),
  categoryEn: z.string().trim().max(120),
  categoryJa: z.string().trim().max(120),
  titleEn: z.string().trim().min(1, "English title is required").max(200),
  titleJa: z.string().trim().max(200).optional(),
  descriptionEn: z.string().trim().max(2000),
  descriptionJa: z.string().trim().max(2000).optional(),
  fullDescriptionEn: z.string().trim().max(20000).optional(),
  fullDescriptionJa: z.string().trim().max(20000).optional(),
  images: imagesFieldSchema,
  locationEn: z.string().trim().max(200).nullable().optional(),
  locationJa: z.string().trim().max(200).nullable().optional(),
  timeEn: z.string().trim().max(120).nullable().optional(),
  timeJa: z.string().trim().max(120).nullable().optional(),
  isUpcoming: z.boolean(),
  registrationOpen: z.boolean(),
  isFeatured: z.boolean(),
  statusEn: z.string().trim().max(120).nullable().optional(),
  statusJa: z.string().trim().max(120).nullable().optional(),
  posterSrc: optionalMediaUrlSchema,
  displayOrder: z.coerce.number().int().min(0).max(100000),
}

export const eventCreateSchema = z.object({
  ...eventBaseFields,
  tab: eventBaseFields.tab.default("culture"),
  filter: eventBaseFields.filter.default("cultural"),
  categoryEn: eventBaseFields.categoryEn.default("Cultural"),
  categoryJa: eventBaseFields.categoryJa.default("文化"),
  descriptionEn: eventBaseFields.descriptionEn.default(""),
  images: imagesFieldSchema.default([]),
  isUpcoming: eventBaseFields.isUpcoming.default(false),
  registrationOpen: eventBaseFields.registrationOpen.default(false),
  isFeatured: eventBaseFields.isFeatured.default(false),
  displayOrder: eventBaseFields.displayOrder.default(0),
})

// Separate update schema without .default() so omitted fields remain undefined on PUT
export const eventUpdateSchema = z.object(eventBaseFields).partial()

// -----------------------------------------------------------------
// Gallery Schemas
// -----------------------------------------------------------------
export const galleryCategoryEnum = z.enum(["festivals", "cultural", "academic"])
export const gallerySpanEnum = z.enum(["tall", "wide", "square"])

const galleryBaseFields = {
  src: mediaUrlSchema,
  category: galleryCategoryEnum,
  titleEn: z.string().trim().min(1, "English title is required").max(200),
  titleJa: z.string().trim().max(200).optional(),
  dateEn: z.string().trim().max(120),
  dateJa: z.string().trim().max(120),
  altEn: z.string().trim().max(300).optional(),
  altJa: z.string().trim().max(300).optional(),
  span: gallerySpanEnum,
  displayOrder: z.coerce.number().int().min(0).max(100000),
}

export const galleryCreateSchema = z.object({
  ...galleryBaseFields,
  category: galleryBaseFields.category.default("festivals"),
  dateEn: galleryBaseFields.dateEn.default("2026"),
  dateJa: galleryBaseFields.dateJa.default("2026年"),
  span: galleryBaseFields.span.default("square"),
  displayOrder: galleryBaseFields.displayOrder.default(0),
})

export const galleryUpdateSchema = z.object(galleryBaseFields).partial()

// -----------------------------------------------------------------
// Team Schemas
// -----------------------------------------------------------------
export const teamCategoryEnum = z.enum(["faculty", "student"])

const teamBaseFields = {
  id: z.string().trim().max(120).optional(),
  name: z.string().trim().min(1, "Full name is required").max(160),
  roleEn: z.string().trim().min(1, "English role is required").max(160),
  roleJa: z.string().trim().max(160).optional(),
  subtitleEn: z.string().trim().max(200),
  subtitleJa: z.string().trim().max(200),
  image: mediaUrlSchema,
  bioEn: z.string().trim().max(5000).nullable().optional(),
  bioJa: z.string().trim().max(5000).nullable().optional(),
  category: teamCategoryEnum,
  scale: z.string().trim().max(80).nullable().optional(),
  hoverScale: z.string().trim().max(80).nullable().optional(),
  position: z.string().trim().max(120).nullable().optional(),
  displayOrder: z.coerce.number().int().min(0).max(100000),
}

export const teamCreateSchema = z.object({
  ...teamBaseFields,
  subtitleEn: teamBaseFields.subtitleEn.default("Woxsen University"),
  subtitleJa: teamBaseFields.subtitleJa.default("ウォクセン大学"),
  category: teamBaseFields.category.default("faculty"),
  displayOrder: teamBaseFields.displayOrder.default(0),
})

export const teamUpdateSchema = z.object(teamBaseFields).partial()

// -----------------------------------------------------------------
// Admin Operations & Users Schemas
// -----------------------------------------------------------------
export const reorderSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().trim().min(1, "Item ID is required"),
        displayOrder: z.coerce.number().int().min(0).max(100000),
        isFeatured: z.boolean().optional(),
      })
    )
    .min(1, "Missing or invalid items array")
    .max(500)
    .refine(
      (items) => new Set(items.map((i) => i.id)).size === items.length,
      "Duplicate item IDs are not allowed"
    ),
})

export const adminUserCreateSchema = z.object({
  name: z.string().trim().min(1, "Administrator name is required").max(120),
  email: normalizedEmailSchema,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(128, "Password must be at most 128 characters"),
})

export const adminUserDeleteSchema = z.object({
  id: z.string().trim().min(1, "User ID is required"),
})

// -----------------------------------------------------------------
// Lead Capture & Public Schemas
// -----------------------------------------------------------------
export const newsletterSubscribeSchema = z.object({
  email: normalizedEmailSchema,
  locale: z.enum(["en", "ja"]).default("en"),
})

export const newsletterUnsubscribeSchema = z.object({
  email: normalizedEmailSchema,
  locale: z.enum(["en", "ja"]).default("en"),
})

export const eventRegistrationSchema = z.object({
  eventId: z.string().trim().optional(),
  slug: z.string().trim().toLowerCase().min(1, "Event slug is required").max(120),
  name: z.string().trim().min(1, "Your full name is required").max(120),
  email: normalizedEmailSchema,
  phone: z.string().trim().max(40).optional(),
  locale: z.enum(["en", "ja"]).default("en"),
  notes: z.string().trim().max(2000).optional(),
})

export const inquiryProgramEnum = z.enum(["jlpt-n5", "jlpt-n4", "cultural", "both"])

export const inquiryCreateSchema = z.object({
  name: z.string().trim().min(1, "Your full name is required").max(120),
  email: normalizedEmailSchema,
  program: inquiryProgramEnum,
  message: z.string().trim().max(2000).optional(),
  locale: z.enum(["en", "ja"]).default("en"),
})

export const inquiryStatusEnum = z.enum(["new", "contacted", "archived"])
