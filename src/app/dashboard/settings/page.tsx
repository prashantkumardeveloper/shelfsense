"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import {
  Bell,
  Building2,
  KeyRound,
  Loader2,
  Mail,
  Palette,
  Phone,
  Save,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { siteConfig } from "@/config/site";

interface ProfileData {
  id: string;
  name: string;
  email: string;
  role: string;
  businessName: string;
  currency: string;
  businessAddress: string;
  defaultLowStockThreshold: number;
  notificationPreferences: {
    lowStockAlerts: boolean;
    outOfStockAlerts: boolean;
    criticalRestockAlerts: boolean;
    weeklyDigest: boolean;
  };
}

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [profile, setProfile] = React.useState<ProfileData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [changingPass, setChangingPass] = React.useState(false);

  React.useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setProfile(data.profile);
        }
      } catch {
        toast.error("Failed to load profile settings");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          businessName: profile.businessName,
          currency: profile.currency,
          businessAddress: profile.businessAddress,
          defaultLowStockThreshold: Number(profile.defaultLowStockThreshold),
          notificationPreferences: profile.notificationPreferences,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not update settings");
        return;
      }
      toast.success("Profile and business settings saved");
    } catch {
      toast.error("Network error saving settings");
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setChangingPass(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to update password");
        return;
      }
      toast.success("Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
    } catch {
      toast.error("Network error updating password");
    } finally {
      setChangingPass(false);
    }
  }

  if (loading || !profile) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Settings &amp; Profile
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure your user profile, retail store preferences, theme, and alert rules.
        </p>
      </div>

      <form onSubmit={saveProfile} className="space-y-6">
        {/* User Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-primary" />
              User Profile
            </CardTitle>
            <CardDescription>Personal identity and account role</CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="profName">Full Name</Label>
              <Input
                id="profName"
                value={profile.name}
                onChange={(e) =>
                  setProfile({ ...profile, name: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profEmail">Email Address</Label>
              <Input id="profEmail" value={profile.email} disabled />
            </div>
            <div>
              <span className="text-xs text-muted-foreground mr-2">
                Assigned Role:
              </span>
              <Badge variant="info" className="capitalize">
                {profile.role}
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Business Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4 text-primary" />
              Business Information
            </CardTitle>
            <CardDescription>
              Store metadata and inventory defaults
            </CardDescription>
          </CardHeader>
          <CardContent className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="bizName">Business / Store Name</Label>
              <Input
                id="bizName"
                value={profile.businessName}
                onChange={(e) =>
                  setProfile({ ...profile, businessName: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Reporting Currency</Label>
              <Select
                value={profile.currency}
                onValueChange={(v) => setProfile({ ...profile, currency: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD ($)</SelectItem>
                  <SelectItem value="INR">INR (₹)</SelectItem>
                  <SelectItem value="EUR">EUR (€)</SelectItem>
                  <SelectItem value="GBP">GBP (£)</SelectItem>
                  <SelectItem value="CAD">CAD ($)</SelectItem>
                  <SelectItem value="AUD">AUD ($)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bizAddr">Business Address</Label>
              <Input
                id="bizAddr"
                value={profile.businessAddress}
                onChange={(e) =>
                  setProfile({ ...profile, businessAddress: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lowThreshold">Default Low-Stock Threshold</Label>
              <Input
                id="lowThreshold"
                type="number"
                min={1}
                value={profile.defaultLowStockThreshold}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    defaultLowStockThreshold: Number(e.target.value) || 10,
                  })
                }
              />
            </div>
          </CardContent>
        </Card>

        {/* Notification Preferences */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-primary" />
              Notification Preferences
            </CardTitle>
            <CardDescription>
              Choose which operational inventory alerts appear in your feed
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              {
                key: "lowStockAlerts" as const,
                title: "Low Stock Warnings",
                desc: "Alert when a SKU drops at or below its minimum stock level.",
              },
              {
                key: "outOfStockAlerts" as const,
                title: "Out of Stock Alerts",
                desc: "Immediate critical notification when stock reaches zero.",
              },
              {
                key: "criticalRestockAlerts" as const,
                title: "Critical Restock Advisor Alerts",
                desc: "Highlight urgent purchase orders inside lead-time risk.",
              },
              {
                key: "weeklyDigest" as const,
                title: "Weekly Demand Summary",
                desc: "Receive weekly forecast vs actual performance summaries.",
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 rounded-lg border border-border p-3.5"
              >
                <div>
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <Switch
                  checked={profile.notificationPreferences[item.key]}
                  onCheckedChange={(checked) =>
                    setProfile({
                      ...profile,
                      notificationPreferences: {
                        ...profile.notificationPreferences,
                        [item.key]: checked,
                      },
                    })
                  }
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Theme Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Palette className="h-4 w-4 text-primary" />
              Theme Settings
            </CardTitle>
            <CardDescription>
              Customize the ShelfSense dashboard appearance
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {(["light", "dark", "system"] as const).map((t) => (
              <Button
                key={t}
                type="button"
                variant={theme === t ? "default" : "outline"}
                onClick={() => setTheme(t)}
                className="capitalize"
              >
                {t} Mode
              </Button>
            ))}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Preferences
          </Button>
        </div>
      </form>

      {/* Account Security (Change Password) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4 text-primary" />
            Account Security
          </CardTitle>
          <CardDescription>Update your account password</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordChange} className="grid sm:grid-cols-3 gap-4 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="curPass">Current Password</Label>
              <Input
                id="curPass"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="newPass">New Password</Label>
              <Input
                id="newPass"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <Button type="submit" variant="outline" disabled={changingPass}>
              {changingPass && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Developer & Support Footer Card */}
      <Card className="bg-muted/40">
        <CardHeader>
          <CardTitle className="text-base">
            Platform Support &amp; Developer Info
          </CardTitle>
          <CardDescription>
            Developed by {siteConfig.developer.name} ({siteConfig.developer.role})
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-6 text-sm">
          <a
            href={siteConfig.developer.emailHref}
            className="inline-flex items-center gap-2 text-primary hover:underline"
          >
            <Mail className="h-4 w-4" />
            {siteConfig.developer.email}
          </a>
          <a
            href={siteConfig.developer.mobileHref}
            className="inline-flex items-center gap-2 text-primary hover:underline"
          >
            <Phone className="h-4 w-4" />
            {siteConfig.developer.mobile}
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
