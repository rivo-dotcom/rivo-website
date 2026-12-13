export function ProcessSection() {
  const steps = [
    {
      index: '01.',
      title: 'Select your package or gear',
      body: 'Every website, logo, UGC bundle, faceless video pack, prompt playbook, and gaming peripheral lists exact deliverables and fixed INR pricing upfront.',
    },
    {
      index: '02.',
      title: 'Submit brief or shipping address',
      body: 'Checkout adapts automatically—collecting your brand goals for creative orders and your delivery PIN code for physical gaming equipment.',
    },
    {
      index: '03.',
      title: 'Track delivery & revisions',
      body: 'Digital deliverables include structured revision rounds and source file handoff. Gaming hardware ships nationwide with 1-year replacement coverage.',
    },
  ];

  const testimonials = [
    {
      quote:
        'Rivo rebuilt our D2C landing page and produced 6 UGC ad creatives in the same sprint. Our checkout conversion rate climbed 38% within 30 days of launch.',
      author: 'Rohan Malhotra',
      role: 'Co-Founder, Veloce Nutrition · Mumbai',
    },
    {
      quote:
        'Ordered the Apex 75 keyboard kit for our Valorant roster and commissioned our full esports emblem. Hardware arrived in 3 days and the logo kit was spotless.',
      author: 'Ananya Deshmukh',
      role: 'Team Manager, Northstar Five · Bengaluru',
    },
  ];

  return (
    <section id="how-it-works" className="bg-slate-50 border-t border-slate-200/80 py-16 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
            Clear process, predictable delivery
          </h2>
          <p className="mt-2 text-[15px] text-slate-600 leading-relaxed">
            No hidden agency quotes or weeks of back-and-forth. One transparent checkout for both
            your digital brand assets and desk hardware.
          </p>
        </div>

        {/* 3-Column Editorial Process Steps (hairline top rules, no nested cards) */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step) => (
            <div key={step.index} className="pt-5 border-t border-slate-300/80">
              <span className="font-mono text-xs font-semibold text-sky-700">{step.index}</span>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-950">
                {step.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>

        {/* Adjacent Proof & Attributable Client Testimonials */}
        <div className="mt-14 pt-12 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {testimonials.map((item) => (
            <blockquote
              key={item.author}
              className="p-6 sm:p-7 bg-white border border-slate-200 rounded-xl"
            >
              <p className="text-[15px] text-slate-800 leading-relaxed">“{item.quote}”</p>
              <footer className="mt-5 pt-4 border-t border-slate-100">
                <div className="font-display text-sm font-semibold text-slate-950">
                  {item.author}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">{item.role}</div>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
