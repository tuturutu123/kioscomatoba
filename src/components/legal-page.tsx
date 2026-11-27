import Link from "next/link";
import { PrintButton } from "@/components/print-button";

const legalLinks = [
  { href: "/terminos", label: "Términos y condiciones" },
  { href: "/privacidad", label: "Privacidad" },
  { href: "/cookies", label: "Cookies" },
  { href: "/arrepentimiento", label: "Botón de arrepentimiento" },
  { href: "/ia", label: "Uso de IA" },
];

export function LegalPage({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-9 sm:py-14">
      <article className="surface-card rounded-2xl p-5 sm:p-8">
        <div className="no-print mb-7 flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="promo-text text-xs font-black uppercase tracking-widest">
              {eyebrow}
            </span>
            <h1 className="mt-1 text-2xl font-black sm:text-3xl">{title}</h1>
            {lead && <p className="muted-text mt-2 text-sm">{lead}</p>}
          </div>
          <PrintButton />
        </div>

        <div className="space-y-8 text-sm leading-relaxed">{children}</div>

        <nav
          aria-label="Documentos legales"
          className="no-print mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--border-color)] pt-5 text-xs font-bold"
        >
          {legalLinks.map((link) => (
            <Link key={link.href} href={link.href} className="accent-text hover:underline">
              {link.label}
            </Link>
          ))}
        </nav>
      </article>
    </div>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="space-y-2">
      <h2 className="accent-text text-base font-black">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

export function LegalList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}
