import { describe, expect, it, vi } from "vitest";
import { CachingStore } from "@/lib/server/store/cache";
import { MemoryStore } from "@/lib/server/store/memory";

const setup = () => {
  const inner = new MemoryStore();
  let t = 0;
  const store = new CachingStore(inner, 60_000, () => t);
  return { inner, store, tick: (ms: number) => { t += ms; } };
};

describe("CachingStore", () => {
  it("közös táblát TTL-ig a gyorsítótárból ad, írás után azonnal frissít", async () => {
    const { inner, store, tick } = setup();
    await inner.insert("categories", { slug: "a", name_hu: "A", name_en: "A" } as never);
    const spy = vi.spyOn(inner, "list");
    expect((await store.list("categories")).length).toBe(1);
    expect((await store.list("categories")).length).toBe(1);
    expect(spy).toHaveBeenCalledTimes(1);
    await store.insert("categories", { slug: "b", name_hu: "B", name_en: "B" } as never);
    expect((await store.list("categories")).length).toBe(2);
    expect(spy).toHaveBeenCalledTimes(2);
    tick(61_000);
    await store.list("categories");
    expect(spy).toHaveBeenCalledTimes(3);
  });

  it("felhasználóhoz kötött és nem közös lekérdezést sosem tárol", async () => {
    const { inner, store } = setup();
    const spy = vi.spyOn(inner, "list");
    await store.list("questions", { where: { submitted_by: "u1" } });
    await store.list("questions", { where: { submitted_by: "u1" } });
    await store.list("attempts");
    await store.list("attempts");
    expect(spy).toHaveBeenCalledTimes(4);
  });

  it("a visszaadott tömb módosítása nem rontja el a tárolt eredményt", async () => {
    const { inner, store } = setup();
    await inner.insert("categories", { slug: "a", name_hu: "A", name_en: "A" } as never);
    (await store.list("categories")).pop();
    expect((await store.list("categories")).length).toBe(1);
  });
});
