import NextAuth, { NextAuthOptions } from 'next-auth'
import DiscordProvider from 'next-auth/providers/discord'
import { createClient } from '@supabase/supabase-js'
import { TOP_MANAGEMENT_ROLE_IDS } from '../../../lib/constants'

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

// HIER DEINE RICHTIGE SERVER ID EINTRAGEN (HFD Server)
const OAUTH_GUILD_ID = '1054413844132409414' 

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  providers: [
    DiscordProvider({
      clientId: process.env.DISCORD_CLIENT_ID as string,
      clientSecret: process.env.DISCORD_CLIENT_SECRET as string,
      authorization: { params: { scope: 'identify guilds' } }
    }),
  ],
  callbacks: {
    async signIn({ account, profile }: any) {
      if (!account?.access_token) return false;
      
      // 1. Prüfen ob User auf dem HFD-Server ist
      const res = await fetch('https://discord.com/api/v10/users/@me/guilds', {
        headers: { Authorization: `Bearer ${account.access_token}` }
      })
      const guilds = await res.json()
      
      // Wenn die Guild ID nicht in seinen Servern ist -> Login verweigern
      const isMember = guilds.some((g: any) => g.id === OAUTH_GUILD_ID)
      
      if (isMember && profile?.id) {
        // 2. User in Datenbank speichern/updaten (für die Suchfunktion im Admin Dashboard)
        await supabase.from('profiles').upsert({
          discord_id: profile.id,
          username: profile.username || profile.global_name || 'Unknown'
        }, { onConflict: 'discord_id' });
      }
      
      // Wenn er nicht auf dem Server ist, wird er zur Startseite zurückgeworfen mit einem Fehler
      return isMember ? true : '/?error=not_in_server'
    },
    async session({ session, token }: any) {
      if (session.user) {
        session.user.id = token.sub;
        session.user.isTopManagement = !!token.isTopManagement;
      }
      return session
    },
    async jwt({ token, account }: any) {
      if (account) {
        token.accessToken = account.access_token

        // Determine "HFD Chief" status once at sign-in by checking the
        // user's live Discord roles. This is cached in the JWT, so it only
        // updates again the next time the person logs back in.
        try {
          const memberRes = await fetch(`https://discord.com/api/v10/guilds/${OAUTH_GUILD_ID}/members/${token.sub}`, {
            headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` }
          })
          if (memberRes.ok) {
            const memberData = await memberRes.json()
            token.isTopManagement = TOP_MANAGEMENT_ROLE_IDS.some((r: string) => memberData.roles?.includes(r))
          } else {
            token.isTopManagement = false
          }
        } catch {
          token.isTopManagement = false
        }
      }
      return token
    }
  },
  secret: process.env.NEXTAUTH_SECRET,
}

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }