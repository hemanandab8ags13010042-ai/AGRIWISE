import { useState } from 'react';
import { Mail, MapPin, Phone, Send, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input, Textarea } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.submitContact(form);
      setSent(true);
      setForm({ name: '', email: '', subject: '', message: '' });
      toast.success('Message received! We have saved your inquiry.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <Badge tone="emerald">Contact Us</Badge>
        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-forest-950">Get in touch with AgriWise AI</h1>
        <p className="mt-2 text-sm text-slate-600">
          Questions about model deployment, extension partnerships, or farm onboarding? Send our team a message.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-4">
          {[
            { icon: Mail, title: 'Email Support', value: 'support@agriwise.ai' },
            { icon: Phone, title: 'Agronomy Desk', value: '+1 (800) 555-0194 (Demo)' },
            { icon: MapPin, title: 'Headquarters', value: 'AgriTech Innovation Hub · Remote-first' },
          ].map((info) => {
            const Icon = info.icon;
            return (
              <Card key={info.title} className="p-5 flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{info.title}</p>
                  <p className="text-sm font-bold text-forest-950">{info.value}</p>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="lg:col-span-8 p-7">
          {sent ? (
            <div className="py-12 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h3 className="text-xl font-bold text-forest-950">Message Submitted</h3>
              <p className="text-sm text-slate-600">Thank you for reaching out. Your inquiry has been stored for administrator review.</p>
              <Button variant="secondary" onClick={() => setSent(false)}>Send Another Message</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Input label="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                <Input label="Email Address" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <Input label="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} required />
              <Textarea label="Message" rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required minLength={10} />
              <Button type="submit" variant="emerald" size="lg" loading={loading}>
                <Send className="h-4 w-4" />
                Send Message
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
