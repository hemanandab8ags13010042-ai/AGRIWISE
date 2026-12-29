import { useCallback, useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Calculator, Plus, Trash2, Wallet } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { CropSelect } from '../components/ui/CropSelect';

const BAR_COLORS = ['#059669', '#0d9488', '#d97706', '#2563eb', '#7c3aed', '#64748b'];

export function FinancialPlanningPage() {
  const toast = useToast();
  const [ledger, setLedger] = useState({ entries: [], summary: { total_expenses: 0, total_revenue: 0, net_profit: 0 } });
  const [estForm, setEstForm] = useState({
    crop_name: 'Maize', area_acres: 3, seed_cost: 4200, fertilizer_cost: 6800,
    pesticide_cost: 3500, labor_cost: 12000, irrigation_cost: 3000, machinery_misc_cost: 4500,
    market_price_per_tonne: 22500,
  });
  const [estimate, setEstimate] = useState(null);
  const [entryForm, setEntryForm] = useState({ crop_name: 'Maize', entry_type: 'expense', category: 'Fertilizer', description: '', amount: '' });

  const load = useCallback(() => {
    api.finance().then(setLedger).catch(() => null);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleEstimate = async (e) => {
    e.preventDefault();
    try {
      const payload = Object.fromEntries(Object.entries(estForm).map(([k, v]) => [k, k === 'crop_name' ? v : Number(v)]));
      const data = await api.estimateProfit(payload);
      setEstimate(data);
      toast.success('Profitability analysis calculated using ML yield estimate.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddEntry = async (e) => {
    e.preventDefault();
    try {
      await api.addExpense({ ...entryForm, amount: Number(entryForm.amount) });
      setEntryForm({ ...entryForm, description: '', amount: '' });
      toast.success('Ledger entry saved.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    await api.deleteExpense(id);
    load();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge tone="amber"><Wallet className="h-3.5 w-3.5" />Financial Planning</Badge>
        <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">Cultivation Cost, Revenue &amp; ROI</h1>
        <p className="mt-1 text-sm text-slate-600">Estimate break-even price and net margin paired with the ML yield model, and track real farm expenses &amp; harvest revenue.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-6">
          <h3 className="text-sm font-bold text-forest-950 mb-4 flex items-center gap-2"><Calculator className="h-4 w-4 text-emerald-600" />Profitability Estimator (INR)</h3>
          <form onSubmit={handleEstimate} className="space-y-3">
            <CropSelect label="Crop" value={estForm.crop_name} onChange={(e) => setEstForm({ ...estForm, crop_name: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Area (Acres)" type="number" step="0.1" value={estForm.area_acres} onChange={(e) => setEstForm({ ...estForm, area_acres: e.target.value })} />
              <Input label="Market Price / Tonne" type="number" value={estForm.market_price_per_tonne} onChange={(e) => setEstForm({ ...estForm, market_price_per_tonne: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Seed Cost" type="number" value={estForm.seed_cost} onChange={(e) => setEstForm({ ...estForm, seed_cost: e.target.value })} />
              <Input label="Fertilizer Cost" type="number" value={estForm.fertilizer_cost} onChange={(e) => setEstForm({ ...estForm, fertilizer_cost: e.target.value })} />
              <Input label="Pesticide Cost" type="number" value={estForm.pesticide_cost} onChange={(e) => setEstForm({ ...estForm, pesticide_cost: e.target.value })} />
              <Input label="Labor Cost" type="number" value={estForm.labor_cost} onChange={(e) => setEstForm({ ...estForm, labor_cost: e.target.value })} />
              <Input label="Irrigation Cost" type="number" value={estForm.irrigation_cost} onChange={(e) => setEstForm({ ...estForm, irrigation_cost: e.target.value })} />
              <Input label="Machinery & Misc" type="number" value={estForm.machinery_misc_cost} onChange={(e) => setEstForm({ ...estForm, machinery_misc_cost: e.target.value })} />
            </div>
            <Button type="submit" variant="emerald" className="w-full">Calculate Net Profit &amp; ROI</Button>
          </form>
        </Card>

        <div className="lg:col-span-7 space-y-5">
          {estimate && (
            <>
              <div className="grid gap-3 sm:grid-cols-4">
                <Card className="p-4"><p className="text-[11px] text-slate-500">Total Cost</p><p className="text-xl font-extrabold text-rose-700">₹{estimate.total_cost.toLocaleString()}</p></Card>
                <Card className="p-4"><p className="text-[11px] text-slate-500">Est. Revenue</p><p className="text-xl font-extrabold text-emerald-700">₹{estimate.expected_revenue.toLocaleString()}</p></Card>
                <Card className="p-4"><p className="text-[11px] text-slate-500">Net Profit</p><p className={`text-xl font-extrabold ${estimate.net_profit >= 0 ? 'text-forest-950' : 'text-rose-700'}`}>₹{estimate.net_profit.toLocaleString()}</p></Card>
                <Card className="p-4"><p className="text-[11px] text-slate-500">ROI / Break-even</p><p className="text-lg font-extrabold text-emerald-700">{estimate.roi_percent}%</p><p className="text-[10px] text-slate-500">₹{estimate.breakeven_price_per_tonne.toLocaleString()}/t</p></Card>
              </div>
              <Card className="p-5">
                <h4 className="text-sm font-bold text-forest-950 mb-3">Cost Breakdown ({estimate.total_tonnes} t est. harvest)</h4>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={estimate.cost_breakdown}>
                      <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString()}`, 'Cost']} />
                      <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                        {estimate.cost_breakdown.map((_, i) => <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </>
          )}

          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-forest-950">Actual Farm Expense &amp; Revenue Ledger</h3>
              <div className="flex gap-2 text-xs">
                <Badge tone="rose">Exp: ₹{ledger.summary.total_expenses.toLocaleString()}</Badge>
                <Badge tone="emerald">Rev: ₹{ledger.summary.total_revenue.toLocaleString()}</Badge>
                <Badge tone="forest">Net: ₹{ledger.summary.net_profit.toLocaleString()}</Badge>
              </div>
            </div>
            <form onSubmit={handleAddEntry} className="grid sm:grid-cols-5 gap-2 items-end">
              <Select label="Type" value={entryForm.entry_type} onChange={(e) => setEntryForm({ ...entryForm, entry_type: e.target.value })} options={['expense', 'revenue']} />
              <Input label="Category" value={entryForm.category} onChange={(e) => setEntryForm({ ...entryForm, category: e.target.value })} />
              <Input label="Description" value={entryForm.description} onChange={(e) => setEntryForm({ ...entryForm, description: e.target.value })} required />
              <Input label="Amount (₹)" type="number" min="0" value={entryForm.amount} onChange={(e) => setEntryForm({ ...entryForm, amount: e.target.value })} required />
              <Button type="submit" variant="primary"><Plus className="h-4 w-4" />Add</Button>
            </form>
            {ledger.entries.length > 0 && (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pt-2 border-t border-forest-900/8">
                {ledger.entries.map((en) => (
                  <div key={en.id} className="flex items-center justify-between rounded-xl bg-canvas-soft px-3 py-2 text-xs">
                    <div><strong>{en.description}</strong> <span className="text-slate-500">· {en.category} · {en.entry_date}</span></div>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold ${en.entry_type === 'revenue' ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {en.entry_type === 'revenue' ? '+' : '-'}₹{Number(en.amount).toLocaleString()}
                      </span>
                      <button onClick={() => handleDelete(en.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
