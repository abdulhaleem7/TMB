const STEPS = [
  { title: "Choose", text: "Find the abaya you want. There is only one of each, so when it is gone, it is gone." },
  { title: "Add to cart", text: "Collect as many pieces as you like. There is no account to create." },
  { title: "Send on WhatsApp", text: "We write the message for you. Press send, and we settle size, delivery and payment with you there." },
];

export function OrderSteps() {
  return (
    <ol className="mt-8 grid gap-8 md:mt-12 md:grid-cols-3 md:gap-12">
      {STEPS.map((step, index) => (
        <li key={step.title} className="flex gap-5">
          <span className="font-display text-5xl leading-none text-bark" aria-hidden="true">
            {index + 1}
          </span>
          <div>
            <h3 className="text-lg font-medium">{step.title}</h3>
            <p className="mt-1.5 max-w-[36ch] text-bark">{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
