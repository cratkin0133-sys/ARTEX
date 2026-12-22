"use client";

import * as React from "react";

import Link from "next/link";

import {
  CheckCircle2Icon,
  CircleAlertIcon,
  RadioTowerIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TargetIcon,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { t } from "@/i18n";
import { api } from "@/lib/api";
import { deriveReadiness, type ReadinessSummary } from "@/lib/readiness";
import type { Company, LLMProfile, Settings } from "@/lib/types";

type PageState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | {
      kind: "ready";
      companies: Company[];
      profiles: LLMProfile[];
      settings: Settings;
      llmConfigured: boolean;
      summary: ReadinessSummary;
    };

interface StepCardProps {
  complete: boolean;
  icon: React.ElementType;
  title: string;
  description: string;
  completeText: string;
  actionText: string;
  actionHref: string;
}

function StepCard({ complete, icon: Icon, title, description, completeText, actionText, actionHref }: StepCardProps) {
  return (
    <Card className="gap-4">
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
            <Icon className="size-5" />
          </div>
          <Badge variant={complete ? "secondary" : "outline"}>
            {complete ? (
              <CheckCircle2Icon className="text-emerald-600" />
            ) : (
              <CircleAlertIcon className="text-amber-600" />
            )}
            {complete ? t("Ready") : t("Action needed")}
          </Badge>
        </div>
        <div className="space-y-1">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="mt-auto">
        {complete ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle2Icon className="size-4 shrink-0 text-emerald-600" />
            {completeText}
          </p>
        ) : (
          <Button asChild className="w-full sm:w-auto">
            <Link href={actionHref}>{actionText}</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default function GettingStartedPage() {
  const [state, setState] = React.useState<PageState>({ kind: "loading" });
  const [savingCapture, setSavingCapture] = React.useState(false);
  const [captureError, setCaptureError] = React.useState("");

  const load = React.useCallback(async () => {
    setState({ kind: "loading" });
    try {
      const [profiles, companies, settings, stats] = await Promise.all([
        api.llmProfiles(),
        api.companies(),
        api.settings(),
        api.stats("global"),
      ]);
      setState({
        kind: "ready",
        profiles,
        companies,
        settings,
        llmConfigured: stats.llm_configured,
        summary: deriveReadiness({ profiles, companies, settings, llmConfigured: stats.llm_configured }),
      });
    } catch (error) {
      setState({
        kind: "error",
        message: error instanceof Error ? error.message : t("Unable to check setup readiness"),
      });
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const setTrafficCapture = async (enabled: boolean) => {
    if (state.kind !== "ready") return;
    setSavingCapture(true);
    setCaptureError("");
    try {
      const settings = await api.setSettings({ traffic_capture: enabled });
      setState({
        ...state,
        settings,
        summary: deriveReadiness({
          profiles: state.profiles,
          companies: state.companies,
          settings,
          llmConfigured: state.llmConfigured,
        }),
      });
    } catch (error) {
      setCaptureError(error instanceof Error ? error.message : t("Unable to update traffic capture"));
    } finally {
      setSavingCapture(false);
    }
  };

  if (state.kind === "loading") {
    return (
      <div role="status" className="flex min-h-[50vh] items-center justify-center text-muted-foreground">
        {t("Checking assessment readiness…")}
      </div>
    );
  }

  if (state.kind === "error") {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 py-12">
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>{t("Readiness check failed")}</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
        <Button type="button" variant="outline" className="self-start" onClick={() => void load()}>
          <RefreshCwIcon />
          {t("Retry")}
        </Button>
      </div>
    );
  }

  const { summary } = state;
  const progress = Math.round((summary.completedStepCount / summary.totalStepCount) * 100);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 py-2 md:py-6">
      <div className="space-y-3">
        <Badge variant="outline" className="w-fit">
          <SparklesIcon />
          {t("First assessment setup")}
        </Badge>
        <div className="space-y-2">
          <h1 className="font-semibold text-2xl tracking-tight md:text-3xl">
            {t("Get ARTEX ready for an assessment")}
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            {t(
              "Complete the required model and scope checks before launching. Traffic capture is recommended when HTTP evidence must prove a finding.",
            )}
          </p>
        </div>
        <div className="max-w-md space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>{t("Setup progress")}</span>
            <span className="text-muted-foreground tabular-nums">
              {t("{complete} of {total} complete", {
                complete: summary.completedStepCount,
                total: summary.totalStepCount,
              })}
            </span>
          </div>
          <Progress value={progress} aria-label={t("Setup progress")} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <StepCard
          complete={summary.llm.ready}
          icon={SparklesIcon}
          title={t("Connect the model")}
          description={t("Agents need one active LLM profile before they can plan or run an assessment.")}
          completeText={
            summary.llm.activeProfileName
              ? t("Active profile: {name}", { name: summary.llm.activeProfileName })
              : t("Configured")
          }
          actionText={t("Configure an LLM")}
          actionHref="/system/llm"
        />
        <StepCard
          complete={summary.scope.ready}
          icon={ShieldCheckIcon}
          title={t("Define authorized scope")}
          description={t(
            "Create a company and add only the domains, addresses, or networks you are authorized to test.",
          )}
          completeText={t("{rules} scope rules across {companies} companies", {
            rules: summary.scope.ruleCount,
            companies: summary.scope.companyCount,
          })}
          actionText={t("Add company and scope")}
          actionHref="/function/assets"
        />
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                <RadioTowerIcon className="size-5" />
              </div>
              <div className="space-y-1">
                <CardTitle>{t("Choose HTTP evidence capture")}</CardTitle>
                <CardDescription>
                  {t(
                    "Enable capture when requests and responses should be attached to findings. You can change this later in System settings.",
                  )}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border px-3 py-2">
              <Switch
                id="readiness-traffic-capture"
                checked={summary.trafficCapture}
                disabled={savingCapture}
                onCheckedChange={(enabled) => void setTrafficCapture(enabled)}
              />
              <label htmlFor="readiness-traffic-capture" className="whitespace-nowrap text-sm">
                {summary.trafficCapture ? t("Capture on") : t("Capture off")}
              </label>
            </div>
          </div>
        </CardHeader>
        {captureError && (
          <CardContent>
            <p role="alert" className="text-destructive text-sm">
              {captureError}
            </p>
          </CardContent>
        )}
      </Card>

      <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <TargetIcon className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-medium">
              {summary.requiredStepsComplete
                ? t("ARTEX is ready to create a task")
                : t("Finish the required checks to launch safely")}
            </p>
            <p className="text-muted-foreground text-sm">
              {summary.requiredStepsComplete
                ? t("Review the effective scope and model again before starting the assessment.")
                : t("A runnable task needs both an active model and explicit authorized scope.")}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <Button variant="ghost" asChild>
            <Link href="/function/tasks">{t("View tasks")}</Link>
          </Button>
          <Button disabled={!summary.requiredStepsComplete} asChild={summary.requiredStepsComplete}>
            {summary.requiredStepsComplete ? (
              <Link href="/function/tasks?create=1">{t("Create first task")}</Link>
            ) : (
              t("Complete setup first")
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
