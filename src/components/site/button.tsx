import Link from "next/link";
import type { ReactNode } from "react";
import { Magnetic } from "@/components/motion/magnetic";

const styles = {
  leaf: "bg-leaf text-ink hover:bg-mint",
  line: "border border-leaf/60 text-white hover:border-mint hover:text-mint",
  ink: "bg-ink text-white hover:bg-coal",
};
export const buttonClass = (variant: keyof typeof styles = "leaf") =>
  `inline-flex min-h-12 items-center justify-center px-7 py-3 text-base font-medium leading-tight transition-colors duration-300 disabled:opacity-60 ${styles[variant]}`;

type Props = { href: string; children: ReactNode; variant?: keyof typeof styles; external?: boolean };

export function ButtonLink({ href, children, variant, external }: Props) {
  return (
    <Magnetic>
      {external ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClass(variant)}>{children}</a>
      ) : (
        <Link href={href} className={buttonClass(variant)}>{children}</Link>
      )}
    </Magnetic>
  );
}
