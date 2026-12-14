import { NextResponse } from "next/server";

// Set these in .env.local once you know your form plugin:
//   WP_FORM_ENDPOINT=https://techsche.com/wp-json/contact-form-7/v1/contact-forms/123/feedback
//   WP_FORM_TYPE=cf7
// The field names below must match the field names in your WordPress form.
const FIELD_NAMES = { name: "your-name", email: "your-email", phone: "your-phone", service: "your-service", message: "your-message" };

export async function POST(req: Request) {
  let body: Record<string, string>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }
  if (body.website) return NextResponse.json({ ok: true }); // bot caught by spam trap

  const { name, email, phone, service, message } = body;
  if (!name?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email ?? "") ||
      !/^\+?[0-9\s-]{7,15}$/.test((phone ?? "").trim()) || !service || (message ?? "").trim().length < 10) {
    return NextResponse.json({ ok: false, message: "Please check your details and try again." }, { status: 400 });
  }

  const endpoint = process.env.WP_FORM_ENDPOINT;
  if (!endpoint) {
    return NextResponse.json(
      { ok: false, message: "The enquiry form is not connected yet. Please email or call us instead." },
      { status: 501 }
    );
  }

  const data = new FormData();
  data.append(FIELD_NAMES.name, name);
  data.append(FIELD_NAMES.email, email);
  data.append(FIELD_NAMES.phone, phone);
  data.append(FIELD_NAMES.service, service);
  data.append(FIELD_NAMES.message, message);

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
    return NextResponse.json({ ok: false, message: json.message ?? "We couldn't send your enquiry. Please try again." }, { status: 502 });
  } catch {
    return NextResponse.json({ ok: false, message: "We couldn't reach the server. Please try again later." }, { status: 502 });
  }
}