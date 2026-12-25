export default function LoadError() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 text-center">
      <p className="text-white font-bold text-xl mb-2">Can&apos;t load your cards</p>
      <p className="text-zinc-400 text-sm mb-6">Your collection is safe. The database may be waking up, or you may be offline.</p>
      <button onClick={() => window.location.reload()} className="bg-amber-400 text-black font-bold px-6 py-3 rounded-xl text-sm">
        Try Again
      </button>
    </div>
  )
}
