import { AvocadoMascot } from '../components/AvocadoMascot'

const SOURCES = [
  {
    n: 1,
    title: 'WHO Global guidelines on physical activity and sedentary behaviour (2020)',
    org: 'World Health Organization',
    href: 'https://www.who.int/publications/i/item/9789240015128',
  },
  {
    n: 2,
    title: 'Physical activity — Fact sheet (updated 26 June 2024)',
    org: 'World Health Organization',
    href: 'https://www.who.int/news-room/fact-sheets/detail/physical-activity',
  },
  {
    n: 3,
    title: 'Dietary Guidelines for Americans, 2020–2025',
    org: 'USDA & U.S. Department of Health and Human Services (HHS)',
    href: 'https://www.dietaryguidelines.gov/',
  },
  {
    n: 4,
    title: 'Physical Activity Guidelines for Americans, 2nd edition (2018)',
    org: 'U.S. Department of Health and Human Services (HHS)',
    href: 'https://health.gov/paguidelines',
  },
  {
    n: 5,
    title: 'Aim for a Healthy Weight / Weight-control resources',
    org: 'National Heart, Lung, and Blood Institute (NHLBI), NIH',
    href: 'https://www.nhlbi.nih.gov/health',
  },
]

function src(n: number) {
  return `[${n}]`
}

export default function AboutPage() {
  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="surface flex flex-col items-center rounded-xl border border-zinc-200 bg-white p-6 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <AvocadoMascot size={96} />
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">Welcome to NomNom</h1>
        <p className="mt-1 text-sm font-medium tracking-wide text-zinc-500 dark:text-zinc-400">
          Point. Capture. Nom.
        </p>
        <p className="mt-3 max-w-md text-sm text-zinc-600 dark:text-zinc-300">
          NomNom is a fun, low-stakes way to see roughly what you&rsquo;re eating. Snap a picture of
          your plate, get a quick estimate, and poke around to see where the numbers come from.
          Treat every figure as a friendly guess — not a verdict.
        </p>
      </section>

      {/* How it works */}
      <section className="surface rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 font-semibold">How NomNom works</h2>
        <ol className="space-y-2 text-sm text-zinc-600 dark:text-zinc-300">
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white">
              1
            </span>
            <span>Point your camera at a meal and capture a photo.</span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white">
              2
            </span>
            <span>
              An AI model looks at the photo and offers rough estimates of items, portions, calories
              and macros.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white">
              3
            </span>
            <span>
              Optionally verify an item against USDA or Open Food Facts, adjust anything, and save.
              You always have the final word.
            </span>
          </li>
        </ol>
      </section>

      {/* Friendly reminder / disclaimer */}
      <section className="surface rounded-xl border border-amber-300 bg-amber-50 p-5 shadow-sm dark:border-amber-800 dark:bg-amber-950/40">
        <div className="flex items-start gap-3">
          <svg
            className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth="2"
            aria-hidden
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m0 3.75v.008m-9.27 2.03l8.4-14.55a1 1 0 011.74 0l8.4 14.55A1 1 0 0120.4 20H3.6a1 1 0 01-.87-1.47z"
            />
          </svg>
          <div className="space-y-2 text-sm text-amber-900 dark:text-amber-100">
            <h2 className="font-semibold">A friendly reminder</h2>
            <p>
              NomNom is <strong>not</strong> a doctor, a dietitian, a nutritionist, or a healthcare
              provider. Its estimates — including those from the AI and the food databases — are
              approximate and can be off by 20&ndash;30% or more. They exist for curiosity, learning,
              and mindfulness about meals, not for diagnosis or treatment.
            </p>
            <p>
              Tracking calories is a <strong>personal and subjective choice</strong> — there is no
              &ldquo;right&rdquo; way to do it, and it isn&rsquo;t for everyone. Please talk to your
              healthcare provider before making any sudden changes to how you eat or move.
            </p>
            <p>
              Don&rsquo;t take tracking to an extreme. If counting starts to feel stressful,
              obsessive, or worrying, step back — and consider speaking with a qualified
              professional. Food is also about enjoyment, culture, and community.
            </p>
          </div>
        </div>
      </section>

      {/* Worth knowing */}
      <section className="surface rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-1 font-semibold">Worth knowing before changing how you eat or move</h2>
        <p className="mb-3 text-xs text-zinc-500">
          Figures below summarize guidance from major health authorities; they&rsquo;re general
          baselines for healthy adults, not personalized advice. {src(1)}–{src(5)}
        </p>

        <h3 className="text-sm font-semibold">Daily calorie ranges (general adult baseline)</h3>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          The Dietary Guidelines for Americans, 2020&ndash;2025 estimate that most adult women need
          about <strong>1,600&ndash;2,400 kcal/day</strong> and most adult men about{' '}
          <strong>2,000&ndash;3,000 kcal/day</strong>, depending on age and activity level. {src(3)}
        </p>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
          As a common safety floor, guidance drawn from NIH/NHLBI healthy-weight materials suggests
          adult women generally should not drop below about <strong>1,200 kcal/day</strong> and
          adult men below about <strong>1,500 kcal/day</strong> without medical supervision, and
          very-low-calorie diets (typically &le;800 kcal/day) require clinical supervision. {src(5)}
        </p>

        <h3 className="mt-4 text-sm font-semibold">Physical activity (adult baseline)</h3>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          WHO and the U.S. Physical Activity Guidelines recommend adults aim for at least{' '}
          <strong>150 minutes/week of moderate-intensity</strong> aerobic activity, or{' '}
          <strong>75 minutes/week of vigorous-intensity</strong> activity (an equivalent mix is
          fine), plus <strong>muscle-strengthening activities on 2 or more days/week</strong>. WHO
          also notes the range <em>150&ndash;300 minutes</em>/week of moderate activity as the
          target band. {src(1)} {src(2)} {src(4)}
        </p>
      </section>

      {/* Sources */}
      <section className="surface rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 font-semibold">Sources &amp; references</h2>
        <ul className="space-y-2 text-sm">
          {SOURCES.map((s) => (
            <li key={s.n} className="flex gap-2">
              <span className="shrink-0 font-medium text-zinc-400">{src(s.n)}</span>
              <span>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 underline-offset-2 hover:underline dark:text-emerald-500"
                >
                  {s.title}
                </a>
                <span className="text-zinc-500"> &mdash; {s.org}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-zinc-400">
          Always consult a qualified healthcare provider for advice specific to you. These
          references are provided for general information only.
        </p>
      </section>

      <p className="text-center text-xs text-zinc-400">
        NomNom is a personal project. All your data stays in your browser — nothing is uploaded to
        a server except the API calls needed to generate estimates.
      </p>
    </div>
  )
}