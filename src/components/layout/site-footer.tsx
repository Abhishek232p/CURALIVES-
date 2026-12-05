import { Link } from "@tanstack/react-router";
import { site } from "@/lib/content";

const cols = [
  {
    title: "Provider & Care",
    links: [
      { to: "/dashboard/doctor", label: "Doctor Workbench" },
      { to: "/doctors", label: "Doctor OS Lite" },
      { to: "/dashboard/pharmacy", label: "Pharmacy Pipeline" },
      { to: "/diagnostics", label: "Diagnostics Hub" },
    ],
  },
  {
    title: "Patient & Trust",
    links: [
      { to: "/dashboard/patient", label: "Patient Continuity" },
      { to: "/intake", label: "AI Health Intake" },
      { to: "/identity", label: "NFC & QR Care ID" },
      { to: "/consent", label: "Consent Audit" },
    ],
  },
  {
    title: "Company & Legal",
    links: [
      { to: "/pricing", label: "Pricing" },
      { to: "/about", label: "About" },
      { to: "/book-demo", label: "Book a demo" },
      { to: "/privacy", label: "Privacy" },
      { to: "/terms", label: "Terms of use" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto overflow-hidden rounded-t-[2rem] bg-sand pt-14 text-navy border-t border-grey/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-10 border-b border-navy/10 pb-12 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <img src="/logo-mark.png" alt="" className="h-9 w-9 rounded-full object-cover" />
              <span className="font-display text-lg font-bold text-navy">{site.name}</span>
            </div>
            <p className="mt-3 max-w-xs text-sm font-semibold text-teal">{site.tagline}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate">
              India-first healthcare continuity. AI assists documentation; clinicians own every
              medical decision; patients stay in control of consent.
            </p>
          </div>

          {cols.map((col) => (
            <div key={col.title}>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="text-sm text-navy/80 hover:text-primary">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 py-6 text-xs text-slate sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <p>
            Prototype demonstration · Synthetic clinical data · AI drafts require doctor approval.
          </p>
        </div>

        {/* Monumental cropped editorial wordmark inspired by Hone Health */}
        <div aria-hidden className="select-none overflow-hidden pt-2">
          <p className="font-editorial -mb-6 text-center text-[17vw] leading-[0.82] tracking-tight text-navy/95 sm:-mb-10 lg:text-[14vw]">
            CURALIVES
          </p>
        </div>
      </div>
    </footer>
  );
}
