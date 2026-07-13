import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/route';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
const GUILD_ID = '1054413844132409414';

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { submissionId, status, reviewerId, customReason } = await request.json();

        if (!submissionId || !status || !reviewerId) {
            return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
        }

        // 1. Submission und Application Daten laden
        const { data: sub, error: subError } = await supabase
            .from('application_submissions')
            .select('*, applications(*)')
            .eq('id', submissionId)
            .single();

        if (subError || !sub) return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
        
        const app = sub.applications;
        const userId = sub.user_id;
        const isAccepted = status === 'accepted';
        const isGerman = app.language === 'German';

        // 2. Submission in Supabase updaten
        await supabase
            .from('application_submissions')
            .update({
                status: status,
                reviewer_id: reviewerId,
                reviewer_reason: customReason || null,
                reviewed_at: new Date().toISOString()
            })
            .eq('id', submissionId);

        // 3. Discord DM senden (Components V2 JSON)
        try {
            // DM Channel erstellen
            const dmRes = await fetch(`https://discord.com/api/v10/users/@me/channels`, {
                method: 'POST',
                headers: { 'Authorization': `Bot ${process.env.DISCORD_BOT_TOKEN}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ recipient_id: userId })
            });
            const dmChannel = await dmRes.json();

            if (dmChannel.id) {
                const titleText = isAccepted 
                    ? (isGerman ? '## Bewerbung akzeptiert' : '## Application Accepted')
                    : (isGerman ? '## Bewerbung abgelehnt' : '## Application Denied');
                
                const mainMessage = isAccepted ? app.accept_message : app.deny_message;
                const accentColor = isAccepted ? 5763719 : 10038562; // Grün für Accept, Rot für Deny

                const components = [
                    { type: 10, content: titleText },
                    { type: 14, spacing: 2, divider: true },
                    { type: 10, content: mainMessage }
                ];

                if (customReason && customReason.trim() !== '') {
                    components.push({ type: 14, spacing: 2, divider: false });
                    const reviewerTitle = isGerman ? '### Nachricht des Prüfers:' : '### Message from the Reviewer:';
                    components.push({ type: 10, content: `${reviewerTitle}\n${customReason}` });
                }

                const payload = {
                    flags: 32768, // Components V2 Flag
                    components: [{
                        type: 17,
                        components: components,
                        accent_color: accentColor
                    }]
                };

                await fetch(`https://discord.com/api/v10/channels/${dmChannel.id}/messages`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bot ${process.env.DISCORD_BOT_TOKEN}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            }
        } catch (dmError) {
            console.error('Failed to send DM (user might have DMs disabled)', dmError);
            // Wir werfen keinen Fehler, die Bewertung ist trotzdem gespeichert!
        }

        // 4. Rollen auf Discord vergeben
        try {
            const rolesToAdd = isAccepted ? app.accept_roles : app.deny_roles;
            for (const roleId of rolesToAdd) {
                await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/members/${userId}/roles/${roleId}`, {
                    method: 'PUT',
                    headers: { 'Authorization': `Bot ${process.env.DISCORD_BOT_TOKEN}` }
                });
            }
        } catch (roleError) {
            console.error('Failed to add roles', roleError);
        }

        return NextResponse.json({ success: true });

    } catch (error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}