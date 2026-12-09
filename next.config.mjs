import { fileURLToPath } from "url";
import path from "path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // a projekt gyökere rögzítve (különben egy feljebb lévő package-lock.json megzavarhatja a gyökér-felismerést)
  turbopack: { root: path.dirname(fileURLToPath(import.meta.url)) }
};
export default nextConfig;
