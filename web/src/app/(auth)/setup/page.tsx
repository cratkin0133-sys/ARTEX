"use client";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { ShieldCheckIcon } from "lucide-react";

import { TermsDialog } from "@/app/(auth)/_components/terms-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { t } from "@/i18n";
import { ApiError, api } from "@/lib/api";
import { auth } from "@/lib/auth";
import { acceptCurrentTerms, hasAcceptedCurrentTerms, TERMS_VERSION } from "@/lib/terms.client";

type SetupFieldErrors = {
  setupToken?: string;
  password?: string;
  confirm?: string;
};

export default function SetupPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<SetupFieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [termsPreviouslyAccepted, setTermsPreviouslyAccepted] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  // when the initialization state cannot be fetched, do not default to "not initialized" — that would show the setup form to an
  // instance that already has a password, and following it would overwrite the original. Close the entrance instead.
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const accepted = hasAcceptedCurrentTerms();
    setAgreed(accepted);
    setTermsPreviouslyAccepted(accepted);
    api
      .authStatus()
      .then(({ initialized }) => {
        if (initialized) router.replace("/login");
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : t("Unable to connect to the backend service"));
        setUnavailable(true);
      })
      .finally(() => setChecking(false));
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextFieldErrors: SetupFieldErrors = {};
    if (password.length < 12) {
      nextFieldErrors.password = t("Password must be at least 12 characters");
    }
    if (password !== confirm) {
      nextFieldErrors.confirm = t("The two passwords do not match");
    }
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setError("");
      return;
    }
    setLoading(true);
    setError("");
    setFieldErrors({});
    try {
      const { token } = await api.initPassword(password, setupToken.trim());
      auth.setToken(token);
      acceptCurrentTerms();
      router.replace("/getting-started");
    } catch (err) {
      const message = err instanceof Error ? err.message : t("Initialization failed");
      if (err instanceof ApiError && err.status === 400) {
        setFieldErrors({ password: message });
      } else if (err instanceof ApiError && err.status === 403 && /setup token/i.test(message)) {
        setFieldErrors({ setupToken: message });
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  const clearFieldError = (field: keyof SetupFieldErrors) => {
    setFieldErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const agreeToTerms = () => {
    acceptCurrentTerms();
    setAgreed(true);
    setTermsPreviouslyAccepted(true);
    setError("");
  };

  if (checking) {
    return (
      <div
        role="status"
        className="flex min-h-dvh items-center justify-center text-muted-foreground"
        suppressHydrationWarning
      >
        {t("Checking server initialization…")}
      </div>
    );
  }

  const [agreeBefore, agreeAfter = ""] = t("I have read and agree to {terms}").split("{terms}");
  return (
    <div className="flex h-dvh">
      {/* Left panel */}
      <div className="hidden flex-col items-center justify-center bg-primary p-12 text-center lg:flex lg:w-1/3">
        <div className="relative flex items-center justify-center">
          <div className="absolute size-80 rounded-full border border-primary-foreground/10" />
          <div className="absolute size-60 rounded-full border border-primary-foreground/15" />
          <div className="absolute size-40 rounded-full border border-primary-foreground/20" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <picture className="contents">
            <source srcSet="/logo.webp" type="image/webp" />
            <img src="/logo.png" alt="ARTEX" width={160} height={160} className="relative brightness-0 invert" />
          </picture>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex w-full items-center justify-center bg-background p-8 lg:w-2/3">
        <div className="w-full max-w-md space-y-10 py-24 lg:py-32">
          <div className="space-y-4 text-center">
            <h2 className="text-2xl font-medium tracking-tight">
              {unavailable ? t("Cannot confirm initialization state") : t("Set initial password")}
            </h2>
            <p className="mx-auto max-w-xl text-muted-foreground">
              {unavailable
                ? t(
                    "The backend or database is temporarily unavailable. To avoid overwriting a password already set on this instance, setup is temporarily closed — restore the service and try again.",
                  )
                : t(
                    "First time using ARTEX? Enter the setup token from the server log, then set a login password for the account (at least 12 characters)",
                  )}
            </p>
          </div>
          {unavailable ? (
            <div className="flex flex-col gap-4">
              {error && (
                <p id="setup-error" role="alert" className="text-center text-destructive text-sm">
                  {error}
                </p>
              )}
              <Button type="button" className="w-full" onClick={() => window.location.reload()}>
                {t("Retry")}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4" aria-busy={loading}>
              <div className="space-y-1.5">
                <Label htmlFor="setup-token">{t("Setup token")}</Label>
                <Input
                  id="setup-token"
                  value={setupToken}
                  onChange={(e) => {
                    setSetupToken(e.target.value);
                    clearFieldError("setupToken");
                  }}
                  placeholder={t("Printed in the server log at startup")}
                  autoFocus
                  autoComplete="off"
                  aria-invalid={fieldErrors.setupToken ? true : undefined}
                  aria-describedby={fieldErrors.setupToken ? "setup-token-error" : undefined}
                />
                {fieldErrors.setupToken && (
                  <p id="setup-token-error" role="alert" className="text-destructive text-sm">
                    {fieldErrors.setupToken}
                  </p>
                )}
                <details className="rounded-md border bg-muted/30 px-3 py-2 text-muted-foreground text-xs">
                  <summary className="cursor-pointer font-medium text-foreground">
                    {t("Where do I find the setup token?")}
                  </summary>
                  <p className="mt-2">{t("For Docker Compose, run:")}</p>
                  <code className="mt-1 block overflow-x-auto rounded bg-background px-2 py-1 text-foreground">
                    docker compose logs artex | grep &quot;Setup token&quot;
                  </code>
                </details>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">{t("New password")}</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError("password");
                  }}
                  placeholder={t("At least 12 characters")}
                  autoComplete="new-password"
                  aria-invalid={fieldErrors.password ? true : undefined}
                  aria-describedby={fieldErrors.password ? "password-error" : undefined}
                />
                {fieldErrors.password && (
                  <p id="password-error" role="alert" className="text-destructive text-sm">
                    {fieldErrors.password}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm">{t("Confirm password")}</Label>
                <Input
                  id="confirm"
                  type="password"
                  value={confirm}
                  onChange={(e) => {
                    setConfirm(e.target.value);
                    clearFieldError("confirm");
                  }}
                  placeholder={t("Enter the password again")}
                  autoComplete="new-password"
                  aria-invalid={fieldErrors.confirm ? true : undefined}
                  aria-describedby={fieldErrors.confirm ? "confirm-error" : undefined}
                />
                {fieldErrors.confirm && (
                  <p id="confirm-error" role="alert" className="text-destructive text-sm">
                    {fieldErrors.confirm}
                  </p>
                )}
              </div>
              {termsPreviouslyAccepted ? (
                <div className="flex items-center gap-2 rounded-md border bg-muted/30 px-3 py-2 text-muted-foreground text-sm">
                  <ShieldCheckIcon className="size-4 shrink-0 text-emerald-600" />
                  <span className="flex-1">
                    {t("Terms {version} accepted on this browser", { version: TERMS_VERSION })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTermsOpen(true)}
                    className="font-medium text-primary hover:underline"
                  >
                    {t("Review")}
                  </button>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="setup-agree-terms"
                    checked={agreed}
                    onCheckedChange={(value) => setAgreed(value === true)}
                    className="mt-0.5"
                  />
                  <Label
                    htmlFor="setup-agree-terms"
                    className="text-sm font-normal leading-relaxed text-muted-foreground"
                  >
                    {agreeBefore}
                    <button
                      type="button"
                      onClick={() => setTermsOpen(true)}
                      className="mx-0.5 font-medium text-primary underline-offset-4 hover:underline"
                    >
                      {t("Terms of Use")}
                    </button>
                    {agreeAfter}
                  </Label>
                </div>
              )}
              {error && (
                <p id="setup-error" role="alert" className="text-destructive text-sm">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                className="w-full"
                disabled={loading || !setupToken.trim() || !password || !confirm || !agreed}
              >
                {loading ? t("Saving...") : t("Set password and sign in")}
              </Button>
            </form>
          )}
        </div>
      </div>
      <TermsDialog open={termsOpen} onOpenChange={setTermsOpen} onAgree={agreeToTerms} />
    </div>
  );
}
