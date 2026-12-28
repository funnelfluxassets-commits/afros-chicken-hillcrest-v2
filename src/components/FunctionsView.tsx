import React, { useState, useEffect } from 'react';
import { ArrowRight, MessageSquare } from 'lucide-react';
import { PageView } from '../types';
import { getCdnUrl } from '../utils/cdn';

interface FunctionsViewProps {
  onNavigate: (view: PageView) => void;
}

const EVENT_TILES = [
  {
    num: '01',
    title: 'BIRTHDAYS',
    desc: "From your gogo's 80th to the kids' party.",
  },
  {
    num: '02',
    title: 'WEDDINGS',
    desc: 'Feed the whole family, aunties included.',
  },
  {
    num: '03',
    title: 'YEAR-END PARTIES',
    desc: 'At the office or at home — we set up on site.',
  },
  {
    num: '04',
    title: 'SPORTS EVENTS',
    desc: 'Club days, tournaments & weekend fixtures across the Upper Highway.',
  },
  {
    num: '05',
    title: 'SCHOOL EVENTS',
    desc: 'Sports days, fundraisers & matric farewells, sorted.',
  },
];

const HILLCREST_GALLERY = [
  {
    tag: 'ON-SITE SETUP',
    title: 'LIVE GAZEBO SETUP',
    desc: 'Fully equipped mobile gazebo catering on-site, serving flame-grilled chicken and fresh tjips hot off the grill.',
    image: '/assets/afros/functions/F1.webp',
    alt: "Afro's Hillcrest Mobile Gazebo Event Setup",
  },
  {
    tag: 'COMMUNITY & JOLS',
    title: 'OUTDOOR GATHERINGS',
    desc: 'Friends and family sharing good times and authentic Durban flavours that bring everyone together.',
    image: '/assets/afros/functions/F2.webp',
    alt: "Afro's Hillcrest Outdoor Gatherings & Celebrations",
  },
  {
    tag: 'HILLCREST CREW',
    title: 'OUR CATERING CREW',
    desc: 'Passionate, friendly team members committed to quick turnaround, warm hospitality, and zero compromise on taste.',
    image: '/assets/afros/functions/F3.webp',
    alt: "Afro's Hillcrest Dedicated Catering Crew",
  },
  {
    tag: 'GUARANTEED GEES',
    title: 'HAPPY GUESTS',
    desc: 'Crowd-pleasing food served hot in convenient meal boxes, keeping your guests fully satisfied and energized.',
    image: '/assets/afros/functions/F4.webp',
    alt: 'Happy Guests and Function Gees at Hillcrest',
  },
];

