import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  ClipboardList,
  HeartHandshake,
  Mail,
  MapPin,
  Menu,
  Moon,
  Phone,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';

interface LandingPageProps {
  onSignIn: () => void;
}

const NAV_LINKS = [
  { href: '#services', label: 'Services' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#partners', label: 'For partners' },
];

const SERVICES: Array<{ icon: LucideIcon; title: string; body: string; points: string[] }> = [
  {
    icon: HeartHandshake,
    title: 'Senior care placement',
    body: 'We match older adults with the care setting that fits their needs, budget, and family.',
    points: ['Assisted & memory care', 'In-home caretaking', 'Tour coordination'],
  },
  {
    icon: UserCheck,
    title: 'Caretaker services',
    body: 'Trained caregivers support daily living while our advisors keep the family in the loop.',
    points: ['Personal care support', 'Vetted caregivers', 'Ongoing check-ins'],
  },
  {
    icon: Building2,
    title: 'Provider network',
    body: 'Hospitals, rehab centers, and social workers send referrals into one organized place.',
    points: ['Hospital discharge', 'Elder law & social work', 'Referral tracking'],
  },
];

const STEPS: Array<{ icon: LucideIcon; title: string; body: string }> = [
  { icon: Phone, title: 'Reach out', body: 'Tell us about your loved one, the care they need, and your timeline.' },
  { icon: ClipboardList, title: 'Assessment & matching', body: 'An advisor assesses care level, budget, and location, then shortlists options.' },
  { icon: CalendarDays, title: 'Tours & placement', body: 'We coordinate visits, paperwork, and follow-through until the move is settled.' },
];

const VALUES: Array<{ icon: LucideIcon; title: string; body: string }> = [
  { icon: Users, title: 'Human advisors', body: 'Real placement advisors guide every family.' },
  { icon: ShieldCheck, title: 'Privacy-minded', body: 'Sensitive family details are handled with care.' },
  { icon: Sparkles, title: 'One coordinated team', body: 'Families, providers, and caretakers stay in sync.' },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onSignIn }) => {
  const { theme, toggleTheme } = useCrm();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F4F6F4] text-[#1D2D24] dark:bg-[#111B16] dark:text-[#E9F0EB]">
      <header className="sticky top-0 z-30 border-b border-[#DCE3DC] bg-[#F4F6F4]/90 backdrop-blur-md dark:border-[#283D32] dark:bg-[#111B16]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#top" className="flex items-center gap-2">
            <span className="rounded-xl bg-[#233B2E] px-3 py-1.5">
              <img src="/images/Logo Main.png" alt="Assistify" className="h-7 w-auto object-contain" />
            </span>
            <span className="hidden text-[11px] font-semibold uppercase tracking-wide text-[#5E7366] dark:text-[#9BB7A6] sm:block">Eldercare placement</span>
          </a>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-xs font-semibold text-[#4D6256] transition hover:bg-[#E9EFEA] hover:text-[#1D2D24] dark:text-[#B4C7BC] dark:hover:bg-[#21342A] dark:hover:text-white">
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleTheme} aria-label="Toggle dark or light mode" className="rounded-lg border border-[#DCE3DC] bg-white p-2 text-[#2F4F3E] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#E7D3A3] dark:hover:bg-[#21342A]">
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button type="button" onClick={onSignIn} className="hidden items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31] sm:inline-flex">
              Employee sign in <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => setMenuOpen((open) => !open)} aria-label="Toggle menu" className="rounded-lg border border-[#DCE3DC] bg-white p-2 text-[#2F4F3E] md:hidden dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#C8DBD0]">
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="border-t border-[#DCE3DC] px-4 pb-4 pt-2 md:hidden dark:border-[#283D32]">
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {NAV_LINKS.map((link) => (
                <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-[#4D6256] hover:bg-[#E9EFEA] dark:text-[#B4C7BC] dark:hover:bg-[#21342A]">
                  {link.label}
                </a>
              ))}
              <button type="button" onClick={() => { setMenuOpen(false); onSignIn(); }} className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white">
                Employee sign in <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </nav>
          </div>
        )}
      </header>

      <main id="top">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-2 lg:pt-20">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE3DC] bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#5A7D6A] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6]">
              <HeartHandshake className="h-3.5 w-3.5" /> Placement · Caretaking · Provider network
            </span>
            <h1 className="font-display mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-[#1D2D24] sm:text-5xl dark:text-white">
              Compassionate care,
              <span className="text-[#5A7D6A] dark:text-[#C8A96A]"> thoughtfully placed.</span>
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#4D6256] sm:text-base dark:text-[#B4C7BC]">
              Assistify helps families navigate senior care with clear guidance, trusted caretakers, and a network of providers working together. From the first question to move-in day, you have one team in your corner.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <a href="#services" className="inline-flex items-center gap-2 rounded-xl bg-[#2F4F3E] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#253F31]">
                Explore our services <ArrowRight className="h-4 w-4" />
              </a>
              <a href="#contact" className="inline-flex items-center gap-2 rounded-xl border border-[#DCE3DC] bg-white px-5 py-3 text-xs font-semibold text-[#2F4F3E] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#C8DBD0] dark:hover:bg-[#21342A]">
                Talk to an advisor
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
              {VALUES.map((value) => (
                <span key={value.title} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5E7366] dark:text-[#9BB7A6]">
                  <value.icon className="h-3.5 w-3.5 text-[#5A7D6A] dark:text-[#C8A96A]" /> {value.title}
                </span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="absolute -right-4 -top-4 hidden h-28 w-28 rounded-full bg-[#C8A96A]/15 blur-2xl sm:block" />
            <div className="relative overflow-hidden rounded-3xl border border-[#DCE3DC] bg-white shadow-sm dark:border-[#283D32] dark:bg-[#18261F]">
              <div className="relative h-72 sm:h-96 lg:h-[520px]">
                <img src="/images/P3.jpeg" alt="A caretaker sharing a warm moment outdoors with a senior in a wheelchair" className="h-full w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14231B]/85 via-[#14231B]/25 to-transparent p-4 pt-16">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur">
                    <HeartHandshake className="h-3 w-3" /> Care that feels personal
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-[#DCE3DC] bg-white dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:grid-cols-3 sm:px-6">
            {[
              { icon: HeartHandshake, title: 'Human-first guidance', body: 'Advisors who listen and explain every option, never a pushy sales call.' },
              { icon: ShieldCheck, title: 'Privacy-minded', body: 'Sensitive family and medical details are handled with care and discretion.' },
              { icon: Users, title: 'Everyone coordinated', body: 'Families, providers, and caretakers share one organized plan.' },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><item.icon className="h-5 w-5" /></span>
                <div>
                  <p className="text-sm font-bold text-[#1D2D24] dark:text-white">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="services" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#5A7D6A] dark:text-[#C8A96A]">What we do</p>
              <h2 className="font-display mt-2 text-2xl font-bold text-[#1D2D24] sm:text-3xl dark:text-white">Support across the whole care journey</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">Whether you need a place to call home, a caretaker in the home, or a partner to route referrals, Assistify connects the pieces.</p>
            </div>
            <div className="relative h-48 overflow-hidden rounded-2xl border border-[#DCE3DC] bg-[#E9EFEA] sm:h-56 dark:border-[#283D32] dark:bg-[#21342A]">
              <img src="/images/P1.jpeg" alt="An advisor reviewing care options with a senior at the kitchen table" loading="lazy" className="h-full w-full object-cover" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14231B]/80 via-[#14231B]/20 to-transparent px-4 pb-3 pt-10">
                <p className="text-[11px] font-semibold text-white">Advisors who sit with families, not above them.</p>
              </div>
            </div>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {SERVICES.map((service) => (
              <div key={service.title} className="group rounded-2xl border border-[#DCE3DC] bg-white p-5 transition hover:border-[#9BB7A6] dark:border-[#283D32] dark:bg-[#18261F] dark:hover:border-[#395D49]">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm"><service.icon className="h-5 w-5" /></span>
                <h3 className="font-display mt-4 text-base font-bold text-[#1D2D24] dark:text-white">{service.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">{service.body}</p>
                <ul className="mt-4 space-y-1.5">
                  {service.points.map((point) => (
                    <li key={point} className="flex items-center gap-1.5 text-[11px] font-medium text-[#4D6256] dark:text-[#B4C7BC]"><Check className="h-3 w-3 text-[#5A7D6A]" /> {point}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="relative flex scroll-mt-20 flex-col justify-end overflow-hidden bg-[#0F1914] pb-16 pt-16 text-white lg:min-h-[560px]">
          <img src="/images/P2.jpeg" alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[45%_30%]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F1914] via-[#0F1914]/85 to-[#0F1914]/40" />
          <div className="absolute inset-0 bg-[#0F1914]/20" />
          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E7D3A3]">How it works</p>
              <h2 className="font-display mt-2 text-2xl font-bold sm:text-3xl">Three calm steps, one clear plan</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#D1E0D6]">No maze of forms and cold calls. We keep it simple and stay with you the whole way.</p>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <div key={step.title} className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
                  <div className="flex items-center justify-between">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#C8A96A] text-[#1D2D24]"><step.icon className="h-5 w-5" /></span>
                    <span className="font-display text-2xl font-bold text-white/25">0{index + 1}</span>
                  </div>
                  <h3 className="font-display mt-4 text-base font-bold">{step.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#D1E0D6]">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="partners" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <div className="grid items-center gap-8 rounded-3xl border border-[#DCE3DC] bg-white p-6 sm:p-9 lg:grid-cols-2 dark:border-[#283D32] dark:bg-[#18261F]">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#5A7D6A] dark:text-[#C8A96A]">For partners</p>
              <h2 className="font-display mt-2 text-2xl font-bold text-[#1D2D24] sm:text-3xl dark:text-white">A referral partner that keeps you informed</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">Hospitals, rehab centers, social workers, and elder law teams can send families our way with confidence. Track every introduction, follow-up, and outcome in a shared view.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {['Hospital discharge', 'Rehab centers', 'Social workers', 'Elder law', 'Senior communities', 'Physicians'].map((tag) => (
                  <span key={tag} className="rounded-lg bg-[#F4F6F4] px-2.5 py-1 text-[10px] font-semibold text-[#4D6256] dark:bg-[#21342A] dark:text-[#B4C7BC]">{tag}</span>
                ))}
              </div>
              <a href="#contact" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#2F4F3E] px-5 py-3 text-xs font-bold text-white transition hover:bg-[#253F31]">Become a partner <ArrowUpRight className="h-4 w-4" /></a>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { icon: Building2, label: 'Providers', value: 'Referral network', detail: 'Hospitals, rehab, social work' },
                { icon: UserCheck, label: 'Advisors', detail: 'Placement specialists', value: 'Human guidance' },
                { icon: Users, label: 'Families', value: 'Ongoing updates', detail: 'Shared, secure plan' },
                { icon: ShieldCheck, label: 'Caretakers', value: 'Vetted support', detail: 'Daily-living care' },
              ].map((card) => (
                <div key={card.label} className="rounded-2xl border border-[#EEF2EE] bg-[#FAFBF9] p-4 dark:border-[#283D32] dark:bg-[#111B16]">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><card.icon className="h-4 w-4" /></span>
                  <p className="mt-3 text-[10px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">{card.label}</p>
                  <p className="mt-0.5 text-sm font-bold text-[#1D2D24] dark:text-white">{card.value}</p>
                  <p className="mt-0.5 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">{card.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className="scroll-mt-20 px-4 pb-16 sm:px-6">
          <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-to-br from-[#233B2E] via-[#2F4F3E] to-[#3B5E4C] p-6 text-white shadow-sm sm:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-bold sm:text-3xl">Ready to find the right care?</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#D1E0D6]">Talk with an advisor about your family’s needs. We will explain the options, the costs, and the next step without pressure.</p>
                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <a href="mailto:prince@assistify.care" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C8A96A] px-5 py-3 text-xs font-bold text-[#1D2D24] transition hover:bg-[#D5B97E]"><Mail className="h-4 w-4" /> prince@assistify.care</a>
                  <span className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-xs font-semibold"><MapPin className="h-4 w-4" /> Serving Oakridge & surrounding regions</span>
                </div>
              </div>
              <div className="relative h-40 w-full overflow-hidden rounded-2xl border border-white/15 sm:h-44 lg:h-52 lg:w-96 lg:shrink-0 lg:self-center">
                <img src="/images/P5.jpeg" alt="A caregiver sharing a photo album with a senior at home" loading="lazy" className="h-full w-full object-cover" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F1914]/85 via-[#0F1914]/20 to-transparent px-3 pb-2.5 pt-8">
                  <p className="text-[10px] font-semibold text-white">Every family story matters.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DCE3DC] bg-white dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-2">
            <span className="inline-block rounded-xl bg-[#233B2E] px-3 py-1.5">
              <img src="/images/Logo Main.png" alt="Assistify" className="h-7 w-auto object-contain" />
            </span>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">Eldercare placement, caretaker services, and senior care coordination for families and provider partners.</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">Company</p>
            <ul className="mt-2 space-y-1.5 text-xs text-[#4D6256] dark:text-[#B4C7BC]">
              <li><a href="#services" className="hover:text-[#2F4F3E] hover:underline dark:hover:text-white">Services</a></li>
              <li><a href="#how-it-works" className="hover:text-[#2F4F3E] hover:underline dark:hover:text-white">How it works</a></li>
              <li><a href="#partners" className="hover:text-[#2F4F3E] hover:underline dark:hover:text-white">For partners</a></li>
              <li><a href="#contact" className="hover:text-[#2F4F3E] hover:underline dark:hover:text-white">Contact</a></li>
            </ul>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">Employees</p>
            <ul className="mt-2 space-y-1.5 text-xs text-[#4D6256] dark:text-[#B4C7BC]">
              <li>
                <button type="button" onClick={onSignIn} className="inline-flex items-center gap-1 font-semibold text-[#2F4F3E] hover:underline dark:text-[#C8DBD0]">
                  Staff sign in <ArrowRight className="h-3 w-3" />
                </button>
              </li>
              <li className="text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">CRM access is limited to Assistify staff.</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#EEF2EE] px-4 py-4 text-center text-[10px] text-[#9AAEA1] sm:px-6 dark:border-[#283D32] dark:text-[#7E9587]">
          © {new Date().getFullYear()} Assistify. All rights reserved. · Compassionate placement & caretaker ops.
        </div>
      </footer>
    </div>
  );
};
