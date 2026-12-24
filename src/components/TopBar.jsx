import Logo from './Logo'

// The bar at the top of every page. Each page puts its own buttons inside.
export default function TopBar({ onHome, small, children }) {
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-base-300 bg-base-100 px-4 py-2 *:last:ml-auto">
      <button className="flex h-10 cursor-pointer items-center gap-2 rounded-field text-lg font-bold" aria-label="Sandbox home" onClick={onHome}>
        <Logo />
        {!small && <span className="max-md:hidden">Sandbox</span>}
      </button>
      {children}
    </header>
  )
}