import React, { useState, useEffect } from 'react';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { PageView } from '../types';
import { StoreLocatorSection } from './StoreLocator';

interface ContactViewProps {
  onNavigate?: (view: PageView) => void;
  onOpenStoreModal?: () => void;
}

const FAQ_ITEMS = [
  {
    q: 'Where is your store located and what are your operating hours?',
    a: "We are located at Shop 5, The Junction, 5 Inanda Road, Hillcrest (Upper Highway, Durban). We are open 7 days a week for dine-in, counter takeaways, and fast local doorstep delivery.",
  },
  {
    q: 'What delivery areas do you cover across the Upper Highway?',
    a: 'We provide prompt direct doorstep delivery across Hillcrest, Kloof, Gillitts, Waterfall, Winston Park, Assagay, and surrounding Upper Highway suburbs — at true in-store menu prices (saving 10%+ vs 3rd-party apps) with live driver tracking.',
  },
  {
    q: 'Do you cater for functions, birthdays, sports days, or corporate events?',
    a: "Yes, absolutely! We offer our full mobile gazebo setup, party feeds, and boxed meals for private celebrations, school events, and corporate gatherings. Visit our Functions page or WhatsApp Nonto at 062 623 8449.",
  },
  {
    q: "What signature bastings do you offer for your flame-grilled chicken?",
    a: "We baste our fresh chicken in your choice of 5 legendary Afro's flavours: Lemony (zesty & tangy), Sweet Chilli (sweet with a mild kick), BBQ (smokey & rich), Chilli (hot & fiery), and our famous 50/50 blend.",
  },
  {
    q: 'Are your chips frozen and what makes your chicken special?',
    a: 'Never frozen! Our chicken is always fresh, locally sourced, and flame-grilled to order. Our tjips are hand-cut fresh every single day from real South African potatoes, cooked skin-on, and seasoned with pure salt.',
  },
  {
    q: 'What payment options do you accept?',
    a: 'We accept online card payments, Instant EFT, Cash on Delivery / Collection, and mobile Speedpoint card machines upon handover.',
  },
];

