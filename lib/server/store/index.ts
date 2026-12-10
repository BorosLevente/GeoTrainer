import "server-only";
import { buildDemoSnapshot } from "@/lib/seed/demo";
import { demoDbFile, getModeInfo } from "../config";
import { adminClient } from "../supabase-admin";
import { FileStore } from "./file";
import { CachingStore } from "./cache";
import { SupabaseStore } from "./supabase";
import type { DataStore } from "./types";

const g = globalThis as unknown as { __geoStore?: DataStore; __geoStoreKey?: string };

/** A futási módnak megfelelő tároló (fejlesztői hot-reload alatt is egyetlen példány). */
export function getStore(): DataStore {
  const { mode } = getModeInfo();
  const key = mode === "demo" ? `demo:${demoDbFile()}` : "supabase";
  if (g.__geoStore && g.__geoStoreKey === key) return g.__geoStore;
  g.__geoStore = mode === "demo" ? new FileStore(demoDbFile(), buildDemoSnapshot) : new CachingStore(new SupabaseStore(adminClient()));
  g.__geoStoreKey = key;
  return g.__geoStore;
}
