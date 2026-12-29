import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Globe2,
  Handshake,
  HeartHandshake,
  Leaf,
  ShieldCheck,
  Sprout,
  Target,
  Users,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ScrollReveal } from '../components/motion/MotionPrimitives';

const PILLARS = [
  {
    icon: Target,
    title: 'Our Mission',
    desc: 'To put trustworthy, practical crop intelligence into the hands of every farmer — helping reduce avoidable crop losses, optimize water and soil inputs, and improve seasonal farm profitability.',
  },
  {
    icon: Compass,
    title: 'Our Vision',
    desc: 'A resilient global farming future where smallholder and commercial growers alike make timely, data-informed decisions backed by transparent agricultural science.',
  },
  {
    icon: ShieldCheck,
    title: 'Responsible Standards',
    desc: 'We prioritize grower safety and scientific honesty. Recommendations clearly separate visual possibilities from confirmed diagnoses and always encourage local extension verification.',
  },
  {
    icon: Globe2,
    title: 'Built for Every Region',
    desc: 'Supporting 198 cultivated crops across diverse climates, with localized weather awareness, practical pest and nutrient guidance, and multilingual Telugu & English voice access.',
  },
];

const AUDIENCES = [
  {
    icon: Sprout,
    title: 'Smallholder & Family Farmers',
    desc: 'Simple mobile-friendly tools, photo-based leaf checks, local-language voice support, and clear day-by-day crop calendars.',
  },
  {
    icon: Users,
    title: 'Commercial Growers & FPOs',
    desc: 'Multi-plot tracking, yield planning, expense and profitability ledgers, and regional weather risk monitoring across large acreages.',
  },
  {
    icon: Handshake,
    title: 'Agronomists & Extension Teams',
    desc: 'Structured scouting histories, knowledge graph exploration, and shareable field reports to guide more farms efficiently.',
  },
];

const VALUES = [
  { title: 'Farmer First', desc: 'Every workflow is designed for real field conditions — clear language, fast mobile screens, and practical next steps.' },
  { title: 'Transparency & Trust', desc: 'We communicate uncertainty openly and never fabricate diagnostic certainty or hidden recommendations.' },
  { title: 'Sustainable Stewardship', desc: 'Helping growers balance productivity with soil health, water conservation, and integrated pest management.' },
  { title: 'Continuous Improvement', desc: 'We listen to growers, extension partners, and agricultural researchers to expand regional coverage every season.' },
];

export function AboutPage() {
  return (
    <div className="bg-canvas">
      {/* Company Hero */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <Badge tone="emerald">
              <Leaf className="h-3.5 w-3.5" />
              About AgriWise AI
            </Badge>
            <h1 className="font-display text-4xl font-extrabold text-forest-950 leading-tight sm:text-5xl">
              Empowering growers with smarter, more dependable farming decisions
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              AgriWise AI is an agricultural technology company dedicated to making modern crop intelligence accessible, practical, and trustworthy for farmers across India and around the world.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              From early crop-health scouting and regional pest awareness to soil care, irrigation timing, crop calendars, and financial planning, we bring everyday agricultural guidance together in one dependable platform.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/crop-doctor">
                <Button variant="emerald" size="lg">
                  Explore Platform
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/contact">
                <Button variant="secondary" size="lg">
                  Partner With Us
                </Button>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-white p-2.5 shadow-elevated">
              <img
                src="/images/agronomist-tablet.jpg"
                alt="AgriWise agronomist inspecting healthy crops in a sunlit greenhouse"
                className="w-full rounded-2xl object-cover aspect-[4/3]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Mission, Vision, Standards, Reach */}
      <section className="bg-canvas-soft border-y border-forest-900/6 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
          <ScrollReveal className="max-w-2xl">
            <Badge tone="lime">Who We Are</Badge>
            <h2 className="mt-3 text-3xl font-extrabold text-forest-950">Purpose-driven agricultural innovation</h2>
          </ScrollReveal>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.title} delay={idx * 0.05}>
                  <Card hover className="p-6 h-full space-y-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-900 text-lime-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-forest-950">{item.title}</h3>
                    <p className="text-xs leading-relaxed text-slate-600">{item.desc}</p>
                  </Card>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Who We Serve */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
        <ScrollReveal className="text-center max-w-2xl mx-auto">
          <Badge tone="emerald">Who We Serve</Badge>
          <h2 className="mt-3 text-3xl font-extrabold text-forest-950">Supporting every link in modern farming</h2>
        </ScrollReveal>
        <div className="grid gap-6 md:grid-cols-3">
          {AUDIENCES.map((aud, idx) => {
            const Icon = aud.icon;
            return (
              <ScrollReveal key={aud.title} delay={idx * 0.06}>
                <Card className="p-7 h-full space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold text-forest-950">{aud.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{aud.desc}</p>
                </Card>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* Core Values */}
      <section className="bg-forest-950 text-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <Badge tone="forest">Our Values</Badge>
              <h2 className="mt-3 text-3xl font-extrabold">What guides AgriWise AI</h2>
            </div>
            <p className="max-w-md text-sm text-forest-100/75">
              We believe technology earns its place in agriculture only when it is reliable, honest, and easy to use in the field.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v, idx) => (
              <ScrollReveal key={v.title} delay={idx * 0.05}>
                <div className="rounded-2xl border border-white/12 bg-white/6 p-5 h-full space-y-2">
                  <h3 className="text-base font-bold text-lime-300">{v.title}</h3>
                  <p className="text-xs leading-relaxed text-forest-100/80">{v.desc}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Partnership CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <Card className="p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 border-emerald-200 bg-gradient-to-r from-emerald-50 to-lime-50">
          <div className="space-y-2 max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
              <HeartHandshake className="h-4 w-4" />
              Collaborate With AgriWise AI
            </span>
            <h3 className="text-2xl font-extrabold text-forest-950">
              Building stronger agricultural communities together
            </h3>
            <p className="text-sm text-slate-600">
              Interested in FPO onboarding, agricultural research partnerships, or regional extension support? Reach out to our team.
            </p>
          </div>
          <Link to="/contact" className="shrink-0">
            <Button variant="primary" size="lg">
              Contact Our Team
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </Card>
      </section>
    </div>
  );
}
