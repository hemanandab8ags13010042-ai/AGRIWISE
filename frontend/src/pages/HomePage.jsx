import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bot,
  Camera,
  CheckCircle2,
  Cpu,
  Database,
  Droplets,
  Eye,
  FlaskConical,
  Layers,
  Leaf,
  Lock,
  MessageSquareText,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Sprout,
  Upload,
} from 'lucide-react';
import { AnimatedCounter, FloatingElement, ScrollReveal } from '../components/motion/MotionPrimitives';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { DEMO_TESTIMONIALS, SUPPORTED_CROPS_META } from '../data/catalog';

const CORE_FEATURES = [
  {
    icon: ScanLine,
    title: 'AI Crop Doctor',
    desc: 'Upload leaf photos for validation, objective foliage diagnostics, CNN classification when model weights are active, and actionable next steps.',
    to: '/crop-doctor',
    tone: 'bg-emerald-50 text-emerald-700',
  },
  {
    icon: Sprout,
    title: 'Smart Crop Recommendation',
    desc: 'Match soil type, pH, NPK, rainfall, temperature, and season against verified agronomic crop suitability profiles.',
    to: '/crop-recommendation',
    tone: 'bg-lime-100 text-lime-800',
  },
  {
    icon: FlaskConical,
    title: 'Fertilizer & Soil Care',
    desc: 'Spot potential nitrogen, phosphorus, potassium, or pH imbalances without unsafe chemical dosage guesswork.',
    to: '/fertilizer-recommendation',
    tone: 'bg-amber-50 text-amber-700',
  },
  {
    icon: Droplets,
    title: 'Irrigation Planner',
    desc: 'Generate weather-aware 7-day watering schedules tuned to crop stage, soil retention, and rainfall forecasts.',
    to: '/irrigation-planner',
    tone: 'bg-sky-50 text-sky-700',
  },
  {
    icon: MessageSquareText,
    title: 'AgriWise Assistant',
    desc: 'Ask follow-up questions with optional photos powered by backend-secured Gemini multimodal integration and KB grounding.',
    to: '/assistant',
    tone: 'bg-forest-100 text-forest-800',
  },
  {
    icon: BookOpen,
    title: 'Disease Knowledge Base',
    desc: 'Explore verified symptoms, causes, prevention, and management practices across key crops and pathogen types.',
    to: '/knowledge-base',
    tone: 'bg-teal-50 text-teal-700',
  },
];

const HERO_MODES = [
  {
    id: 'pipeline',
    label: 'Pipeline',
    title: 'EfficientNet-B0 Vision Schema',
    desc: 'EXIF orientation, 224×224 normalization, lighting checks & PyTorch inference when checkpoint is loaded.',
    tag: 'Ready',
  },
  {
    id: 'quality',
    label: 'Diagnostics',
    title: 'Objective Image Quality Checks',
    desc: 'Computes luminance, sharpness proxy, and green/yellow/brown color ratios before ranking classes.',
    tag: 'Live',
  },
  {
    id: 'safety',
    label: 'Safety Gate',
    title: 'Uncertainty & Thresholding',
    desc: 'Predictions under 65% confidence are explicitly marked uncertain and request expert verification.',
    tag: 'Active',
  },
];

const BENEFITS = [
  {
    icon: Eye,
    title: 'Early Visual Scouting',
    desc: 'Capture leaf changes consistently across field blocks with sharp image quality feedback before recording history.',
  },
  {
    icon: ShieldCheck,
    title: 'Scientifically Honest Outputs',
    desc: 'Zero fabricated diagnoses and zero unsafe chemical dosage prescriptions — always anchored to verified extension guidance.',
  },
  {
    icon: Layers,
    title: 'Unified Decision Workspace',
    desc: 'Connect image analysis, crop planning, nutrient care, irrigation schedules, and chat history in one cohesive dashboard.',
  },
  {
    icon: Lock,
    title: 'Private by Default',
    desc: 'JWT-protected farm history, role-based admin controls, server-side API key protection, and MySQL 8.0 relational storage.',
  },
];

