/**
 * Dashboard Page
 * Trang tổng quan với thống kê sử dụng - Redesigned with Shadcn UI
 */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { MessageSquare, Image, ArrowUpRight, Video } from "lucide-react";
import toast from "react-hot-toast";

import { userService } from "@/services";
import { DashboardStats, ChatSession, GeneratedImage } from "@/types";
import { Loading } from "@/components";
import { formatNumber, formatRelativeTime } from "@/utils/helpers";

// Shadcn UI Components
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  const t = useTranslations();
  const locale = useLocale();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentChats, setRecentChats] = useState<ChatSession[]>([]);
  const [recentImages, setRecentImages] = useState<GeneratedImage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchData = async () => {
      try {
        const response = await userService.getDashboard();
        const dashboardData = response.data;

        if (!mounted) return;

        setStats({
          ...dashboardData.stats,
          usage: dashboardData.usage,
          quota: dashboardData.quota,
          plan: dashboardData.plan,
          imageUsage: dashboardData.usage?.imageUsage || {
            used: dashboardData.usage?.images?.used || 0,
            limit: dashboardData.usage?.images?.limit || 5,
          },
        } as any);
        setRecentChats(dashboardData.recentChats || []);
        setRecentImages(dashboardData.recentImages || []);
      } catch (error) {
        if (!mounted) return;
        toast.error(t("errors.loadFailed"));
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loading size="lg" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-muted-foreground">{t("dashboard.noData")}</p>
      </div>
    );
  }

  const imageUsed = stats.imageUsage?.used || stats.usage?.images?.count || 0;
  const imageLimit = stats.imageUsage?.limit || stats.usage?.images?.limit || 5;
  const imageRemaining = Math.max(0, imageLimit - imageUsed);
  const usagePercent = Math.min(100, (imageUsed / imageLimit) * 100);

  // Chat usage
  const chatUsage = stats.usage?.chatRequests;
  const chatUsed = chatUsage?.used || 0;
  const chatLimit = chatUsage?.limit || 50;
  const chatIsUnlimited = chatUsage?.isUnlimited || chatLimit === -1;
  const chatRemaining = chatIsUnlimited
    ? Infinity
    : Math.max(0, chatLimit - chatUsed);
  const chatPercent = chatIsUnlimited
    ? 0
    : Math.min(100, (chatUsed / chatLimit) * 100);

  return (
    <div className="space-y-6 sm:space-y-8 p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      {/* Image Usage Banner */}
      <Card className="relative overflow-hidden border-0 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium text-blue-100">
                {t("dashboard.imageUsageRemaining")}
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold">{imageRemaining}</span>
                <span className="text-lg text-blue-200">/ {imageLimit}</span>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span className="text-sm text-blue-100">
                  {t("dashboard.currentPlan")}:
                </span>
                <Badge
                  variant="secondary"
                  className="bg-white/20 text-white hover:bg-white/30 capitalize"
                >
                  {stats.plan || "Free"}
                </Badge>
              </div>
            </div>
            <div className="flex flex-col items-end gap-3">
              <div className="rounded-2xl bg-white/10 p-4">
                <Image className="h-12 w-12 text-white/70" />
              </div>
              {usagePercent > 80 && (
                <Button
                  asChild
                  variant="secondary"
                  size="sm"
                  className="bg-white text-blue-600 hover:bg-blue-50"
                >
                  <Link href="/dashboard/billing">
                    {t("dashboard.upgradeNow")}
                  </Link>
                </Button>
              )}
            </div>
          </div>
          {/* Progress bar */}
          <div className="mt-6 space-y-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${usagePercent}%` }}
              />
            </div>
            <p className="text-xs text-blue-100">
              {t("dashboard.usedCount", { count: imageUsed })}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">
          {t("dashboard.title")}
        </h1>
        <p className="text-muted-foreground">{t("dashboard.overviewDesc")}</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title={t("dashboard.totalChats")}
          value={formatNumber(stats.totalChats || stats.stats?.totalChats || 0)}
          icon={<MessageSquare className="h-5 w-5 text-primary" />}
        />
        <StatsCard
          title={t("dashboard.totalImages")}
          value={formatNumber(
            stats.totalImages || stats.stats?.totalImages || 0
          )}
          icon={<Image className="h-5 w-5 text-violet-500" />}
        />
        <StatsCard
          title={t("dashboard.chatUsageRemaining")}
          value={chatIsUnlimited ? "∞" : `${chatRemaining} / ${chatLimit}`}
          icon={<MessageSquare className="h-5 w-5 text-green-500" />}
        />
        <StatsCard
          title={t("dashboard.imageUsageRemaining")}
          value={`${imageRemaining} / ${imageLimit}`}
          icon={<Image className="h-5 w-5 text-purple-500" />}
        />
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 sm:grid-cols-2">
        <QuickActionCard
          title={t("dashboard.chatWithAI")}
          description={t("dashboard.startNewConversation")}
          href="/dashboard/ai/chat"
          icon={<MessageSquare className="h-6 w-6" />}
          variant="primary"
        />
        <QuickActionCard
          title={t("dashboard.createImages")}
          description={t("dashboard.createImageFromText")}
          href="/dashboard/ai/image"
          icon={<Image className="h-6 w-6" />}
          variant="violet"
        />
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Chats */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-base font-semibold">
              {t("dashboard.recentConversations")}
            </CardTitle>
            <Button asChild variant="link" className="h-auto p-0 text-sm">
              <Link href="/dashboard/ai/chat">{t("common.viewAll")}</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentChats.length > 0 ? (
              recentChats.slice(0, 5).map((chat) => (
                <Link
                  key={chat._id}
                  href={`/dashboard/ai/chat?session=${chat._id}`}
                  className="flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <MessageSquare className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <p className="truncate font-medium">
                      {chat.title || t("dashboard.newConversation")}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {formatRelativeTime(chat.updatedAt)}
                    </p>
                  </div>
                </Link>
              ))
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                {t("dashboard.noConversationsYet")}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Images */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-base font-semibold">
              {t("dashboard.recentImages")}
            </CardTitle>
            <Button asChild variant="link" className="h-auto p-0 text-sm">
              <Link href="/dashboard/history/image">{t("common.viewAll")}</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3">
              {recentImages.length > 0 ? (
                recentImages.slice(0, 6).map((image) => (
                  <div
                    key={image._id}
                    className="group relative aspect-square overflow-hidden rounded-lg bg-muted"
                  >
                    <img
                      src={image.url || image.resultUrl || ""}
                      alt={image.prompt}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                ))
              ) : (
                <div className="col-span-3 py-8 text-center text-muted-foreground">
                  {t("dashboard.noImagesYet")}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Stats Card Component với Shadcn UI
function StatsCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
            {icon}
          </div>
        </div>
        <div className="mt-4 space-y-1">
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-muted-foreground">{title}</p>
        </div>
      </CardContent>
    </Card>
  );
}

// Quick Action Card Component với Shadcn UI
function QuickActionCard({
  title,
  description,
  href,
  icon,
  variant,
}: {
  title: string;
  description: string;
  href: string;
  icon: React.ReactNode;
  variant: "primary" | "violet" | "purple";
}) {
  const iconStyles = {
    primary: "bg-primary/10 text-primary",
    violet: "bg-violet-100 text-violet-600",
    purple: "bg-purple-100 text-purple-600",
  };

  return (
    <Link href={href}>
      <Card className="group cursor-pointer transition-all duration-200 hover:shadow-md hover:border-primary/20">
        <CardContent className="flex items-center gap-4 p-5">
          <div className={`rounded-xl p-3 ${iconStyles[variant]}`}>{icon}</div>
          <div className="flex-1 space-y-0.5">
            <p className="font-medium">{title}</p>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          <ArrowUpRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </CardContent>
      </Card>
    </Link>
  );
}
