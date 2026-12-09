import { getSettings } from "@/lib/settings";
import { vapidPublicKey } from "@/lib/push";
import { BARBERS } from "@/lib/barbers";
import { SERVICES } from "@/lib/services";
import { SettingsForm } from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getSettings();
  return (
    <SettingsForm
      initial={settings}
      barbers={BARBERS.map((b) => ({ id: b.id, name: b.name }))}
      services={SERVICES.map((s) => ({ id: s.id, name: s.name }))}
      vapidKey={vapidPublicKey()}
    />
  );
}
