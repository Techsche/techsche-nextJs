import { NextResponse } from "next/server";

// Set in .env.local once you know the form plugin on your WordPress site:
//   WP_APPLY_ENDPOINT=https://techsche.com/wp-json/contact-form-7/v1/contact-forms/<ID>/feedback
//   WP_FORM_TYPE=cf7
// The field names below must match the field names in that WordPress form.
const FIELD_NAMES = {
  name: "your-name", email: "your-email", phone: "your-phone", message: "your-message", file: "your-cv",
};

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = [".pdf", ".doc", ".docx"];
const fail = (message: string, status: number) => NextResponse.json({ ok: false, message }, { status });

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("Invalid request.", 400);
  }
  if (form.get("website")) return NextResponse.json({ ok: true }); // bot caught by spam trap

  const text = (k: string) => String(form.get(k) ?? "").trim();
  const name = text("name"), email = text("email"), phone = text("phone"), bio = text("bio");
  const jobTitle = text("jobTitle").slice(0, 200);
  const file = form.get("cv");

  if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ||
      !/^\+?[0-9\s-]{7,15}$/.test(phone) || bio.length < 10 || bio.length > 2000 || !form.get("consent")) {
    return fail("Please check your details and try again.", 400);
  }
  if (!(file instanceof File) || file.size === 0 ||
      !ALLOWED.some((ext) => file.name.toLowerCase().endsWith(ext))) {
    return fail("Please attach your CV as a PDF, DOC or DOCX file.", 400);
  }
  if (file.size > MAX_BYTES) return fail("The file is too large. Maximum size is 4 MB.", 400);

  const endpoint = process.env.WP_APPLY_ENDPOINT;
  if (!endpoint) {
    return fail("Online applications are not connected yet. Please email your resume to our hiring team instead.", 501);
  }

  const data = new FormData();
  data.append(FIELD_NAMES.name, name);
  data.append(FIELD_NAMES.email, email);
  data.append(FIELD_NAMES.phone, phone);
  data.append(FIELD_NAMES.message, `Position: ${jobTitle}\n\n${bio}`);
  data.append(FIELD_NAMES.file, file, file.name);

  const isCf7 = process.env.WP_FORM_TYPE === "cf7";
  if (isCf7) {
    const id = endpoint.match(/contact-forms\/(\d+)/)?.[1];
    data.append("_wpcf7_unit_tag", `wpcf7-f${id}-o1`);
  }

  try {
    const res = await fetch(endpoint, { method: "POST", body: data });
    const json = await res.json().catch(() => ({}));
    const ok = isCf7 ? json.status === "mail_sent" : res.ok;
    if (ok) return NextResponse.json({ ok: true });
    return fail(json.message ?? "We couldn't send your application. Please try again.", 502);
  } catch {
    return fail("We couldn't reach the server. Please try again later.", 502);
  }
}