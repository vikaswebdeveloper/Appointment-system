"use client";

import { Eye, EyeOff, KeyRound, Mail, MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getSession, signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { safeRedirectPath } from "@/lib/security";

function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className="pr-11" />
      <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function GoogleButton({ callbackUrl }: { callbackUrl: string }) {
  return (
    <>
      <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => signIn("google", { callbackUrl })}>
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
          <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
          <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.5 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24z" />
          <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.8V6.5H1.4a12 12 0 0 0 0 11l4-3.1z" />
          <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.5l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
        </svg>
        Continue with Google
      </Button>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
    </>
  );
}

export function LoginForm({ google }: { google: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();
  const callbackUrl = safeRedirectPath(sp.get("callbackUrl"), "");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const err = sp.get("error");
    if (err === "OwnerPasswordOnly") toast.error("The owner account signs in with its email and password.");
    else if (err === "AccessDenied") toast.error("Google sign-in was not allowed for this account.");
  }, [sp]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setLoading(true);
    const res = await signIn("credentials", { email: String(f.get("email")), password: String(f.get("password")), redirect: false });
    if (!res || res.error) {
      setLoading(false);
      toast.error(res?.error === "TooManyAttempts" ? "Too many login attempts. Please wait 15 minutes and try again." : "Invalid email or password");
      return;
    }
    const session = await getSession();
    toast.success(`Welcome back, ${session?.user?.name?.split(" ")[0] ?? ""}!`);
    router.replace(callbackUrl || (session?.user?.role === "OWNER" ? "/dashboard" : "/account/bookings"));
  }

  return (
    <div className="enter-stagger space-y-5">
      <div>
        <h1 className="text-4xl">Welcome back</h1>
        <p className="mt-2 text-muted-foreground">Log in to manage your bookings.</p>
      </div>
      {google && (
        <div className="space-y-5">
          <GoogleButton callbackUrl={callbackUrl || "/account/bookings"} />
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email">
          <Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
        </Field>
        <Field label="Password">
          <PasswordInput name="password" required autoComplete="current-password" placeholder="••••••••" />
        </Field>
        <div className="text-right text-sm">
          <Link href="/forgot-password" className="text-primary underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Log in
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link href={callbackUrl ? `/register?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/register"} className="font-medium text-primary underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export function RegisterForm({ google }: { google: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();
  const callbackUrl = safeRedirectPath(sp.get("callbackUrl"), "/account/bookings");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== String(f.get("confirm"))) return void toast.error("Passwords do not match");
    setLoading(true);
    const body = { name: String(f.get("name")), email: String(f.get("email")), phone: String(f.get("phone") ?? ""), password };
    const res = await fetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLoading(false);
      return void toast.error(json.error || "Could not create account");
    }
    await signIn("credentials", { email: body.email, password, redirect: false });
    toast.success("Account created!");
    router.replace(callbackUrl);
  }

  return (
    <div className="enter-stagger space-y-5">
      <div>
        <h1 className="text-4xl">Create your account</h1>
        <p className="mt-2 text-muted-foreground">It takes 30 seconds and it&apos;s free.</p>
      </div>
      {google && (
        <div className="space-y-5">
          <GoogleButton callbackUrl={callbackUrl} />
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name">
          <Input name="name" required minLength={2} autoComplete="name" placeholder="Jane Doe" />
        </Field>
        <Field label="Email">
          <Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
        </Field>
        <Field label="Phone (optional)">
          <Input name="phone" type="tel" autoComplete="tel" placeholder="+91 98xxxxxx" />
        </Field>
        <Field label="Password" hint="Password must be 8+ characters and include a letter and a number.">
          <PasswordInput name="password" required minLength={8} maxLength={72} autoComplete="new-password" placeholder="Min 8 characters" />
        </Field>
        <Field label="Confirm password">
          <PasswordInput name="confirm" required autoComplete="new-password" placeholder="Repeat password" />
        </Field>
        <p className="text-xs text-muted-foreground">
          By creating an account you agree to our{" "}
          <Link href="/legal/terms" className="underline">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/legal/privacy" className="underline">
            Privacy Policy
          </Link>
          .
        </p>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Create account
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

export function ForgotForm() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email"));
    setLoading(true);
    const res = await fetch("/api/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const json = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) return void toast.error(json.error || "Something went wrong");
    setSent(true);
  }

  if (sent) {
    return (
      <div className="enter-stagger space-y-4">
        <MailCheck className="h-10 w-10 text-success" />
        <h1 className="text-4xl">Check your inbox</h1>
        <p className="text-muted-foreground">If an account exists for that email, we&apos;ve sent a reset link. It expires in 30 minutes.</p>
        <Link href="/login" className="inline-block text-sm font-medium text-primary underline">
          Back to login
        </Link>
      </div>
    );
  }
  return (
    <div className="enter-stagger space-y-5">
      <span className="bg-brand flex h-12 w-12 items-center justify-center rounded-lg">
        <Mail className="h-6 w-6" />
      </span>
      <div>
        <h1 className="text-4xl">Forgot password?</h1>
        <p className="mt-2 text-muted-foreground">Enter your email and we&apos;ll send you a reset link.</p>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email">
          <Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Send reset link
        </Button>
      </form>
      <Link href="/login" className="inline-block text-sm font-medium text-primary underline">
        Back to login
      </Link>
    </div>
  );
}

export function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== String(f.get("confirm"))) return void toast.error("Passwords do not match");
    setLoading(true);
    const res = await fetch("/api/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
    const json = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) return void toast.error(json.error || "Could not reset password");
    toast.success("Password updated. Please log in.");
    router.push("/login");
  }

  return (
    <div className="enter-stagger space-y-5">
      <span className="bg-brand flex h-12 w-12 items-center justify-center rounded-lg">
        <KeyRound className="h-6 w-6" />
      </span>
      <h1 className="text-4xl">Set a new password</h1>
      {!token && <div className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-danger">This reset link is missing its token. Request a new one.</div>}
      <form onSubmit={submit} className="space-y-4">
        <Field label="New password" hint="Password must be 8+ characters and include a letter and a number">
          <PasswordInput name="password" required minLength={8} maxLength={72} autoComplete="new-password" placeholder="Min 8 characters" />
        </Field>
        <Field label="Confirm password">
          <PasswordInput name="confirm" required autoComplete="new-password" placeholder="Repeat password" />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={loading} disabled={!token}>
          Update password
        </Button>
      </form>
    </div>
  );
}
