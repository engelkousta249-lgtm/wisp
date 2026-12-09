/** Server-side loader for the shop settings (cached, invalidated on save). */
import "server-only";
import { unstable_cache } from "next/cache";
import { repo } from "./db";
import { DEFAULT_SETTINGS, normalizeSettings, effective, type ShopSettings } from "./shop-settings";

export const SETTINGS_TAG = "shop-settings";

export const getSettings = unstable_cache(
  async (): Promise<ShopSettings> => {
    try {
      return normalizeSettings(await repo().getSettings());
    } catch (e) {
      console.error("[settings] load failed, using defaults", e);
      return DEFAULT_SETTINGS;
    }
  },
  ["shop-settings-v1"],
  { tags: [SETTINGS_TAG], revalidate: 300 },
);

export const getEffective = async () => effective(await getSettings());
