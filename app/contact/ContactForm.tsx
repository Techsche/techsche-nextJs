"use client";
import { useState, type FormEvent } from "react";
import styles from "./contact.module.css";

// Service names taken from the menu on techsche.com
const SERVICES = {
  Development: ["Web Development", "Mobile App Development", "E-commerce Development Solutions",
    "Cloud Solutions", "Cyber Security", "Blockchain Solutions", "Data Analytics & Business Intelligence",
    "Machine Learning Solutions", "AI & Automation Integration", "AR/VR/XR Development",
    "2D/3D Animation Services", "SaaS (Software as a Service)"],
  "Digital Marketing": ["Social Media Marketing (SMM)", "Search Engine Optimization (SEO)",
    "Performance Marketing & Paid Ads", "Media Production & Ads", "Branding & Rebranding",
    "PR Marketing", "Print Media Service"],
};

type Errors = Partial<Record<"name" | "email" | "phone" | "service" | "message", string>>;
type Status = { type: "idle" | "loading" | "success" | "error"; text?: string };

export default function ContactForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ type: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const next: Errors = {};
    if (!v.name?.trim()) next.name = "Please enter your name.";
    if (!v.email?.trim()) next.email = "Please enter your email.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) next.email = "Please enter a valid email address.";
    if (!v.phone?.trim()) next.phone = "Please enter your phone number.";
    else if (!/^\+?[0-9\s-]{7,15}$/.test(v.phone.trim())) next.phone = "Please enter a valid phone number.";
    if (!v.service) next.service = "Please choose a service.";
    if (!v.message?.trim() || v.message.trim().length < 10) next.message = "Please write at least 10 characters.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setStatus({ type: "loading" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(v),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        setStatus({ type: "success", text: "Thank you! Your enquiry has been sent. We will get back to you soon." });
        form.reset();
      } else {
        setStatus({ type: "error", text: json.message ?? "Something went wrong. Please try again." });
      }
    } catch {
      setStatus({ type: "error", text: "Network error. Please check your connection and try again." });
    }
  }

  const field = (id: keyof Errors) => ({
    id,
    name: id,
    "aria-invalid": errors[id] ? true : undefined,
    "aria-describedby": errors[id] ? `${id}-error` : undefined,
  });
  const err = (id: keyof Errors) =>
    errors[id] ? <span id={`${id}-error`} className={styles.error} role="alert">{errors[id]}</span> : null;

  return (
    <form onSubmit={onSubmit} noValidate className={styles.form}>
      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor="name">Full name *</label>
          <input {...field("name")} type="text" autoComplete="name" />
          {err("name")}
        </div>
        <div className={styles.field}>
          <label htmlFor="email">Email *</label>
          <input {...field("email")} type="email" autoComplete="email" />
          {err("email")}
        </div>
      </div>
      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor="phone">Phone *</label>
          <input {...field("phone")} type="tel" autoComplete="tel" />
          {err("phone")}
        </div>
        <div className={styles.field}>
          <label htmlFor="service">Service *</label>
          <select {...field("service")} defaultValue="">
            <option value="" disabled>Select a service</option>
            {Object.entries(SERVICES).map(([group, items]) => (
              <optgroup key={group} label={group}>
                {items.map((s) => <option key={s} value={s}>{s}</option>)}
              </optgroup>
            ))}
            <option value="Other">Other</option>
          </select>
          {err("service")}
        </div>
      </div>
      <div className={styles.field}>
        <label htmlFor="message">Message *</label>
        <textarea {...field("message")} rows={5} />
        {err("message")}
      </div>

      {/* Spam trap: hidden from people, bots fill it in */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className={styles.trap} aria-hidden="true" />

      <button type="submit" className={styles.button} disabled={status.type === "loading"}>
        {status.type === "loading" ? "Sending…" : "Send enquiry"}
      </button>

      {status.type === "success" && <p className={styles.success} role="status">{status.text}</p>}
      {status.type === "error" && <p className={styles.failure} role="alert">{status.text}</p>}
    </form>
  );
}