export const FunctionsView: React.FC<FunctionsViewProps> = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    date: '',
    eventType: 'Birthday',
    guestCount: '',
    notes: '',
  });

  const [submitted, setSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorNote, setErrorNote] = useState('');
  const [website, setWebsite] = useState('');

  const scrollToEnquire = () => {
    const el = document.getElementById('enquire');
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;
    setErrorNote('');
    setIsSending(true);

    try {
      const res = await fetch('/api/send-functions-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          date: formData.date,
          eventType: formData.eventType,
          guestCount: formData.guestCount.trim(),
          notes: formData.notes.trim(),
          website,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not send enquiry right now.');
      }

      setSubmitted(true);
    } catch (err: any) {
      setErrorNote(err?.message || 'Could not send enquiry right now. Please try again or WhatsApp us.');
    } finally {
      setIsSending(false);
    }
  };

  const handleWhatsAppChat = () => {
    const text = encodeURIComponent(
      `Howzit Afro's Hillcrest! I'd like to book catering for a function:

• Name: ${formData.name || 'Not provided'}
• Phone: ${formData.phone || 'Not provided'}
• Event Type: ${formData.eventType}
• Date: ${formData.date || 'TBD'}
• Estimated Guests: ${formData.guestCount || 'TBD'}
• Notes: ${formData.notes || 'None'}`
    );
    window.open(`https://wa.me/27626238449?text=${text}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-white text-black selection:bg-[#FFFF00] selection:text-black w-full max-w-full overflow-x-clip">
      {/* ── 1. YELLOW INTRO BANNER (Exact afroschicken.co.za/functions .intro) ── */}
      <section className="w-full bg-[#FFFF00] text-black pt-[64px] pb-[32px] px-[20px] md:pt-[88px] md:pb-[40px] md:px-[40px] xl:pt-[104px] xl:pb-[48px] xl:px-[64px]">
        <div className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-[32px] xl:gap-[64px]">
          <h1 className="font-black-grotesque text-[60px] md:text-[88px] xl:text-[120px] uppercase leading-[0.86] tracking-[0.01em] text-black">
            WE DO
            <br />
            FUNCTIONS
          </h1>

          <div className="grid gap-[24px] justify-items-start max-w-[420px]">
            <p className="text-[16px] xl:text-[17px] font-normal uppercase tracking-[0.02em] leading-[1.4] text-black">
              WE DIG A GOOD JOL. IF YOU&apos;RE PLANNING YOUR GOGO&apos;S BIRTHDAY, A WEDDING OR YOUR END OF YEAR PARTY
              THEN WE&apos;LL BRING THE GEES!
            </p>

            <button
              type="button"
              onClick={scrollToEnquire}
              className="inline-flex items-center gap-[10px] h-[52px] px-[32px] rounded-[6px] border-2 border-black bg-black text-white hover:bg-white hover:text-black text-[14px] font-bold uppercase tracking-[0.14em] transition-colors duration-300 cursor-pointer"
            >
              <ArrowRight className="w-[18px] h-[18px] stroke-[2.2]" />
              <span>BOOK A FUNCTION</span>
            </button>
          </div>
        </div>
      </section>

      {/* ── 2. SPLIT FEATURE BLOCK: GAZEBO SET-UP + WE BRING THE GEES (Exact .block .split) ── */}
      <section className="bg-white py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-[48px] xl:gap-[96px] items-center">
          <div className="relative rounded-[6px] overflow-hidden border-2 border-black bg-[#F3F4F4]">
            <img
              src={getCdnUrl('/assets/afros/functions/F5.webp')}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/assets/afros/functions/F5.webp';
              }}
              alt="We Do Functions at Afro's Hillcrest"
              className="w-full h-auto object-contain block"
            />
            <span className="absolute left-0 top-[24px] bg-black text-[#FFFF00] py-[10px] px-[24px] rounded-r-[6px] text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2]">
              HILLCREST GAZEBO SET-UP
            </span>
          </div>

          <div>
            <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black">
              BIG OR SMALL, HOME OR OFFICE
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
              WE BRING
              <br />
              THE GEES.
            </h2>
            <div className="mt-[32px] space-y-[20px] text-[17px] xl:text-[19px] font-normal leading-[1.55] text-[#4D4D4D]">
              <p>
                You have enough to organise. Leave the food to us. Our Hillcrest gazebo set-up is perfect for big &amp;
                small events or functions at your home, school, or office.
              </p>
              <p>
                Served fresh off the grill by our dedicated <strong className="text-black font-bold">Hillcrest crew</strong>{' '}
                across <strong className="text-black font-bold">Hillcrest, Kloof, Waterfall, Gillitts &amp; the Upper Highway</strong>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. LIGHT GREY PANEL: ANY EXCUSE FOR A JOL (5 Official Hover-Yellow Tiles) ── */}
      <section className="bg-[#F3F4F4] py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px]">
        <header className="grid justify-items-center text-center mb-[40px] md:mb-[48px] xl:mb-[64px]">
          <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black mb-[16px]">
            WE BRING THE GEES
          </div>
          <h2 className="font-black-grotesque text-[44px] md:text-[64px] xl:text-[88px] font-black uppercase leading-[0.9] tracking-[0.02em] text-black">
            ANY EXCUSE
            <br />
            FOR A JOL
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

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-[24px]">
          {EVENT_TILES.map((tile, idx) => (
            <article
              key={tile.num}
              className={`border-2 border-black rounded-[6px] p-[24px] xl:p-[32px] bg-white hover:bg-[#FFFF00] hover:-translate-y-[6px] transition-all duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] grid content-start gap-[16px] ${
                idx === EVENT_TILES.length - 1 ? 'sm:col-span-2 xl:col-span-1' : ''
              }`}
            >
              <span className="font-black-grotesque text-[48px] xl:text-[56px] font-black leading-none text-black">
                {tile.num}
              </span>
              <h3 className="font-black-grotesque text-[22px] xl:text-[24px] font-black uppercase leading-[1.05] tracking-[0.04em] text-black">
                {tile.title}
              </h3>
              <p className="text-[16px] font-normal leading-[1.5] text-[#4D4D4D]">{tile.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── 4. HILLCREST REAL EVENTS PHOTO SHOWCASE (F1–F5 in Official Afro's Card System) ── */}
      <section className="bg-white py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px] border-b border-black/10">
        <header className="grid justify-items-center text-center mb-[40px] md:mb-[56px]">
          <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black mb-[16px]">
            REAL EVENTS &bull; REAL GEES
          </div>
          <h2 className="font-black-grotesque text-[36px] md:text-[52px] xl:text-[64px] font-black uppercase leading-[0.92] tracking-[0.02em] text-black">
            AFRO&apos;S HILLCREST
            <br />
            IN ACTION.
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-[24px] xl:gap-[32px]">
          {HILLCREST_GALLERY.map((card) => (
            <article
              key={card.title}
              className="group rounded-[6px] overflow-hidden border-2 border-black bg-white flex flex-col"
            >
              <div className="relative aspect-[16/10] bg-[#E3E3E3] overflow-hidden">
                <img
                  src={getCdnUrl(card.image)}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = card.image;
                  }}
                  alt={card.alt}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-[800ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                />
                <span className="absolute left-0 top-[20px] bg-black text-[#FFFF00] py-[8px] px-[20px] rounded-r-[6px] text-[11px] font-normal uppercase tracking-[0.25em] leading-[1.2]">
                  {card.tag}
                </span>
              </div>
              <div className="p-[24px] xl:p-[32px] space-y-[10px]">
                <h3 className="font-black-grotesque text-[24px] xl:text-[28px] font-black uppercase leading-[1.05] tracking-[0.02em] text-black">
                  {card.title}
                </h3>
                <p className="text-[15px] xl:text-[16px] font-normal leading-[1.5] text-[#4D4D4D]">{card.desc}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── 5. CHAT TO US / ENQUIRY FORM (Exact afroschicken.co.za/functions #enquire) ── */}
      <section id="enquire" className="bg-white py-[56px] px-[20px] md:py-[72px] md:px-[40px] xl:py-[96px] xl:px-[64px]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-[48px] xl:gap-[96px] items-start">
          {/* Left: Heading + Hillcrest Direct Contact Cards (.mail) */}
          <div>
            <div className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2] text-black">
              WANT US AT YOUR NEXT FUNCTION?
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
              CHAT TO US.
            </h2>

            <p className="mt-[20px] text-[16px] xl:text-[17px] text-[#4D4D4D] leading-[1.55] max-w-md">
              Tell us about your event and Nonto and the Hillcrest team will tailor the perfect package for your guests.
            </p>

            <div className="mt-[32px] grid gap-[16px] max-w-lg">
              <a
                href="mailto:nonto@afroschicken-hillcrest.co.za"
                className="grid gap-[8px] p-[24px] xl:p-[32px] border-2 border-black rounded-[6px] bg-white hover:bg-[#FFFF00] transition-colors duration-300"
              >
                <span className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] text-black">
                  HILLCREST FUNCTIONS
                </span>
                <strong className="font-black-grotesque text-[18px] xl:text-[22px] font-black tracking-[0.02em] text-black break-all">
                  nonto@afroschicken-hillcrest.co.za
                </strong>
              </a>

              <a
                href="https://wa.me/27626238449"
                target="_blank"
                rel="noopener noreferrer"
                className="grid gap-[8px] p-[24px] xl:p-[32px] border-2 border-black rounded-[6px] bg-white hover:bg-[#FFFF00] transition-colors duration-300"
              >
                <span className="text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] text-black">
                  WHATSAPP / PHONE
                </span>
                <strong className="font-black-grotesque text-[18px] xl:text-[22px] font-black tracking-[0.02em] text-black">
                  062 623 8449
                </strong>
              </a>
            </div>
          </div>

          {/* Right: Exact Official 2-Column Form */}
          <div>
            {submitted ? (
              <div className="space-y-[20px]">
                <div className="bg-black text-[#FFFF00] py-[28px] px-[32px] rounded-[6px] text-[15px] font-bold uppercase tracking-[0.1em]">
                  LEKKER — WE&apos;VE GOT IT. WE&apos;LL BE IN TOUCH SOON.
                </div>
                <p className="text-[16px] text-[#4D4D4D] leading-[1.5]">
                  Thanks <strong className="text-black">{formData.name || 'there'}</strong>! Your function enquiry for{' '}
                  <strong className="text-black">{formData.eventType}</strong>
                  {formData.date ? ` on ${formData.date}` : ''} has been sent to Nonto &amp; the Hillcrest team.
                </p>
                <div className="flex flex-wrap gap-[12px]">
                  <button
                    type="button"
                    onClick={handleWhatsAppChat}
                    className="inline-flex items-center gap-[10px] h-[52px] px-[28px] rounded-[6px] border-2 border-black bg-[#FFFF00] hover:bg-black text-black hover:text-[#FFFF00] text-[14px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-[18px] h-[18px]" />
                    <span>SEND VIA WHATSAPP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="inline-flex items-center h-[52px] px-[24px] rounded-[6px] border-2 border-black bg-white hover:bg-[#F3F4F4] text-black text-[14px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
                  >
                    NEW ENQUIRY
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-x-[24px] gap-y-[20px]">
                <div className="grid gap-[8px]">
                  <label htmlFor="fn-name" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    YOUR NAME
                  </label>
                  <input
                    id="fn-name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full h-[56px] px-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal focus:outline-none focus:ring-2 focus:ring-black/30"
                  />
                </div>

                <div className="grid gap-[8px]">
                  <label htmlFor="fn-email" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    EMAIL
                  </label>
                  <input
                    id="fn-email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full h-[56px] px-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal focus:outline-none focus:ring-2 focus:ring-black/30"
                  />
                </div>

                <div className="grid gap-[8px]">
                  <label htmlFor="fn-phone" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    PHONE
                  </label>
                  <input
                    id="fn-phone"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full h-[56px] px-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal focus:outline-none focus:ring-2 focus:ring-black/30"
                  />
                </div>

                <div className="grid gap-[8px]">
                  <label htmlFor="fn-date" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    EVENT DATE
                  </label>
                  <input
                    id="fn-date"
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full h-[56px] px-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal focus:outline-none focus:ring-2 focus:ring-black/30"
                  />
                </div>

                <div className="grid gap-[8px]">
                  <label htmlFor="fn-type" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    TYPE OF FUNCTION
                  </label>
                  <select
                    id="fn-type"
                    value={formData.eventType}
                    onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
                    className="w-full h-[56px] px-[16px] pr-[44px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal appearance-none focus:outline-none focus:ring-2 focus:ring-black/30"
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'right 16px center',
                      backgroundSize: '20px',
                    }}
                  >
                    <option value="Birthday">Birthday</option>
                    <option value="Wedding">Wedding</option>
                    <option value="Year-end party">Year-end party</option>
                    <option value="Corporate">Corporate</option>
                    <option value="Sports / School Event">Sports / School Event</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="grid gap-[8px]">
                  <label htmlFor="fn-guests" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    NUMBER OF GUESTS
                  </label>
                  <input
                    id="fn-guests"
                    type="text"
                    placeholder="e.g. 40"
                    value={formData.guestCount}
                    onChange={(e) => setFormData({ ...formData, guestCount: e.target.value })}
                    className="w-full h-[56px] px-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal focus:outline-none focus:ring-2 focus:ring-black/30"
                  />
                </div>

                <div className="sm:col-span-2 grid gap-[8px]">
                  <label htmlFor="fn-message" className="text-[12px] font-bold uppercase tracking-[0.2em] text-black">
                    TELL US ABOUT IT
                  </label>
                  <textarea
                    id="fn-message"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full h-[160px] p-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal resize-y focus:outline-none focus:ring-2 focus:ring-black/30"
                  />
                </div>

                {/* Hidden Honeypot */}
                <div className="absolute -left-[10000px] overflow-hidden" aria-hidden="true">
                  <label htmlFor="fn-website">Website</label>
                  <input
                    id="fn-website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                {errorNote && (
                  <div className="sm:col-span-2 text-[13px] font-bold text-red-700" role="status">
                    {errorNote}
                  </div>
                )}

                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-[16px] pt-[8px]">
                  <button
                    type="submit"
                    disabled={isSending}
                    className="inline-flex items-center justify-center gap-[10px] h-[52px] px-[32px] rounded-[6px] border-2 border-[#FFFF00] bg-[#FFFF00] hover:bg-black hover:border-black text-black hover:text-[#FFFF00] text-[14px] font-bold uppercase tracking-[0.14em] transition-colors duration-300 cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
                  >
                    <ArrowRight className="w-[18px] h-[18px] stroke-[2.2]" />
                    <span>{isSending ? 'SENDING...' : 'SEND ENQUIRY'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleWhatsAppChat}
                    className="inline-flex items-center justify-center gap-[10px] h-[52px] px-[24px] rounded-[6px] border-2 border-black bg-black hover:bg-[#FFFF00] text-white hover:text-black text-[13px] font-bold uppercase tracking-[0.14em] transition-colors duration-300 cursor-pointer"
                  >
                    <MessageSquare className="w-[18px] h-[18px]" />
                    <span>WHATSAPP (062 623 8449)</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
