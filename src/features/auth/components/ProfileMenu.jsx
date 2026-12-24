import { useState } from 'react'
import { ChevronDown, Contrast, FolderOpen, House, LogIn, LogOut, User } from 'lucide-react'
import Menu, { MenuItem } from '@/components/Menu'
import { DisplayDialog } from '@/features/display'
import { goHome } from '@/utils/navigation'
import { signIn, signOut } from '../api/auth'

// Shows someone's GitHub picture, or their first two letters if it can't load.
function Avatar({ name, picture }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-tint text-sm font-bold ring-2 ring-primary">
      {!name && <User size={20} aria-hidden="true" />}
      {name && (failed || !picture) && <span aria-hidden="true">{name.slice(0, 2).toUpperCase()}</span>}
      {name && !failed && picture && <img src={picture} alt="" className="size-full" onError={() => setFailed(true)} />}
    </span>
  )
}

// The editor passes its own onHome and onSignOut, so it can finish saving first.
export default function ProfileMenu({ user, onHome = goHome, onSignOut = signOut }) {
  const name = user?.user_metadata.user_name
  const picture = user?.user_metadata.avatar_url
  const [showDisplay, setShowDisplay] = useState(false)
  const displayItem = <MenuItem icon={Contrast} onClick={() => setShowDisplay(true)}>Display</MenuItem>

  return (
    <div>
      <Menu
        label="Your menu"
        className="flex h-11 cursor-pointer items-center gap-1 rounded-field px-1"
        button={<><Avatar name={name} picture={picture} /><ChevronDown size={16} aria-hidden="true" /></>}
      >
        {user ? (
          <>
            <p className="flex items-center gap-3 px-3 pt-1 pb-3 font-bold"><Avatar name={name} picture={picture} />{name}</p>
            <MenuItem icon={FolderOpen} onClick={onHome}>My projects</MenuItem>
            {displayItem}
            <MenuItem icon={LogOut} onClick={onSignOut}>Sign out</MenuItem>
          </>
        ) : (
          <>
            <MenuItem icon={House} onClick={onHome}>Home</MenuItem>
            {displayItem}
            <MenuItem icon={LogIn} onClick={() => signIn().catch(() => window.alert("Couldn't reach the sign-in page."))}>Sign in with GitHub</MenuItem>
          </>
        )}
      </Menu>
      {showDisplay && <DisplayDialog onClose={() => setShowDisplay(false)} />}
    </div>
  )
}