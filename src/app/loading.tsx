export default function Loading() {
  return (
    <div
      className="h-dvh flex flex-col animate-pulse"
      style={{ backgroundColor: '#FFF8F9' }}
    >
      {/* Header */}
      <header className="flex items-center justify-between px-5 h-14 shrink-0 bg-white border-b border-pink-50">
        <div className="w-8 h-5 rounded-full bg-gray-200" />
        <div className="w-24 h-7 rounded-lg bg-gray-200" />
        <div className="w-8 h-8 rounded-full bg-gray-200" />
      </header>

      <main className="flex-1 min-h-0 flex flex-col px-4 py-3 gap-4 overflow-hidden">
        {/* Banner */}
        <div className="shrink-0 h-28 rounded-[20px] bg-gray-200" />

        {/* Oshi section */}
        <div className="flex flex-col gap-2">
          <div className="w-32 h-4 rounded-full bg-gray-200 ml-1" />
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-2xl bg-white shadow-sm border border-pink-50 px-4 py-3 flex items-center gap-3"
            >
              <div className="w-11 h-11 rounded-full bg-gray-200 shrink-0" />
              <div className="flex-1 flex flex-col gap-2">
                <div className="h-3 rounded-full bg-gray-200 w-24" />
                <div className="h-1.5 rounded-full bg-gray-200" />
              </div>
              <div className="w-4 h-4 rounded bg-gray-200" />
            </div>
          ))}
        </div>

        {/* Recent section */}
        <div className="flex flex-col gap-2">
          <div className="w-24 h-4 rounded-full bg-gray-200 ml-1" />
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-2xl bg-white shadow-sm border border-pink-50 px-4 py-3 flex items-center gap-3"
            >
              <div className="w-2.5 h-2.5 rounded-full bg-gray-200 shrink-0" />
              <div className="flex-1 flex flex-col gap-1.5">
                <div className="h-3 rounded-full bg-gray-200 w-32" />
                <div className="h-2.5 rounded-full bg-gray-200 w-20" />
              </div>
              <div className="w-16 h-3 rounded-full bg-gray-200" />
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="h-20 shrink-0 flex items-center justify-around px-8 bg-white border-t border-pink-50">
        <div className="w-10 h-10 rounded-xl bg-gray-200" />
        <div className="w-14 h-14 rounded-full bg-gray-200 -mt-6" />
        <div className="w-10 h-10 rounded-xl bg-gray-200" />
      </footer>
    </div>
  )
}
