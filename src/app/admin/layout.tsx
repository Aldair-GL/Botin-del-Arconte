import type { Metadata } from "next";

// Nada del panel se indexa. La protección de verdad está en cada página y cada acción.
export const metadata: Metadata = {
  title: { template: "%s · Panel", default: "Panel" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
