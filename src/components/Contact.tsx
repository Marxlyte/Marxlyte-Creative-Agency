import React, { useState } from 'react';
import { Mail, MapPin, MessageSquare, Send, CheckCircle2 } from 'lucide-react';

export default function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState('Social Media Management');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSubmitted(true);
  };

  return (
      <section className="py-24 px-6 relative overflow-hidden bg-bg-main">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
            <div className="space-y-12 animate">
              <div className="space-y-6">
                <h2 className="text-5xl md:text-7xl font-bold tracking-tighter">
                  READY TO STOP <br />
                  <span className="text-primary-light">BEING INVISIBLE?</span>
                </h2>
                <p className="text-xl text-text-secondary max-w-md">
                  Stop losing customers to your competitors. Let's build your growth engine today.
                </p>
              </div>

              <div className="space-y-8">
                <div className="flex items-center gap-6 group">
                  <div className="w-14 h-14 rounded-2xl bg-card-bg border border-border-subtle flex items-center justify-center group-hover:bg-primary group-hover:text-white text-primary-light transition-all">
                    <Mail className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-text-secondary uppercase tracking-widest">Email Us</p>
                    <p className="text-xl font-bold">marxlyte@gmail.com</p>
                  </div>
                </div>

                <div className="flex items-center gap-6 group">
                  <div className="w-14 h-14 rounded-2xl bg-card-bg border border-border-subtle flex items-center justify-center group-hover:bg-emerald-500/20 group-hover:text-emerald-400 text-emerald-400 transition-all">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-text-secondary uppercase tracking-widest">WhatsApp</p>
                    <p className="text-xl font-bold">+2347063849067</p>
                  </div>
                </div>

                <div className="flex items-center gap-6 group">
                  <div className="w-14 h-14 rounded-2xl bg-card-bg border border-border-subtle flex items-center justify-center group-hover:bg-primary group-hover:text-white text-primary-light transition-all">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-text-secondary uppercase tracking-widest">Office</p>
                    <p className="text-xl font-bold">Digital Hub, Innovation St.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="card p-8 md:p-12 animate cta glow-primary">
              {submitted ? (
                <div className="py-12 text-center space-y-6">
                  <div className="w-16 h-16 rounded-2xl bg-primary/20 text-primary-light flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h3 className="text-3xl font-bold">Message Received</h3>
                  <p className="text-text-secondary max-w-md mx-auto">
                    Thank you, {name}. Our team will review your goals for {service} and follow up at {email}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setName('');
                      setEmail('');
                      setMessage('');
                    }}
                    className="btn-primary"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              ) : (
                <form className="space-y-6" onSubmit={handleSubmit}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-text-secondary">Full Name</label>
                      <input 
                        type="text" 
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full px-6 py-4 rounded-xl bg-bg-secondary border border-border-subtle focus:border-primary-light focus:outline-none transition-all text-text-main"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-text-secondary">Email Address</label>
                      <input 
                        type="email" 
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="john@company.com"
                        className="w-full px-6 py-4 rounded-xl bg-bg-secondary border border-border-subtle focus:border-primary-light focus:outline-none transition-all text-text-main"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-text-secondary">Service Needed</label>
                    <select
                      value={service}
                      onChange={(e) => setService(e.target.value)}
                      className="w-full px-6 py-4 rounded-xl bg-bg-secondary border border-border-subtle focus:border-primary-light focus:outline-none transition-all appearance-none text-text-main"
                    >
                      <option className="bg-bg-secondary">Social Media Management</option>
                      <option className="bg-bg-secondary">Paid Advertising</option>
                      <option className="bg-bg-secondary">Website Design</option>
                      <option className="bg-bg-secondary">PR & Branding</option>
                      <option className="bg-bg-secondary">Full Growth Package</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-text-secondary">Message</label>
                    <textarea 
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your business goals..."
                      className="w-full px-6 py-4 rounded-xl bg-bg-secondary border border-border-subtle focus:border-primary-light focus:outline-none transition-all resize-none text-text-main"
                    />
                  </div>

                  <button type="submit" className="btn-primary w-full py-6 group glow-primary">
                    Send Message
                    <Send className="w-5 h-5 group-hover:translate-x-1 transition-transform ml-2" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
  );
}
