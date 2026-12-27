import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';

export const AfrosFeedbackSection: React.FC = () => {
  const [store, setStore] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [errorNote, setErrorNote] = useState('');

  const activeStars = hoverRating || rating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;
    setErrorNote('');

    if (!name.trim() || !email.trim()) {
      setErrorNote('Please enter your name and email address.');
      return;
    }

    setIsSending(true);
    try {
      const response = await fetch('/api/send-feedback-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store: store || 'Hillcrest (The Junction)',
          visitDate,
          rating,
          name: name.trim(),
          email: email.trim(),
          feedback: feedback.trim(),
          website,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Could not send feedback right now.');
      }

      setIsSent(true);
    } catch (err: any) {
      setErrorNote(err?.message || 'Something went wrong — please try again.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section
      id="feedback"
      className="bg-white px-[20px] pb-[56px] md:px-[40px] md:pb-[72px] xl:px-[64px] xl:pb-[96px]"
    >
      <div className="relative bg-[#FFFF00] text-black pt-[96px] px-[24px] pb-[32px] md:pt-[112px] md:px-[48px] md:pb-[48px] xl:pt-[120px] xl:px-[64px] xl:pb-[64px] grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-[48px] xl:gap-[64px] overflow-visible">
        {/* Flush-left black overhanging tab (Exact .rewards__bar) */}
        <div className="absolute -left-[20px] md:-left-[40px] xl:-left-[64px] top-[32px] md:top-[48px] bg-black text-[#FFFF00] py-[14px] pr-[24px] md:pr-[32px] pl-[20px] md:pl-[40px] xl:pl-[64px] rounded-r-[6px] text-[11px] sm:text-[12px] font-normal uppercase tracking-[0.25em] leading-[1.2]">
          WE WANT TO HEAR FROM YOU!
        </div>

        {/* Left Massive Greeting (Exact .greet) */}
        <div className="font-black-grotesque text-[72px] md:text-[112px] xl:text-[150px] uppercase leading-[0.86] tracking-[0.02em] select-none self-start">
          <span className="block text-black">HELLO</span>
          <span className="block afros-greet-outline">HOWZIT</span>
          <span className="block text-black">HEITA</span>
        </div>

        {/* Right Form Column (Exact .rewards__copy) */}
        <div className="self-start">
          <h2 className="font-black-grotesque text-[30px] xl:text-[40px] uppercase leading-[0.96] tracking-[-0.01em] text-black mb-[32px]">
            KIFF OR KAK? RATE
            <br />
            YOUR EXPERIENCE.
          </h2>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-x-[24px] gap-y-[20px]">
            {/* How Did You Order? (Hillcrest-specific) */}
            <div className="sm:col-span-2 grid gap-[8px]">
              <label
                htmlFor="afros-f-store"
                className="text-[12px] font-bold uppercase tracking-[0.2em] text-black"
              >
                HOW DID YOU ORDER?
              </label>
              <select
                id="afros-f-store"
                name="store"
                value={store}
                onChange={(e) => setStore(e.target.value)}
                disabled={isSent}
                className="w-full h-[56px] px-[16px] pr-[44px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal appearance-none focus:outline-none focus:ring-2 focus:ring-black/30 disabled:opacity-70"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 16px center',
                  backgroundSize: '20px',
                }}
              >
                <option value="">Select your experience</option>
                <option value="In-Store / Dine-In">In-Store / Dine-In</option>
                <option value="Store Collection">Store Collection</option>
                <option value="Direct Delivery">Direct Delivery</option>
                <option value="Functions / Catering">Functions / Catering</option>
                <option value="General Feedback">General Feedback</option>
              </select>
            </div>

            {/* Date of Visit */}
            <div className="grid gap-[8px]">
              <label
                htmlFor="afros-f-visit"
                className="text-[12px] font-bold uppercase tracking-[0.2em] text-black"
              >
                DATE OF VISIT
              </label>
              <input
                id="afros-f-visit"
                type="date"
                name="visitDate"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                disabled={isSent}
                className="w-full h-[56px] px-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal focus:outline-none focus:ring-2 focus:ring-black/30 disabled:opacity-70"
              />
            </div>

            {/* Rate Us Stars */}
            <fieldset className="border-0 min-w-0 m-0 p-0">
              <legend className="text-[12px] font-bold uppercase tracking-[0.2em] text-black mb-[8px] p-0">
                RATE US
              </legend>
              <div
                className="flex items-center gap-[6px] h-[56px]"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const isFilled = starValue <= activeStars;
                  return (
                    <button
                      key={starValue}
                      type="button"
                      disabled={isSent}
                      onClick={() => setRating(starValue)}
                      onMouseEnter={() => setHoverRating(starValue)}
                      aria-label={`${starValue} ${starValue === 1 ? 'star' : 'stars'}`}
                      aria-pressed={rating === starValue}
                      className="cursor-pointer p-0 bg-transparent border-0 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-black focus-visible:outline-offset-2 disabled:cursor-default"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="w-[30px] h-[30px] transition-colors duration-200"
                        style={{
                          fill: isFilled ? '#000000' : 'none',
                          stroke: '#000000',
                          strokeWidth: 1.8,
                          strokeLinejoin: 'round',
                        }}
                      >
                        <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
                      </svg>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Name */}
            <div className="grid gap-[8px]">
              <label
                htmlFor="afros-f-name"
                className="text-[12px] font-bold uppercase tracking-[0.2em] text-black"
              >
                NAME
              </label>
              <input
                id="afros-f-name"
                type="text"
                name="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSent}
                className="w-full h-[56px] px-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal focus:outline-none focus:ring-2 focus:ring-black/30 disabled:opacity-70"
              />
            </div>

            {/* Email */}
            <div className="grid gap-[8px]">
              <label
                htmlFor="afros-f-email"
                className="text-[12px] font-bold uppercase tracking-[0.2em] text-black"
              >
                EMAIL
              </label>
              <input
                id="afros-f-email"
                type="email"
                name="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSent}
                className="w-full h-[56px] px-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal focus:outline-none focus:ring-2 focus:ring-black/30 disabled:opacity-70"
              />
            </div>

            {/* Feedback */}
            <div className="sm:col-span-2 grid gap-[8px]">
              <label
                htmlFor="afros-f-feedback"
                className="text-[12px] font-bold uppercase tracking-[0.2em] text-black"
              >
                FEEDBACK
              </label>
              <textarea
                id="afros-f-feedback"
                name="feedback"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                disabled={isSent}
                className="w-full h-[120px] p-[16px] bg-white text-black border-2 border-black rounded-[6px] text-[16px] xl:text-[17px] font-normal resize-y focus:outline-none focus:ring-2 focus:ring-black/30 disabled:opacity-70"
              />
            </div>

            {/* Hidden Honeypot */}
            <div className="absolute -left-[10000px] overflow-hidden" aria-hidden="true">
              <label htmlFor="afros-f-website">Website</label>
              <input
                id="afros-f-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            {/* Submit / Confirmation */}
            {isSent ? (
              <div
                role="status"
                className="sm:col-span-2 bg-black text-[#FFFF00] py-[24px] px-[32px] rounded-[6px] text-[14px] font-bold uppercase tracking-[0.1em]"
              >
                LEKKER — THANKS FOR THE FEEDBACK.
              </div>
            ) : (
              <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[16px] pt-[4px]">
                <span className="text-[13px] font-bold text-red-700 min-h-[20px]" role="status">
                  {errorNote}
                </span>
                <button
                  type="submit"
                  disabled={isSending}
                  className="inline-flex items-center justify-center gap-[10px] h-[52px] px-[32px] bg-black text-white hover:bg-white hover:text-black border-2 border-black rounded-[6px] text-[14px] font-bold uppercase tracking-[0.14em] transition-colors duration-300 cursor-pointer disabled:opacity-60 disabled:pointer-events-none shrink-0"
                >
                  <span>{isSending ? 'SENDING...' : 'SEND MESSAGE'}</span>
                  <ArrowRight className="w-[18px] h-[18px] stroke-[2.2]" />
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Bottom Official Triple-Zigzag Pattern Band (Exact .rewards__pattern) */}
        <div
          aria-hidden="true"
          className="lg:col-span-2 h-[64px] mt-[24px] xl:mt-[40px] mix-blend-multiply afros-rewards-pattern"
        />
      </div>
    </section>
  );
};
