import { notFound } from "next/navigation";

/**
 * Any URL no route matches lands here, so the 404 renders inside this group's layout (with the
 * sidebar) instead of the bare root layout, which also hosts the login page.
 */
export default function Missing() {
  notFound();
}
