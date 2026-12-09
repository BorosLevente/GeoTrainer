import "server-only";
import { notFound, redirect } from "next/navigation";
import { AppError } from "./errors";

/** Szerver-komponensekhez: a szolgáltatásréteg 404/403 hibáiból Next.js „nem található” oldal lesz (nem szivárog belső adat). */
export async function orNotFound<T>(p: Promise<T>): Promise<T> {
  try { return await p; } catch (e) {
    if (e instanceof AppError && (e.status === 404 || e.status === 403)) notFound();
    if (e instanceof AppError && e.status === 401) redirect("/login");
    throw e;
  }
}
