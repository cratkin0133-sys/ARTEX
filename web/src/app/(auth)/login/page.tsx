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

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [termsPreviouslyAccepted, setTermsPreviouslyAccepted] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);

  useEffect(() => {
    const accepted = hasAcceptedCurrentTerms();
    setAgreed(accepted);
    setTermsPreviouslyAccepted(accepted);

    const token = auth.getToken();
    if (token) {
      auth.setToken(token);
      window.location.replace("/getting-started");
      return;
    }
    api
      .authStatus()
      .then(({ initialized }) => {
        if (!initialized) router.replace("/setup");
      })
      .catch(() => setError(t("Unable to connect to the backend service")))
      .finally(() => setChecking(false));
  }, [router]);

  const agreeToTerms = () => {
    acceptCurrentTerms();
    setAgreed(true);
    setTermsPreviouslyAccepted(true);
    setError("");
  };

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!agreed) {
      setError(t("Please read and agree to the Terms of Use first"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { token } = await api.login("ARTEX", password);
      auth.setToken(token);
      acceptCurrentTerms();
      window.location.replace("/getting-started");
    } catch (loginError) {
      if (loginError instanceof ApiError && loginError.status === 401) setError(t("Incorrect password"));
      else setError(loginError instanceof Error ? loginError.message : t("Unable to connect to the backend service"));
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div
        role="status"
        className="flex min-h-dvh items-center justify-center text-muted-foreground"
        suppressHydrationWarning
      >
        {t("Checking login state…")}
      </div>
    );
  }

  const [agreeBefore, agreeAfter = ""] = t("I have read and agree to {terms}").split("{terms}");
  const errorId = error ? "login-error" : undefined;

  return (
    <div className="flex h-dvh">
      <div className="hidden flex-col items-center justify-center bg-primary p-12 text-center lg:flex lg:w-1/3">
        <div className="relative flex items-center justify-center">
          <div className="absolute size-80 rounded-full border border-primary-foreground/10" />
          <div className="absolute size-60 rounded-full border border-primary-foreground/15" />
          <div className="absolute size-40 rounded-full border border-primary-foreground/20" />
          <picture className="contents">
            <source srcSet="/logo.webp" type="image/webp" />
            <img src="/logo.png" alt="ARTEX" width={160} height={160} className="relative brightness-0 invert" />
          </picture>
        </div>
      </div>

      <div className="flex w-full items-center justify-center bg-background p-8 lg:w-2/3">
        <div className="w-full max-w-md space-y-8 py-24 lg:py-32">
          <div className="space-y-3 text-center">
            <h1 className="text-2xl font-medium tracking-tight">{t("Sign in")}</h1>
            <p className="mx-auto max-w-xl text-muted-foreground">
              {t("Enter the ARTEX administrator password to continue")}
            </p>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" aria-busy={loading}>
            <div className="space-y-1.5">
              <Label htmlFor="password">{t("Administrator password")}</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={t("Enter your password")}
                autoFocus
                autoComplete="current-password"
                aria-invalid={error ? true : undefined}
                aria-describedby={errorId}
              />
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
                  id="agree-terms"
                  checked={agreed}
                  onCheckedChange={(value) => setAgreed(value === true)}
                  className="mt-0.5"
                />
                <Label htmlFor="agree-terms" className="text-sm font-normal leading-relaxed text-muted-foreground">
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
              <p id="login-error" role="alert" className="text-destructive text-sm">
                {error}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={loading || !password || !agreed}>
              {loading ? t("Signing in...") : t("Sign in")}
            </Button>
          </form>
        </div>
      </div>

      <TermsDialog open={termsOpen} onOpenChange={setTermsOpen} onAgree={agreeToTerms} />
    </div>
  );
}
