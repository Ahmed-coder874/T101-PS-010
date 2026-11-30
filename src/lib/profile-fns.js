import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { pageItems } from "@/lib/policy-helpers";

const profileSchema = z.object({
  full_name: z.string().min(1).max(120),
  email: z.string().max(160).optional().default(""),
  phone: z.string().max(40).optional().default(""),
  designation: z.string().max(120).optional().default(""),
  organization_name: z.string().min(1).max(160),
  organization_type: z.string().max(80).optional().default(""),
  address: z.string().max(300).optional().default(""),
  city: z.string().max(80).optional().default(""),
  state: z.string().max(80).optional().default(""),
  pin_code: z.string().max(12).optional().default(""),
  country: z.string().max(80).optional().default("India"),
  contact_number: z.string().max(40).optional().default(""),
  company_email: z.string().max(160).optional().default(""),
  logo_url: z.string().max(500).optional().default(""),
  currency: z.string().max(8).optional().default("INR"),
  date_format: z.string().max(20).optional().default("DD/MM/YYYY"),
  financial_year: z.string().max(40).optional().default("April - March"),
  default_frequency: z.enum(["YEARLY", "HALF_YEARLY", "MONTHLY"]).optional().default("YEARLY"),
  default_grace_days: z.coerce.number().min(0).max(90).optional().default(30),
  gst_applicable: z.boolean().optional().default(true),
  onboarding_complete: z.boolean().optional().default(true),
});

export const getProfile = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const rows = pageItems(await db.entities.BusinessProfile.list({ limit: 1, sort: "-created_date" }));
    return { profile: rows[0] || null };
  });

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(profileSchema)
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const rows = pageItems(await db.entities.BusinessProfile.list({ limit: 1, sort: "-created_date" }));
    if (rows[0]) {
      const updated = await db.entities.BusinessProfile.update(rows[0].id, data);
      return { profile: updated };
    }
    const created = await db.entities.BusinessProfile.create(data);
    return { profile: created };
  });