'use client'
import { signIn } from 'next-auth/react'

export default function LoginButton({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const sizeClasses = size === 'lg'
    ? 'px-8 py-4 text-base'
    : 'px-5 py-2 text-sm'

  return (
    <button
      onClick={() => signIn('discord')}
      className={`bg-red-600 hover:bg-red-700 text-white ${sizeClasses} rounded-lg font-bold transition shadow-lg shadow-red-600/20`}
    >
      Login with Discord
    </button>
  )
}
