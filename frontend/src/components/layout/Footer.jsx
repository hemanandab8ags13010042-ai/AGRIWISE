import { Link } from 'react-router-dom';
import { Leaf, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-forest-950 text-forest-100/80 border-t border-forest-800/60">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600/25 border border-lime-400/30 text-lime-300">
                <Leaf className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-extrabold text-white">
                AgriWise <span className="text-lime-400">AI</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-forest-100/65">
              Intelligent crop health analysis and agricultural decision support designed to help growers make clearer, evidence-informed field decisions.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Decision Support · Not a Substitute for Field Agronomy
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Analysis Tools</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/crop-doctor" className="hover:text-lime-300 transition">AI Crop Doctor</Link></li>
              <li><Link to="/crop-identification" className="hover:text-lime-300 transition">Crop Identification</Link></li>
              <li><Link to="/disease-detection" className="hover:text-lime-300 transition">Disease Detection</Link></li>
              <li><Link to="/assistant" className="hover:text-lime-300 transition">AgriWise Assistant</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Planning &amp; Knowledge</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/crop-recommendation" className="hover:text-lime-300 transition">Crop Recommendation</Link></li>
              <li><Link to="/fertilizer-recommendation" className="hover:text-lime-300 transition">Fertilizer Guidance</Link></li>
              <li><Link to="/irrigation-planner" className="hover:text-lime-300 transition">Irrigation Planner</Link></li>
              <li><Link to="/knowledge-base" className="hover:text-lime-300 transition">Disease Knowledge Base</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Platform</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/dashboard" className="hover:text-lime-300 transition">Farmer Dashboard</Link></li>
              <li><Link to="/history" className="hover:text-lime-300 transition">Analysis History</Link></li>
              <li><Link to="/about" className="hover:text-lime-300 transition">About AgriWise AI</Link></li>
              <li><Link to="/contact" className="hover:text-lime-300 transition">Contact Support</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-forest-800 pt-6 text-xs text-forest-200/55">
          <p>© {new Date().getFullYear()} AgriWise AI. Built for responsible agricultural intelligence.</p>
          <p>Always verify critical disease or chemical decisions with certified agricultural extension services.</p>
        </div>
      </div>
    </footer>
  );
}
