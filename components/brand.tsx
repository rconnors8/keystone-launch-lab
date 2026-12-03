import Link from "next/link";

/** Keystone mark: the wedge at the top of an arch. */
export function KeystoneMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={className}>
      <path d="M6 7h20l-5 19H11L6 7Z" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M13 13h6" stroke="var(--primary)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function BrandLink() {
  return (
    <Link href="/" className="flex items-center gap-2 text-[17px] font-semibold tracking-tight">
      <KeystoneMark />
      <span>
        Keystone <span className="text-muted-foreground font-normal">Launch Lab</span>
      </span>
    </Link>
  );
}
