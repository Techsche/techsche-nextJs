"use client";
import { useState, type FormEvent } from "react";
import styles from "./job.module.css";

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED = [".pdf", ".doc", ".docx"];

type Field = "name" | "email" | "phone" | "bio" | "cv" | "consent";
type Errors = Partial<Record<Field, string>>;
type Status = { type: "idle" | "loading" | "success" | "error"; text?: string };

export default function ApplyForm({
  jobTitle, jobSlug, fallbackEmail,
}: { jobTitle: string; jobSlug: string; fallbackEmail: string | null }) {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ type: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const get = (k: string) => String(fd.get(k) ?? "").trim();
    const file = fd.get("cv") as File | null;
    const next: Errors = {};

    if (!get("name")) next.name = "Please enter your full name.";
    if (!get("email")) next.email = "Please enter your email.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(get("email"))) next.email = "Please enter a valid email address.";
    if (!get("phone")) next.phone = "Please enter your phone number.";
    else if (!/^\+?[0-9\s-]{7,15}$/.test(get("phone"))) next.phone = "Please enter a valid phone number.";
    if (get("bio").length < 10) next.bio = "Please write a short bio (at least 10 characters).";
    if (!file || file.size === 0) next.cv = "Please attach your CV / resume.";
    else if (!ALLOWED.some((ext) => file.name.toLowerCase().endsWith(ext))) next.cv = "Only PDF, DOC or DOCX files are allowed.";
    else if (file.size > MAX_BYTES) next.cv = "The file is too large. Maximum size is 4 MB.";
    if (!fd.get("consent")) next.consent = "Please accept to continue.";

    setErrors(next);
    if (Object.keys(next).length) return;

    fd.append("jobTitle", jobTitle);
    fd.append("jobSlug", jobSlug);
    setStatus({ type: "loading" });
    try {
      const res = await fetch("/api/apply", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        setStatus({ type: "success", text: "Thank you! Your application has been sent. Our hiring team will contact you." });
        form.reset();
      } else {
        setStatus({ type: "error", text: json.message ?? "Something went wrong. Please try again." });
      }
    } catch {
      setStatus({ type: "error", text: "Network error. Please check your connection and try again." });
    }
  }

  const attrs = (id: Field) => ({
    id, name: id,
    "aria-invalid": errors[id] ? true : undefined,
    "aria-describedby": errors[id] ? `${id}-error` : undefined,
  });
  const err = (id: Field) =>
    errors[id] ? <span id={`${id}-error`} className={styles.error} role="alert">{errors[id]}</span> : null;

  return (
    <form onSubmit={onSubmit} noValidate className={styles.form}>
      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor="name">Full name *</label>
          <input {...attrs("name")} type="text" autoComplete="name" />
          {err("name")}
        </div>
        <div className={styles.field}>
          <label htmlFor="email">Email *</label>
          <input {...attrs("email")} type="email" autoComplete="email" />
          {err("email")}
        </div>
      </div>
      <div className={styles.field}>
        <label htmlFor="phone">Phone *</label>
        <input {...attrs("phone")} type="tel" autoComplete="tel" />
        {err("phone")}
      </div>
      <div className={styles.field}>
        <label htmlFor="bio">Bio *</label>
        <textarea {...attrs("bio")} rows={5} placeholder="Tell us a little about yourself and your experience" />
        {err("bio")}
      </div>
      <div className={styles.field}>
        <label htmlFor="cv">Upload CV / resume * <small>(PDF, DOC or DOCX, up to 4 MB)</small></label>
        <input {...attrs("cv")} type="file" accept=".pdf,.doc,.docx" />
        {err("cv")}
      </div>
      <div className={styles.field}>
        <label className={styles.check}>
          <input {...attrs("consent")} type="checkbox" />
          <span>I agree to the storage and handling of my data by this website. *</span>
        </label>
        {err("consent")}
      </div>

      {/* Spam trap: hidden from people, bots fill it in */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className={styles.trap} aria-hidden="true" />

      <button type="submit" className={styles.button} disabled={status.type === "loading"}>
        {status.type === "loading" ? "Sending…" : "Submit application"}
      </button>

      {status.type === "success" && <p className={styles.success} role="status">{status.text}</p>}
      {status.type === "error" && <p className={styles.failure} role="alert">{status.text}</p>}
      {fallbackEmail && (
        <p className={styles.alt}>
          Prefer email? Send your resume to <a href={`mailto:${fallbackEmail}`}>{fallbackEmail}</a>.
        </p>
      )}
    </form>
  );
}