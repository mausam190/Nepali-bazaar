"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage, validateAuthFields, type AuthErrors, type AuthMode } from "@/lib/auth";

const inputClass = "mt-2 block min-h-12 w-full rounded-xl border border-stone-300 px-4 py-3 outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/20";

export function AuthForm({ mode, nextPath, confirmationError = false }: { mode: AuthMode; nextPath: string; confirmationError?: boolean }) {
  const signup = mode === "signup";
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<AuthErrors>({});
  const [message, setMessage] = useState(confirmationError ? "The confirmation link could not be verified. It may have expired or already been used. If your email is confirmed, log in below." : "");
  const [confirmationSent, setConfirmationSent] = useState(false);
  const submitting = useRef(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = new FormData(event.currentTarget);
    const fields = { email: String(form.get("email") ?? "").trim(), password: String(form.get("password") ?? ""), fullName: String(form.get("fullName") ?? "").trim() };
    const nextErrors = validateAuthFields(mode, fields);
    setErrors(nextErrors);
    setMessage("");
    if (Object.keys(nextErrors).length) {
      const field = ["fullName", "email", "password"].find((name) => nextErrors[name as keyof AuthErrors]);
      (event.currentTarget.elements.namedItem(field ?? "") as HTMLElement | null)?.focus();
      return;
    }
    submitting.current = true;
    setPending(true);
    try {
      const supabase = createClient();
      if (signup) {
        const callback = new URL("/auth/callback", window.location.origin);
        callback.searchParams.set("next", nextPath);
        const { data, error } = await supabase.auth.signUp({ email: fields.email, password: fields.password, options: { data: { full_name: fields.fullName }, emailRedirectTo: callback.toString() } });
        if (error) { setMessage(authErrorMessage(error.code)); return; }
        if (!data.session) { setConfirmationSent(true); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: fields.email, password: fields.password });
        if (error) { setMessage(authErrorMessage(error.code)); return; }
      }
      router.replace(nextPath);
      router.refresh();
    } catch { setMessage("We could not connect. Please try again."); }
    finally { submitting.current = false; setPending(false); }
  }

  return (
    <section className="mx-auto w-full max-w-lg px-4 py-10 sm:px-6 sm:py-16">
      <div className="rounded-3xl border border-stone-200 bg-white p-6 sm:p-8">
        <h1 className="text-3xl font-semibold tracking-tight">{signup ? "Create an account" : "Welcome back"}</h1>
        <p className="mt-3 leading-6 text-stone-600">{signup ? "Keep your future orders together in one place." : "Log in to see your orders and shop with your account."}</p>
        {confirmationSent ? (
          <div role="status" className="mt-6 rounded-xl bg-emerald-50 p-5 text-emerald-950"><h2 className="font-semibold">Check your email</h2><p className="mt-2 text-sm leading-6">If this address can be registered, we’ve sent a confirmation link. Open it to confirm your email, then log in.</p><Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Go to login</Link></div>
        ) : (
          <form onSubmit={submit} noValidate aria-busy={pending} className="mt-7">
            <fieldset disabled={pending} className="space-y-5 disabled:opacity-70">
              <legend className="sr-only">{signup ? "Account details" : "Login details"}</legend>
              {signup ? <div><label htmlFor="auth-name" className="font-medium">Full name</label><input id="auth-name" name="fullName" autoComplete="name" required maxLength={100} className={inputClass} aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "auth-name-error" : undefined} />{errors.fullName ? <p id="auth-name-error" className="mt-2 text-sm text-red-700">{errors.fullName}</p> : null}</div> : null}
              <div><label htmlFor="auth-email" className="font-medium">Email</label><input id="auth-email" name="email" type="email" autoComplete="email" autoCapitalize="none" required maxLength={254} className={inputClass} aria-invalid={!!errors.email} aria-describedby={errors.email ? "auth-email-error" : undefined} />{errors.email ? <p id="auth-email-error" className="mt-2 text-sm text-red-700">{errors.email}</p> : null}</div>
              <div><label htmlFor="auth-password" className="font-medium">Password</label><input id="auth-password" name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required maxLength={128} minLength={signup ? 8 : undefined} className={inputClass} aria-invalid={!!errors.password} aria-describedby={errors.password ? "auth-password-error" : signup ? "auth-password-hint" : undefined} />{signup ? <p id="auth-password-hint" className="mt-2 text-sm text-stone-600">Use at least 8 characters.</p> : null}{errors.password ? <p id="auth-password-error" className="mt-2 text-sm text-red-700">{errors.password}</p> : null}</div>
            </fieldset>
            {message ? <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{message}</p> : null}
            {Object.keys(errors).length ? <p role="alert" className="mt-4 text-sm text-red-700">Please correct the highlighted fields.</p> : null}
            <button type="submit" disabled={pending} className="mt-6 min-h-12 w-full rounded-xl bg-emerald-900 px-5 py-3 font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800 disabled:opacity-50">{pending ? "Please wait…" : signup ? "Create account" : "Log in"}</button>
          </form>
        )}
        <p className="mt-6 text-sm text-stone-600">{signup ? "Already have an account?" : "New to the shop?"} <Link href={`${signup ? "/login" : "/signup"}?next=${encodeURIComponent(nextPath)}`} className="font-semibold text-emerald-900 underline underline-offset-4">{signup ? "Log in" : "Create an account"}</Link></p>
      </div>
      <p className="mt-5 text-center text-sm text-stone-600">You can also <Link href="/" className="text-emerald-900 underline underline-offset-4">continue shopping as a guest</Link>.</p>
    </section>
  );
}
