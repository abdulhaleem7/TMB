import type { Metadata } from "next";
import { PasswordForm } from "@/components/admin/password-form";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const admin = await requireAdmin();
  const settings = await getSettings();
  return (
    <div className="max-w-xl">
      <h1 className="font-display text-4xl md:text-5xl">Settings</h1>
      <SettingsForm
        initial={{
          brandName: settings.brandName,
          whatsappNumber: settings.whatsappNumber ? `+${settings.whatsappNumber}` : "",
          secondWhatsappNumber: settings.secondWhatsappNumber ? `+${settings.secondWhatsappNumber}` : "",
          contactEmail: settings.contactEmail ?? "",
          instagramUrl: settings.instagramUrl ?? "",
          showSoldOut: settings.showSoldOut,
        }}
      />
      <section className="mt-14 border-t border-ink/20 pt-10" aria-labelledby="password-title">
        <h2 id="password-title" className="text-xl font-medium">
          Change password
        </h2>
        <p className="mt-1 text-bark">You are logged in as {admin.email}.</p>
        <PasswordForm email={admin.email} />
      </section>
    </div>
  );
}
