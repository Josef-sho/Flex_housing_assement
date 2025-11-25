export default function PropertyPage() {
  return (
    <section className="flex min-h-screen flex-col gap-6 p-10">
      <header>
        <p className="text-sm uppercase text-brand-600">Property Ops</p>
        <h1 className="text-3xl font-semibold">Property Detail Workspace</h1>
        <p className="text-gray-600">
          Placeholder for property-level data, automations, and audit notes.
        </p>
      </header>
      <div className="rounded-lg border border-dashed border-gray-200 p-6 text-gray-500">
        Integrations, booking metrics, and todo timelines will live here.
      </div>
    </section>
  );
}