export function HomePage() {
  const [heroMode, setHeroMode] = useState('pipeline');
  const { scrollY } = useScroll();
  const heroParallax = useTransform(scrollY, [0, 560], [0, 72]);

  const activeHeroInfo = HERO_MODES.find((m) => m.id === heroMode) || HERO_MODES[0];

  return (
    <div className="bg-canvas">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-forest-950 text-white">
        <motion.div style={{ y: heroParallax }} className="absolute inset-0">
          <img
            src="/images/hero-crops.jpg"
            alt="Sun-drenched lush green crop rows"
            className="h-full w-full object-cover opacity-42 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-950/96 via-forest-950/78 to-forest-900/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-transparent to-forest-950/45" />
        </motion.div>

        {/* Subtle Precision-Ag Grid & Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #a3e635 1px, transparent 1px), linear-gradient(to bottom, #a3e635 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full bg-emerald-500/20 blur-[110px]"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6 lg:px-8 lg:pb-28 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-lime-300/35 bg-emerald-500/15 px-4 py-1.5 text-xs font-semibold text-lime-200 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" />
                AgriWise AI · Precision Agronomy Platform
              </div>

              <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-[3.65rem]">
                Healthy Crops.
                <br />
                <span className="bg-gradient-to-r from-lime-300 via-emerald-300 to-teal-200 bg-clip-text text-transparent">
                  Smarter Decisions.
                </span>
                <br />
                Better Harvests.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-forest-100/85 sm:text-lg">
                Meet your intelligent farming companion. Upload a plant image, identify possible diseases,
                understand crop health, and discover smarter ways to improve your farm using Artificial Intelligence.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link to="/crop-doctor">
                  <Button variant="lime" size="lg" className="shadow-lg shadow-lime-500/15">
                    Analyze Your Plant
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <a href="#features">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="!bg-white/10 !text-white !border-white/25 hover:!bg-white/20 backdrop-blur-md"
                  >
                    Explore Features
                  </Button>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-forest-100/75">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-lime-300" />
                  Transparent confidence &amp; uncertainty labels
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-lime-300" />
                  8 crop vision schema · 32 classes
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-lime-300" />
                  Zero fabricated diagnoses
                </span>
              </div>
            </motion.div>

            {/* Right Interactive Preview Card */}
            <div className="relative lg:col-span-5">
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.7, delay: 0.14 }}
                className="relative mx-auto max-w-md"
              >
                <div className="overflow-hidden rounded-3xl border border-white/15 bg-forest-900/60 p-2.5 shadow-2xl backdrop-blur-md">
                  <div className="relative overflow-hidden rounded-2xl">
                    <img
                      src="/images/crop-doctor-leaf.jpg"
                      alt="Macro photograph of healthy tomato leaf with morning dew"
                      className="aspect-[4/3] sm:aspect-square w-full object-cover"
                    />
                    <div className="scan-beam absolute left-4 right-4 h-0.5 rounded-full bg-gradient-to-r from-transparent via-lime-300 to-transparent shadow-[0_0_20px_3px_rgba(163,230,53,0.85)]" />

                    {/* Top Interactive Mode Pills */}
                    <div className="absolute left-3 right-3 top-3 flex gap-1.5 rounded-xl bg-forest-950/70 p-1 backdrop-blur-md border border-white/10">
                      {HERO_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setHeroMode(m.id)}
                          className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                            heroMode === m.id ? 'bg-lime-400 text-forest-950' : 'text-forest-100/80 hover:text-white'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {/* Bottom Live Readout Card */}
                    <div className="absolute bottom-3 left-3 right-3 rounded-xl glass-dark p-3.5 text-white">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 font-semibold text-lime-300">
                          <Cpu className="h-3.5 w-3.5" />
                          {activeHeroInfo.title}
                        </span>
                        <span className="rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-200 border border-emerald-400/25">
                          {activeHeroInfo.tag}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-forest-100/85">
                        {activeHeroInfo.desc}
                      </p>
                    </div>
                  </div>
                </div>

                <FloatingElement duration={5.2} distance={7} className="absolute -left-8 top-24 hidden md:block">
                  <div className="glass-light rounded-2xl px-4 py-3 text-forest-950 shadow-elevated">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Irrigation Planner</p>
                    <p className="text-sm font-extrabold">7-Day Schedule</p>
                  </div>
                </FloatingElement>

                <FloatingElement duration={6} distance={6} delay={0.8} className="absolute -right-6 bottom-28 hidden md:block">
                  <div className="glass-light rounded-2xl px-4 py-3 text-forest-950 shadow-elevated">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-lime-700">Verified Agronomy</p>
                    <p className="text-sm font-extrabold">Safe NPK Care</p>
                  </div>
                </FloatingElement>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ANIMATED STATISTICS */}
      <section className="relative z-10 -mt-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="grid grid-cols-2 gap-4 rounded-2xl bg-white p-6 shadow-elevated border border-forest-900/10 md:grid-cols-4 md:gap-6">
            {[
              { value: 170, suffix: '+', label: 'Global Cultivated Crops' },
              { value: 10, suffix: '', label: 'FAO Crop Categories' },
              { value: 16, suffix: '', label: 'Integrated SaaS Pages' },
              { value: 100, suffix: '%', label: 'Transparent Uncertainty Policy' },
            ].map((stat) => (
              <div key={stat.label} className="text-center md:border-r last:border-r-0 border-forest-900/10 px-2">
                <p className="font-display text-3xl font-extrabold text-forest-900 sm:text-4xl">
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600">{stat.label}</p>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* ARCHITECTURE TRUST STRIP */}
      <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-semibold uppercase tracking-widest text-forest-900/45">
          <span className="inline-flex items-center gap-1.5"><Cpu className="h-3.5 w-3.5 text-emerald-600/70" /> PyTorch EfficientNet</span>
          <span className="inline-flex items-center gap-1.5"><Activity className="h-3.5 w-3.5 text-emerald-600/70" /> FastAPI REST Engine</span>
          <span className="inline-flex items-center gap-1.5"><Database className="h-3.5 w-3.5 text-emerald-600/70" /> MySQL 8.0 Schema</span>
          <span className="inline-flex items-center gap-1.5"><Bot className="h-3.5 w-3.5 text-emerald-600/70" /> Google Gemini Multimodal</span>
        </div>
      </section>

      {/* MAIN FEATURES */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <Badge tone="emerald">Complete Platform</Badge>
          <h2 className="mt-3 text-3xl font-extrabold text-forest-950 sm:text-4xl">
            Every decision-support tool your fields need
          </h2>
          <p className="mt-3 text-slate-600">
            Designed as a cohesive AgriTech workspace connecting visual scouting, agronomic knowledge, soil planning, and conversational AI.
          </p>
        </ScrollReveal>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {CORE_FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <ScrollReveal key={f.title} delay={idx * 0.05}>
                <Link to={f.to} className="block h-full group">
                  <Card hover className="h-full p-6 flex flex-col">
                    <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105 ${f.tone}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-bold text-forest-950">{f.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 group-hover:gap-2.5 transition-all">
                      Open module <ArrowRight className="h-4 w-4" />
                    </span>
                  </Card>
                </Link>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-canvas-soft border-y border-forest-900/6 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <Badge tone="lime">Workflow</Badge>
            <h2 className="mt-3 text-3xl font-extrabold text-forest-950 sm:text-4xl">How AgriWise AI Works</h2>
          </ScrollReveal>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { step: '01', icon: Upload, title: 'Capture or Upload', desc: 'Drag and drop a clear daylight photo (JPG, PNG, WEBP) or snap directly from your device camera.' },
              { step: '02', icon: Camera, title: 'Validate & Analyze', desc: 'The backend checks resolution, lighting, and foliage clarity, then executes the PyTorch CNN when weights are installed.' },
              { step: '03', icon: ShieldCheck, title: 'Act Responsibly', desc: 'Review symptoms, prevention, water & soil care guidance, save reports, or ask AgriWise Assistant follow-up questions.' },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.step} delay={i * 0.08}>
                  <Card className="relative p-7 h-full overflow-hidden">
                    <span className="font-display text-5xl font-extrabold text-emerald-600/12 absolute right-5 top-4">
                      {item.step}
                    </span>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-900 text-lime-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-forest-950">{item.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                  </Card>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* SUPPORTED CROPS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <ScrollReveal className="lg:col-span-6 space-y-5">
            <Badge tone="emerald">Global Crop Coverage</Badge>
            <h2 className="text-3xl font-extrabold text-forest-950 sm:text-4xl">
              170+ cultivated crops across every continent &amp; climate
            </h2>
            <p className="text-slate-600 leading-relaxed">
              From staple cereals, pulses, tubers, and vegetables to tropical fruits, nuts, oilseeds, fiber, plantation, spice, herb, and forage crops — explore our full library powered by live multimodal AI Vision and agronomic scoring.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {SUPPORTED_CROPS_META.map((crop) => (
                <div key={crop.name} className="rounded-xl border border-forest-900/8 bg-white px-4 py-3 shadow-xs hover:border-emerald-500/30 transition">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-forest-950">{crop.name}</p>
                    <span className="text-[11px] font-semibold text-emerald-700">{crop.category}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{crop.diseases}</p>
                </div>
              ))}
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1} className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-white p-2.5 shadow-elevated">
              <img
                src="/images/supported-crops.jpg"
                alt="Fresh tomatoes, maize, pepper, grapes, apple, potato, cotton and rice flat lay"
                className="aspect-[16/10] w-full rounded-2xl object-cover"
              />
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* DISEASE DETECTION & AI CHATBOT SHOWCASES */}
      <section className="bg-forest-950 text-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-20">
          {/* Multi-Module Ecosystem Showcase */}
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <ScrollReveal className="lg:col-span-6 space-y-5 order-2 lg:order-1">
              <Badge tone="forest">Intelligent Agriculture Ecosystem</Badge>
              <h2 className="text-3xl font-extrabold sm:text-4xl">
                Complete farm intelligence from leaf scan to harvest profit
              </h2>
              <p className="text-forest-100/80 leading-relaxed">
                Combine Explainable AI attention heatmaps, specific pesticide and fertilizer recommendations, live weather-driven regional pest monitoring, ML yield forecasts, and Digital Twin plot tracking in one seamless workspace.
              </p>
              <ul className="space-y-2.5 text-sm text-forest-100/85">
                <li className="flex items-center gap-2.5"><CheckCircle2 className="h-4 w-4 text-lime-300" /> XAI attention heatmaps &amp; 3-column treatment plans</li>
                <li className="flex items-center gap-2.5"><CheckCircle2 className="h-4 w-4 text-lime-300" /> 7 coordinated specialist AI agents &amp; crop simulator</li>
                <li className="flex items-center gap-2.5"><CheckCircle2 className="h-4 w-4 text-lime-300" /> Live Open-Meteo regional pest risk &amp; drone vigor maps</li>
              </ul>
              <Link to="/multi-agent" className="inline-block">
                <Button variant="lime">
                  Explore Multi-Agent AI <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </ScrollReveal>

            <ScrollReveal delay={0.1} className="lg:col-span-6 order-1 lg:order-2">
              <div className="rounded-3xl border border-white/12 bg-forest-900/60 p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-lime-300">AgriWise AI Ecosystem</p>
                    <p className="text-lg font-extrabold text-white">Unified Farm Intelligence Suite</p>
                  </div>
                  <Badge tone="forest">Live Stack</Badge>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl bg-white/6 border border-white/10 p-3">
                    <p className="text-[10px] text-forest-200/70">World Crops</p>
                    <p className="mt-1 text-sm font-bold text-white">198 Crops</p>
                  </div>
                  <div className="rounded-xl bg-white/6 border border-white/10 p-3">
                    <p className="text-[10px] text-forest-200/70">AI Agents</p>
                    <p className="mt-1 text-sm font-bold text-lime-300">7 Specialists</p>
                  </div>
                  <div className="rounded-xl bg-white/6 border border-white/10 p-3">
                    <p className="text-[10px] text-forest-200/70">Yield ML</p>
                    <p className="mt-1 text-sm font-bold text-emerald-300">R² = 0.96</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/25 p-3">
                    <p className="font-bold text-lime-200">XAI Plant Doctor</p>
                    <p className="mt-1 text-forest-100/75">Stress heatmaps + organic &amp; active-ingredient guidance.</p>
                  </div>
                  <div className="rounded-xl bg-sky-500/12 border border-sky-400/25 p-3">
                    <p className="font-bold text-sky-200">Regional Pest Radar</p>
                    <p className="mt-1 text-forest-100/75">Live Open-Meteo weather + area-specific pest risk.</p>
                  </div>
                  <div className="rounded-xl bg-amber-500/12 border border-amber-400/25 p-3">
                    <p className="font-bold text-amber-200">Twin, Calendar &amp; ROI</p>
                    <p className="mt-1 text-forest-100/75">Plot tracking, schedules, expenses &amp; break-even math.</p>
                  </div>
                  <div className="rounded-xl bg-lime-500/12 border border-lime-400/25 p-3">
                    <p className="font-bold text-lime-200">Voice &amp; Aerial Maps</p>
                    <p className="mt-1 text-forest-100/75">Telugu + English voice chat and ExG/VARI/GLI maps.</p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* AI Chatbot Showcase */}
          <div className="grid items-center gap-12 lg:grid-cols-12 pt-4 border-t border-white/10">
            <ScrollReveal className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-white/10 bg-forest-900/50 p-2">
                <img
                  src="/images/agronomist-tablet.jpg"
                  alt="Agronomist inspecting healthy crops in a sunlit greenhouse with a tablet"
                  className="aspect-[4/3] w-full rounded-2xl object-cover"
                />
              </div>
            </ScrollReveal>
            <ScrollReveal delay={0.1} className="lg:col-span-6 space-y-5">
              <Badge tone="forest">AgriWise Assistant</Badge>
              <h2 className="text-3xl font-extrabold sm:text-4xl">
                Multimodal conversations grounded in real analysis &amp; verified agronomy
              </h2>
              <p className="text-forest-100/80 leading-relaxed">
                Ask about yellowing leaves, pest damage, irrigation timing, or soil pH — and upload a photo directly inside the chat. Responses remain anchored to your actual vision diagnostics and verified knowledge sources.
              </p>
              <div className="rounded-2xl glass-dark p-4 space-y-3 text-sm">
                <div className="rounded-xl bg-white/10 px-3.5 py-2.5 text-forest-50">
                  “My tomato plant leaves are turning yellow. What should I do?”
                </div>
                <div className="flex gap-2.5 rounded-xl bg-emerald-600/20 border border-emerald-400/25 px-3.5 py-2.5 text-emerald-50">
                  <Bot className="h-5 w-5 text-lime-300 shrink-0 mt-0.5" />
                  <p>
                    Yellow leaves can stem from nutrient deficiencies, excess watering, root issues, or disease. Upload a clear daylight photograph so I can check visible symptoms first.
                  </p>
                </div>
              </div>
              <Link to="/assistant" className="inline-block">
                <Button variant="lime">
                  Open AgriWise Assistant <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* BENEFITS BENTO */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <ScrollReveal className="mx-auto max-w-2xl text-center">
          <Badge tone="emerald">Why AgriWise AI</Badge>
          <h2 className="mt-3 text-3xl font-extrabold text-forest-950 sm:text-4xl">
            Engineered for real farms and responsible AI
          </h2>
        </ScrollReveal>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((b, idx) => {
            const Icon = b.icon;
            return (
              <ScrollReveal key={b.title} delay={idx * 0.06}>
                <Card hover className="p-6 h-full space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-900 text-lime-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-forest-950">{b.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{b.desc}</p>
                </Card>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* TESTIMONIALS (CLEARLY DEMONSTRATION CONTENT) */}
      <section className="bg-canvas-soft border-t border-forest-900/6 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="mx-auto max-w-2xl text-center">
            <Badge tone="amber">Demonstration Content</Badge>
            <h2 className="mt-3 text-3xl font-extrabold text-forest-950 sm:text-4xl">
              Illustrative Grower Perspectives
            </h2>
            <p className="mt-2 text-xs text-slate-500">
              Note: The cards below are clearly labeled demonstration testimonials illustrating typical AgriWise AI use cases.
            </p>
          </ScrollReveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {DEMO_TESTIMONIALS.map((t, idx) => (
              <ScrollReveal key={t.name} delay={idx * 0.06}>
                <Card className="h-full p-6 flex flex-col">
                  <Leaf className="h-5 w-5 text-emerald-600 mb-3" />
                  <p className="flex-1 text-sm leading-relaxed text-slate-700">“{t.quote}”</p>
                  <div className="mt-5 border-t border-forest-900/8 pt-4">
                    <p className="text-sm font-bold text-forest-950">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.role}</p>
                  </div>
                </Card>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-agri-gradient animated-gradient p-10 text-center text-white shadow-elevated sm:p-14">
          <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
            Ready to monitor your crops more intelligently?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-forest-100/85">
            Upload a plant photograph, explore verified disease guides, or set up your farm workspace in minutes.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3.5">
            <Link to="/crop-doctor">
              <Button variant="lime" size="lg">
                Start Free Analysis <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/auth?mode=register">
              <Button variant="secondary" size="lg" className="!bg-white/10 !text-white !border-white/25 hover:!bg-white/20">
                Create Farmer Account
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
