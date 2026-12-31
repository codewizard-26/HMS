"use client";
import Link, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";
import styles from "./loading.module.css";

function NavigationStatus() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span className={styles.hint} role="status" aria-label="Loading page" />
  );
}
export function NavigationLink({
  children,
  className = "",
  ...props
}: ComponentProps<typeof Link>) {
  return (
    <Link {...props} className={styles.link + " " + className}>
      {children}
      <NavigationStatus />
    </Link>
  );
}
