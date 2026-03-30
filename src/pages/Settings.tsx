import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  CircuitBoard, ArrowLeft, User, Shield, Bell, Palette,
  Save, Loader2, Camera, Trash2, KeyRound
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

type Profile = {
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  theme: string;
  email_notifications: boolean;
  push_notifications: boolean;
  weekly_digest: boolean;
};

export default function Settings() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile>({
    display_name: "",
    avatar_url: null,
    bio: "",
    theme: "dark",
    email_notifications: true,
    push_notifications: false,
    weekly_digest: true,
  });

  // Password change
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (user) fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("display_name, avatar_url, bio, theme, email_notifications, push_notifications, weekly_digest")
      .eq("id", user!.id)
      .maybeSingle();

    if (error) {
      console.error(error);
      // Profile might not exist for existing users — upsert on save
    }

    if (data) {
      setProfile(data);
    } else {
      setProfile(prev => ({ ...prev, display_name: user!.email?.split("@")[0] || "" }));
    }
    setLoading(false);
  };

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);

    const { error } = await supabase
      .from("profiles")
      .upsert({
        id: user.id,
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
        bio: profile.bio,
        theme: profile.theme,
        email_notifications: profile.email_notifications,
        push_notifications: profile.push_notifications,
        weekly_digest: profile.weekly_digest,
      });

    if (error) {
      toast.error("Failed to save settings");
      console.error(error);
    } else {
      toast.success("Settings saved");
    }
    setSaving(false);
  };

  const changePassword = async () => {
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords don't match");
      return;
    }
    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Password updated");
      setNewPassword("");
      setConfirmPassword("");
    }
    setChangingPassword(false);
  };

  const deleteAccount = async () => {
    toast.error("Account deletion requires admin action. Please contact support.");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="h-14 border-b border-border flex items-center px-6 gap-4 bg-card">
        <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <CircuitBoard className="h-5 w-5 text-primary" />
        <h1 className="font-semibold">Settings</h1>
      </header>

      <div className="max-w-2xl mx-auto py-8 px-6">
        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="bg-card border border-border w-full justify-start gap-1">
            <TabsTrigger value="profile" className="gap-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">
              <User className="h-3.5 w-3.5" /> Profile
            </TabsTrigger>
            <TabsTrigger value="account" className="gap-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">
              <Shield className="h-3.5 w-3.5" /> Account
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">
              <Bell className="h-3.5 w-3.5" /> Notifications
            </TabsTrigger>
            <TabsTrigger value="preferences" className="gap-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">
              <Palette className="h-3.5 w-3.5" /> Preferences
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="bg-card border border-border rounded-xl p-6 space-y-5">
                <h2 className="text-lg font-semibold">Profile Information</h2>

                {/* Avatar */}
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xl font-bold">
                    {(profile.display_name || "U")[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{profile.display_name || "User"}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="display_name">Display Name</Label>
                    <Input
                      id="display_name"
                      value={profile.display_name || ""}
                      onChange={(e) => setProfile(p => ({ ...p, display_name: e.target.value }))}
                      placeholder="Your name"
                      className="bg-secondary border-border"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      value={profile.bio || ""}
                      onChange={(e) => setProfile(p => ({ ...p, bio: e.target.value }))}
                      placeholder="Tell us about yourself..."
                      className="bg-secondary border-border resize-none h-24"
                      maxLength={500}
                    />
                    <p className="text-xs text-muted-foreground text-right">{(profile.bio || "").length}/500</p>
                  </div>
                </div>

                <Button onClick={saveProfile} disabled={saving} className="gap-2">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Profile
                </Button>
              </div>
            </motion.div>
          </TabsContent>

          {/* Account Tab */}
          <TabsContent value="account">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="bg-card border border-border rounded-xl p-6 space-y-5">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <KeyRound className="h-5 w-5 text-primary" /> Change Password
                </h2>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="new_password">New Password</Label>
                    <Input
                      id="new_password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="bg-secondary border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm_password">Confirm Password</Label>
                    <Input
                      id="confirm_password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="bg-secondary border-border"
                    />
                  </div>
                </div>

                <Button onClick={changePassword} disabled={changingPassword} className="gap-2">
                  {changingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  Update Password
                </Button>
              </div>

              <div className="bg-card border border-destructive/30 rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-semibold text-destructive flex items-center gap-2">
                  <Trash2 className="h-5 w-5" /> Danger Zone
                </h2>
                <p className="text-sm text-muted-foreground">
                  Permanently delete your account and all associated data. This action cannot be undone.
                </p>
                <Button variant="destructive" onClick={deleteAccount} className="gap-2">
                  <Trash2 className="h-4 w-4" /> Delete Account
                </Button>
              </div>
            </motion.div>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="bg-card border border-border rounded-xl p-6 space-y-6">
                <h2 className="text-lg font-semibold">Notification Preferences</h2>

                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Email Notifications</p>
                      <p className="text-xs text-muted-foreground">Receive project updates via email</p>
                    </div>
                    <Switch
                      checked={profile.email_notifications}
                      onCheckedChange={(v) => setProfile(p => ({ ...p, email_notifications: v }))}
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Push Notifications</p>
                      <p className="text-xs text-muted-foreground">Browser push for real-time alerts</p>
                    </div>
                    <Switch
                      checked={profile.push_notifications}
                      onCheckedChange={(v) => setProfile(p => ({ ...p, push_notifications: v }))}
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Weekly Digest</p>
                      <p className="text-xs text-muted-foreground">Summary of project activity each week</p>
                    </div>
                    <Switch
                      checked={profile.weekly_digest}
                      onCheckedChange={(v) => setProfile(p => ({ ...p, weekly_digest: v }))}
                    />
                  </div>
                </div>

                <Button onClick={saveProfile} disabled={saving} className="gap-2">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Notifications
                </Button>
              </div>
            </motion.div>
          </TabsContent>

          {/* Preferences Tab */}
          <TabsContent value="preferences">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="bg-card border border-border rounded-xl p-6 space-y-6">
                <h2 className="text-lg font-semibold">App Preferences</h2>

                <div className="space-y-5">
                  <div>
                    <Label className="mb-3 block">Theme</Label>
                    <div className="flex gap-3">
                      {["dark", "light", "system"].map((t) => (
                        <button
                          key={t}
                          onClick={() => setProfile(p => ({ ...p, theme: t }))}
                          className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all capitalize ${
                            profile.theme === t
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Theme switching is coming soon. Currently dark mode only.
                    </p>
                  </div>

                  <Separator />

                  <div>
                    <Label className="mb-2 block">Default Project Scale</Label>
                    <p className="text-xs text-muted-foreground">
                      More preference options will be added in future updates.
                    </p>
                  </div>
                </div>

                <Button onClick={saveProfile} disabled={saving} className="gap-2">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Preferences
                </Button>
              </div>
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
