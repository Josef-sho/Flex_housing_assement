import Link from 'next/link';

const sections = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/property/1a-soho-loft', label: 'Property' }
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-100">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#0C3D36] text-white font-semibold">
              FL
            </div>
            <span className="text-lg font-semibold text-[#0C3D36]">Flex Living</span>
          </div>
          <nav className="flex items-center gap-6 text-sm font-medium text-[#0C3D36]">
            <Link href="/" className="hover:text-[#1a4a40]">
              Flex Living
            </Link>
            <Link href="/dashboard" className="hover:text-[#1a4a40]">
              All listings
            </Link>
            <Link href="#" className="hover:text-[#1a4a40]">
              About Us
            </Link>
            <Link href="#" className="hover:text-[#1a4a40]">
              Contact Us
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex min-h-[calc(100vh-80px)] flex-col items-center justify-center px-6">
        <div className="max-w-3xl mx-auto text-center space-y-8">
          {/* Title Section */}
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#0C3D36]">
              FLEX LIVING
            </p>
            <h1 className="text-5xl font-semibold text-[#112211] leading-tight">
              Operational Toolkit
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
              Minimal scaffold ready for Hostaway review ingestion and property insights.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 justify-center pt-4">
            {sections.map((section) => (
              <Link
                key={section.href}
                className="px-8 py-3 bg-[#0C3D36] text-white font-medium rounded-lg hover:bg-[#1a4a40] transition-colors shadow-sm"
                href={section.href}
              >
                {section.label}
              </Link>
            ))}
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-12 max-w-2xl mx-auto">
            <div className="bg-white rounded-xl border border-gray-200 p-6 text-left shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 bg-[#0C3D36]/10 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-[#0C3D36]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-[#112211] mb-2">Review Analytics</h3>
              <p className="text-sm text-gray-600">
                Track and analyze guest reviews across all your properties with advanced filtering and insights.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6 text-left shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 bg-[#0C3D36]/10 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-[#0C3D36]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-[#112211] mb-2">Property Management</h3>
              <p className="text-sm text-gray-600">
                Manage multiple properties with detailed performance metrics and guest feedback tracking.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6 text-left shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 bg-[#0C3D36]/10 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-[#0C3D36]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-[#112211] mb-2">Performance Trends</h3>
              <p className="text-sm text-gray-600">
                Visualize rating trends over time and identify patterns in guest satisfaction.
              </p>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6 text-left shadow-sm hover:shadow-md transition-shadow">
              <div className="w-10 h-10 bg-[#0C3D36]/10 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-[#0C3D36]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-[#112211] mb-2">Approval Workflow</h3>
              <p className="text-sm text-gray-600">
                Review and approve guest feedback before publishing to your property listings.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
