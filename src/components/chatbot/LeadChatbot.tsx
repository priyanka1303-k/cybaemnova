import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import logoIcon from '@/assets/logo-icon.png';

type Step = 'greeting' | 'interest' | 'name' | 'email' | 'company' | 'done';

interface ChatMessage {
  from: 'bot' | 'user';
  text: string;
  options?: { label: string; value: string }[];
}

const INTEREST_OPTIONS = [
  { label: '💼 CRM & Sales', value: 'CRM' },
  { label: '🛡️ IT Monitoring', value: 'IT Monitoring' },
  { label: '⚙️ AMC Management', value: 'AMC Management' },
  { label: '🚀 All-in-One Platform', value: 'All-in-One' },
];

const LeadChatbot: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>('greeting');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [leadData, setLeadData] = useState({ name: '', email: '', company: '', interest: '' });
  const [pulse, setPulse] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setPulse(false), 8000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const addBot = (text: string, options?: ChatMessage['options']) => {
    setMessages(prev => [...prev, { from: 'bot', text, options }]);
  };

  const addUser = (text: string) => {
    setMessages(prev => [...prev, { from: 'user', text }]);
  };

  const handleOpen = () => {
    setOpen(true);
    setPulse(false);
    if (messages.length === 0) {
      setTimeout(() => {
        addBot("Hi 👋 Welcome to Cybaem Nova!\n\nI can help you find the right solution. What are you looking for?", INTEREST_OPTIONS);
        setStep('interest');
      }, 400);
    }
  };

  const handleOptionClick = (option: { label: string; value: string }) => {
    addUser(option.label);
    setLeadData(prev => ({ ...prev, interest: option.value }));
    setTimeout(() => {
      addBot(`Great choice! ${option.value} is one of our strongest modules. 💪\n\nCan I get your name?`);
      setStep('name');
    }, 500);
  };

  const handleSend = async () => {
    const val = input.trim();
    if (!val) return;
    addUser(val);
    setInput('');

    if (step === 'name') {
      setLeadData(prev => ({ ...prev, name: val }));
      setTimeout(() => {
        addBot(`Nice to meet you, ${val}! 😊\n\nWhat's your email address?`);
        setStep('email');
      }, 400);
    } else if (step === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        setTimeout(() => addBot("That doesn't look like a valid email. Could you try again?"), 300);
        return;
      }
      setLeadData(prev => ({ ...prev, email: val }));
      setTimeout(() => {
        addBot("And your company name? (or type 'skip' to skip)");
        setStep('company');
      }, 400);
    } else if (step === 'company') {
      const company = val.toLowerCase() === 'skip' ? '' : val;
      const finalData = { ...leadData, company };
      setLeadData(finalData);
      setSending(true);

      try {
        const params = new URLSearchParams(window.location.search);
        await supabase.from('website_leads').insert({
          name: finalData.name,
          email: finalData.email,
          company: finalData.company || null,
          interest: finalData.interest,
          source_page: 'chatbot',
          utm_source: params.get('utm_source') || null,
          utm_medium: params.get('utm_medium') || null,
          utm_campaign: params.get('utm_campaign') || null,
        });
      } catch (err) {
        console.error('Chatbot lead error:', err);
      }

      setSending(false);
      setTimeout(() => {
        addBot("Thanks! 🎉 Our team will reach out shortly.\n\nIn the meantime, would you like to:");
        addBot("", [
          { label: '🚀 Start Free Trial', value: '/register' },
          { label: '📅 Book a Demo', value: '/contact' },
        ]);
        setStep('done');
      }, 500);
    }
  };

  const handleFinalAction = (value: string) => {
    window.location.href = value;
  };

  return (
    <>
      {/* Floating button */}
      {!open && (
        <button
          onClick={handleOpen}
          className="fixed bottom-6 right-6 z-50 w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-[0_8px_30px_hsl(234,89%,54%,0.35)] hover:shadow-[0_12px_40px_hsl(234,89%,54%,0.5)] hover:scale-105 transition-all duration-300 flex items-center justify-center group"
          aria-label="Open chat"
        >
          <img src={logoIcon} alt="Chat" className="w-9 h-9 rounded-lg group-hover:scale-110 transition-transform drop-shadow-md" />
          {pulse && (
            <>
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-success rounded-full animate-ping" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-success rounded-full" />
            </>
          )}
        </button>
      )}

      {/* Chat window */}
      {open && (
        <div className="fixed bottom-6 right-6 z-50 w-[360px] max-w-[calc(100vw-2rem)] h-[500px] max-h-[calc(100vh-4rem)] rounded-2xl shadow-2xl border border-border bg-card flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
          {/* Header */}
          <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center gap-3">
            <img src={logoIcon} alt="Cybaem" className="w-8 h-8 rounded-full bg-white/10 p-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm">Cybaem Nova</p>
              <p className="text-xs opacity-80">Online · Typically replies instantly</p>
            </div>
            <button onClick={() => setOpen(false)} className="p-1 rounded-full hover:bg-white/20 transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-muted/30">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] ${msg.from === 'user' ? '' : ''}`}>
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line ${
                      msg.from === 'user'
                        ? 'bg-primary text-primary-foreground rounded-br-md'
                        : 'bg-card border border-border text-card-foreground rounded-bl-md shadow-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {msg.options && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      {msg.options.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => step === 'done' ? handleFinalAction(opt.value) : handleOptionClick(opt)}
                          className="text-left text-sm px-3 py-2 rounded-xl border border-border bg-card hover:bg-accent/10 hover:border-primary/30 transition-colors text-foreground"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          {step !== 'greeting' && step !== 'interest' && step !== 'done' && (
            <div className="px-3 py-2.5 border-t border-border bg-card">
              <form
                onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                className="flex gap-2"
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    step === 'name' ? 'Your name...'
                    : step === 'email' ? 'your@email.com'
                    : 'Company name...'
                  }
                  className="flex-1 text-sm rounded-xl"
                  autoFocus
                  disabled={sending}
                />
                <Button type="submit" size="icon" className="rounded-xl shrink-0" disabled={sending || !input.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default LeadChatbot;