export const ContactView: React.FC<ContactViewProps> = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    telephone: '',
    topic: 'Compliment',
    message: '',
  });
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;

    if (website.trim()) {
      setStatus('success');
      return;
    }

    if (!formData.name.trim() || !formData.email.trim() || !formData.telephone.trim() || !formData.message.trim()) {
      setStatus('error');
      setErrorMessage('Please fill in your name, email, phone number, and message.');
      return;
    }

    setStatus('sending');
    setErrorMessage('');

    try {
      const res = await fetch('/api/send-contact-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          telephone: formData.telephone.trim(),
          topic: formData.topic,
          message: formData.message.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not send message right now.');
      }

      setStatus('success');
      setFormData({ name: '', email: '', telephone: '', topic: 'Compliment', message: '' });
    } catch (err: any) {
      setStatus('error');
      setErrorMessage(
        err?.message ||
          'Unable to send right now. Please email info@afroschicken-hillcrest.co.za or WhatsApp us on 078 905 7975.'
      );
    }
  };

  return (
    <div className="min-h-screen bg-white text-black selection:bg-[#FFFF00] selection:text-black w-full max-w-full overflow-x-clip">
      {/* ── 1. YELLOW INTRO BANNER (Exact afroschicken.co.za/contact .intro) ── */}
      <section className="w-full bg-[#FFFF00] text-black pt-[64px] pb-[32px] px-[20px] md:pt-[88px] md:pb-[40px] md:px-[40px] xl:pt-[104px] xl:pb-[48px] xl:px-[64px]">
        <div className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-[32px] xl:gap-[64px]">
          <h1 className="font-black-grotesque text-[60px] md:text-[88px] xl:text-[120px] uppercase leading-[0.86] tracking-[0.01em] text-black">
            TALK
            <br />
            TO US
          </h1>

          <div className="max-w-[440px]">
            <p className="text-[16px] xl:text-[17px] font-normal uppercase tracking-[0.02em] leading-[1.4] text-black">
              WANT TO TELL US IF WE&apos;RE KIFF OR KAK, OR MAYBE YOU JUST HAVE A QUESTION FOR OUR HILLCREST SHOP? WE
              WANT TO HEAR FROM YOU!
            </p>
          </div>
        </div>
      </section>

      {/* ── 2. SPLIT CONTACT SECTION: HOWZIT. HEITA. HELLO. + DIRECT FORM (Exact .block .split--top) ── */}
      <section className="bg-white py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-[48px] xl:gap-[96px] items-start">
          {/* Left: Heading + Official .mails Bordered Contact Cards */}
          <div>
            <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black">
              EMAIL OR CALL US
            </div>
            <svg
              width="78"
              height="16"
              viewBox="0 0 78 16"
              fill="none"
              aria-hidden="true"
              className="my-[24px] block"
            >
              <path
                d="M2 13L11 4L20 13L29 4L38 13L47 4L56 13L65 4L74 13"
                stroke="#000000"
                strokeWidth="4.5"
                strokeLinecap="butt"
              />
            </svg>
            <h2 className="font-black-grotesque text-[34px] md:text-[44px] xl:text-[56px] font-black uppercase leading-[0.9] tracking-[0.02em] text-black">
              HOWZIT.
              <br />
              HEITA.
              <br />
              HELLO.
            </h2>

            <div className="mt-[40px] grid grid-cols-1 sm:grid-cols-2 gap-[20px]">
              <a
                href="mailto:info@afroschicken-hillcrest.co.za"
                className="grid gap-[8px] p-[24px] xl:p-[28px] border-2 border-black rounded-[6px] bg-white hover:bg-[#FFFF00] transition-colors duration-300"
              >
                <span className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] text-black">
                  GENERAL ENQUIRIES
                </span>
                <strong className="font-black-grotesque text-[16px] xl:text-[18px] font-black tracking-[0.02em] text-black break-all">
                  info@afroschicken-hillcrest.co.za
                </strong>
              </a>

              <a
                href="https://wa.me/27789057975?text=Howzit%20Afro's%20Hillcrest!%20I'd%20like%20to%20get%20in%20touch."
                target="_blank"
                rel="noopener noreferrer"
                className="grid gap-[8px] p-[24px] xl:p-[28px] border-2 border-black rounded-[6px] bg-white hover:bg-[#FFFF00] transition-colors duration-300"
              >
                <span className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] text-black">
                  CALL / WHATSAPP
                </span>
                <strong className="font-black-grotesque text-[18px] xl:text-[20px] font-black tracking-[0.02em] text-black">
                  078 905 7975
                </strong>
              </a>

              <a
                href="mailto:nonto@afroschicken-hillcrest.co.za"
                className="sm:col-span-2 grid gap-[8px] p-[24px] xl:p-[28px] border-2 border-black rounded-[6px] bg-white hover:bg-[#FFFF00] transition-colors duration-300"
              >
                <span className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] text-black">
                  FUNCTIONS &amp; CATERING
                </span>
                <strong className="font-black-grotesque text-[17px] xl:text-[20px] font-black tracking-[0.02em] text-black break-all">
                  nonto@afroschicken-hillcrest.co.za
                </strong>
              </a>
            </div>
          </div>

          {/* Right: Exact Official 2-Column Contact Form */}
          <div>
            {status === 'success' ? (
              <div className="space-y-[20px]">
                <div className="bg-black text-[#FFFF00] py-[28px] px-[32px] rounded-[6px] text-[15px] font-bold uppercase tracking-[0.1em]">
                  LEKKER — WE&apos;VE GOT IT. WE&apos;LL BE IN TOUCH SOON.
                </div>
                <p className="text-[16px] text-[#4D4D4D] leading-[1.5]">
                  Your message has been sent straight to Nonto and the Afro&apos;s Chicken Hillcrest team.
                </p>
                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  className="inline-flex items-center h-[52px] px-[24px] rounded-[6px] border-2 border-black bg-white hover:bg-[#FFFF00] text-black text-[14px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                >
                  SEND ANOTHER MESSAGE
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-x-[24px] gap-y-[20px]">
                <div className="grid gap-[8px]">
                  <label htmlFor="ct-name" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    YOUR NAME
                  </label>
                  <input
                    id="ct-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full h-[56px] px-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal focus:outline-none focus:ring-2 focus:ring-black/30"
                  />
                </div>

                <div className="grid gap-[8px]">
                  <label htmlFor="ct-email" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    EMAIL
                  </label>
                  <input
                    id="ct-email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full h-[56px] px-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal focus:outline-none focus:ring-2 focus:ring-black/30"
                  />
                </div>

                <div className="grid gap-[8px]">
                  <label htmlFor="ct-phone" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    PHONE / WHATSAPP
                  </label>
                  <input
                    id="ct-phone"
                    type="tel"
                    required
                    value={formData.telephone}
                    onChange={(e) => setFormData({ ...formData, telephone: e.target.value })}
                    className="w-full h-[56px] px-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal focus:outline-none focus:ring-2 focus:ring-black/30"
                  />
                </div>

                <div className="grid gap-[8px]">
                  <label htmlFor="ct-topic" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    TOPIC
                  </label>
                  <select
                    id="ct-topic"
                    value={formData.topic}
                    onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                    className="w-full h-[56px] px-[16px] pr-[44px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal appearance-none focus:outline-none focus:ring-2 focus:ring-black/30"
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 16px center',
                      backgroundSize: '20px',
                    }}
                  >
                    <option value="Compliment">Compliment</option>
                    <option value="Complaint">Complaint</option>
                    <option value="Suggestion">Suggestion</option>
                    <option value="Order Enquiry">Order Enquiry</option>
                    <option value="Something else">Something else</option>
                  </select>
                </div>

                <div className="sm:col-span-2 grid gap-[8px]">
                  <label htmlFor="ct-message" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    YOUR MESSAGE
                  </label>
                  <textarea
                    id="ct-message"
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full h-[160px] p-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal resize-y focus:outline-none focus:ring-2 focus:ring-black/30"
                  />
                </div>

                {/* Hidden Honeypot */}
                <div className="absolute -left-[10000px] overflow-hidden" aria-hidden="true">
                  <label htmlFor="ct-website">Website</label>
                  <input
                    id="ct-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                {status === 'error' && errorMessage && (
                  <div className="sm:col-span-2 text-[13px] font-bold text-red-700" role="status">
                    {errorMessage}
                  </div>
                )}

                <div className="sm:col-span-2 flex justify-start pt-[4px]">
                  <button
                    type="submit"
                    disabled={status === 'sending'}
                    className="inline-flex items-center justify-center gap-[10px] h-[52px] px-[32px] rounded-[6px] border-2 border-[#FFFF00] bg-[#FFFF00] hover:bg-black hover:border-black text-black hover:text-[#FFFF00] text-[14px] font-bold uppercase tracking-[0.14em] transition-colors duration-300 cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
                  >
                    <ArrowRight className="w-[18px] h-[18px] stroke-[2.2]" />
                    <span>{status === 'sending' ? 'SENDING...' : 'SEND MESSAGE'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ── 3. RATHER POP IN? HILLCREST SHOP LOCATION & INTERACTIVE GOOGLE MAP ── */}
      <div className="bg-[#F3F4F4] border-y border-black/10">
        <StoreLocatorSection />
      </div>

      {/* ── 4. FREQUENTLY ASKED QUESTIONS (Clean Afro's Bordered Accordion) ── */}
      <section id="faqs-section" className="bg-white py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px]">
        <div className="max-w-4xl mx-auto">
          <header className="grid justify-items-center text-center mb-[40px] md:mb-[48px]">
            <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black mb-[16px]">
              GOT QUESTIONS?
            </div>
            <h2 className="font-black-grotesque text-[36px] md:text-[52px] xl:text-[64px] font-black uppercase leading-[0.92] tracking-[0.02em] text-black">
              FREQUENTLY ASKED
              <br />
              QUESTIONS.
            </h2>
            <svg
              width="78"
              height="16"
              viewBox="0 0 78 16"
              fill="none"
              aria-hidden="true"
              className="mt-[24px] block"
            >
              <path
                d="M2 13L11 4L20 13L29 4L38 13L47 4L56 13L65 4L74 13"
                stroke="#000000"
                strokeWidth="4.5"
                strokeLinecap="butt"
              />
            </svg>
          </header>

          <div className="space-y-[14px]">
            {FAQ_ITEMS.map((item, index) => {
              const isExpanded = expandedFaq === index;
              return (
                <div
                  key={index}
                  className={`rounded-[6px] border-2 border-black overflow-hidden transition-colors ${
                    isExpanded ? 'bg-[#FFFF00]' : 'bg-white hover:bg-[#F3F4F4]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedFaq(isExpanded ? null : index)}
                    className="w-full p-[20px] sm:p-[24px] text-left flex items-center justify-between gap-4 font-black-grotesque text-[16px] sm:text-[18px] font-black uppercase tracking-[0.02em] text-black cursor-pointer"
                  >
                    <span>{item.q}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-black shrink-0 stroke-[2.5]" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-black shrink-0 stroke-[2.5]" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="px-[20px] pb-[22px] sm:px-[24px] sm:pb-[24px] text-[15px] sm:text-[16px] text-black/85 leading-[1.55] border-t-2 border-black/15 pt-[16px] bg-white">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
