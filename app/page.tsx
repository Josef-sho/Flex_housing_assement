import Link from 'next/link';

const sections = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/property', label: 'Property' }
];

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-10">
      <div className="text-center space-y-2">
        <p className="text-sm uppercase tracking-wide text-brand-600">Flex Living</p>
        <h1 className="text-4xl font-semibold">Operational Toolkit</h1>
        <p className="text-muted-foreground max-w-lg text-base text-gray-600">
          Minimal scaffold ready for Hostaway review ingestion and property insights.
        </p>
      </div>
      <div className="flex gap-4">
        {sections.map((section) => (
          <Link
            key={section.href}
            className="rounded-md bg-brand-500 px-4 py-2 font-medium text-white shadow hover:bg-brand-600"
            href={section.href}
          >
            {section.label}
          </Link>
        ))}
      </div>
    </main>
  );
}
