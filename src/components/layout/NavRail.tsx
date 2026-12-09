import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Code2,
  House,
  LogOut,
  ShieldCheck,
  Swords,
  Trophy,
  type LucideIcon,
} from 'lucide-react'

import { useAuth } from '../../context/AuthContext'

interface NavItem {
  label: string
  to: string
  icon: LucideIcon
}

const navItems: NavItem[] = [
  {
    label: 'Overview',
    to: '/',
    icon: House,
  },
  {
    label: 'Tutorial',
    to: '/tutorial',
    icon: BookOpen,
  },
  {
    label: 'Problems',
    to: '/problems',
    icon: Code2,
  },
  {
    label: 'Battle',
    to: '/battle',
    icon: Swords,
  },
  {
    label: 'Leaderboard',
    to: '/leaderboard',
    icon: Trophy,
  },
  {
    label: 'Security',
    to: '/security',
    icon: ShieldCheck,
  },
]

interface NavigationLinkProps {
  item: NavItem
  mobile?: boolean
}

function NavigationLink({ item, mobile = false }: NavigationLinkProps) {
  const Icon = item.icon

  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      title={mobile ? item.label : undefined}
      className={({ isActive }) =>
        [
          'group flex items-center transition-colors',
          'focus-visible:outline-none focus-visible:ring-2',
          'focus-visible:ring-[#FFB100] focus-visible:ring-offset-2',
          'focus-visible:ring-offset-[#15181F]',
          mobile
            ? 'min-w-[64px] flex-col gap-1 px-2 py-2 text-[10px]'
            : 'gap-3 px-3 py-3 text-sm',
          isActive
            ? 'bg-[#292D36] text-[#FFB100]'
            : 'text-[#A3A6AE] hover:bg-[#222630] hover:text-[#EDEBE4]',
        ].join(' ')
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            size={mobile ? 19 : 18}
            strokeWidth={isActive ? 2.4 : 1.8}
            aria-hidden="true"
          />

          <span className={mobile ? 'font-medium' : 'font-medium'}>
            {item.label}
          </span>

          {!mobile && isActive && (
            <span
              className="ml-auto h-1.5 w-1.5 rounded-full bg-[#FFB100]"
              aria-hidden="true"
            />
          )}
        </>
      )}
    </NavLink>
  )
}

export default function NavRail() {
  const { signOut } = useAuth()
  const navigate = useNavigate()

  const [isSigningOut, setIsSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  async function handleSignOut() {
    if (isSigningOut) return

    setIsSigningOut(true)
    setSignOutError('')

    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch {
      setSignOutError('Could not sign out. Please try again.')
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#343943] bg-[#15181F] md:flex">
        {/* Brand */}
        <div className="flex h-20 items-center gap-3 border-b border-[#343943] px-6">
          <div className="flex h-9 w-9 items-center justify-center border border-[#FFB100]/40 bg-[#FFB100]/10 text-[#FFB100]">
            <Code2 size={21} strokeWidth={2.2} />
          </div>

          <div className="min-w-0">
            <div className="font-semibold tracking-tight text-[#EDEBE4]">
              CodeMayhem
            </div>

            <div className="font-mono text-[10px] text-[#777D89]">
              LEARN · BUILD · COMPETE
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Main navigation"
          className="flex-1 space-y-1 px-3 py-6"
        >
          {navItems.map((item) => (
            <NavigationLink key={item.to} item={item} />
          ))}
        </nav>

        {/* Session footer */}
        <div className="border-t border-[#343943] p-4">
          <div className="mb-3 flex items-center gap-2 px-2">
            <span
              className="h-2 w-2 rounded-full bg-[#4C9A6A]"
              aria-hidden="true"
            />

            <span className="font-mono text-[11px] text-[#A3A6AE]">
              SESSION ACTIVE
            </span>
          </div>

          {signOutError && (
            <p
              role="alert"
              className="mb-2 px-2 text-xs text-[#C4574A]"
            >
              {signOutError}
            </p>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="flex w-full items-center gap-3 px-3 py-3 text-sm text-[#A3A6AE] transition-colors hover:bg-[#222630] hover:text-[#EDEBE4] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB100]"
          >
            <LogOut size={18} aria-hidden="true" />

            <span>
              {isSigningOut ? 'Signing out...' : 'Sign out'}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-[#343943] bg-[#15181F] pb-2 md:hidden"
      >
        <div className="flex items-center overflow-x-auto">
          {navItems.map((item) => (
            <div key={item.to} className="shrink-0">
              <NavigationLink item={item} mobile />
            </div>
          ))}

          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            aria-label="Sign out"
            title="Sign out"
            className="flex min-w-[56px] shrink-0 flex-col items-center gap-1 px-2 py-2 text-[#A3A6AE] transition-colors hover:text-[#EDEBE4] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB100]"
          >
            <LogOut size={19} aria-hidden="true" />

            <span className="text-[10px]">
              {isSigningOut ? 'Wait...' : 'Sign out'}
            </span>
          </button>
        </div>

        {signOutError && (
          <p role="alert" className="px-3 pt-1 text-center text-xs text-[#C4574A]">
            {signOutError}
          </p>
        )}
      </nav>
    </>
  )
}
