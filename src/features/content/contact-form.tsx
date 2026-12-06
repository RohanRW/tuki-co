'use client';

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';

export function ContactForm() {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        toast({
          title: 'Could not send message',
          description: data.error || 'Please verify all fields.',
          tone: 'error',
        });
        return;
      }
      setSubmitted(true);
      toast({
        title: 'Message sent',
        description: data.message || 'Thank you for contacting Tuki & Co.',
        tone: 'success',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl bg-cream/70 px-6 py-14 text-center">
        <CheckCircle2 className="h-10 w-10 text-emerald-700" />
        <h2 className="mt-4 font-serif text-[28px] italic text-ink">Thank you for writing to us</h2>
        <p className="mt-2 max-w-md text-sm text-ink-muted">
          Our Dhaka customer care team will reply shortly via email or WhatsApp.
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-7 h-11 rounded-full px-6"
          onClick={() => {
            setSubmitted(false);
            setSubject('');
            setMessage('');
          }}
        >
          Send Another Inquiry
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-3xl bg-white p-5 sm:p-8"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contactName">Your Name *</Label>
          <Input
            id="contactName"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contactEmail">Email Address *</Label>
          <Input
            id="contactEmail"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contactPhone">Phone / WhatsApp (Optional)</Label>
          <Input
            id="contactPhone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="017XXXXXXXX"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contactSubject">Subject *</Label>
          <Input
            id="contactSubject"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Order inquiry, sizing help, gifting..."
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contactMessage">Message *</Label>
        <Textarea
          id="contactMessage"
          required
          minLength={10}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can we help you today?"
          className="min-h-[130px]"
        />
      </div>

      <Button
        type="submit"
        variant="primaryDark"
        loading={submitting}
        className="h-12 w-full rounded-full px-8 text-[12px] font-semibold uppercase tracking-[0.14em] sm:w-auto"
      >
        {submitting ? 'Sending…' : 'Send Message'}
      </Button>
    </form>
  );
}
