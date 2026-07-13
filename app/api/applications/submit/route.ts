import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/route';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { applicationId, userId, userUsername, answers } = await request.json();

        if (!applicationId || !userId || !answers) {
            return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
        }

        // 1. Bewerbungsnamen aus Supabase holen (für die Discord Notification)
        const { data: appData, error: appError } = await supabase
            .from('applications')
            .select('name')
            .eq('id', applicationId)
            .single();

        if (appError || !appData) {
            return NextResponse.json({ error: 'Application not found' }, { status: 404 });
        }

        // 2. Bewerbung in Supabase speichern
        const { error: subError } = await supabase
            .from('application_submissions')
            .insert({
                application_id: applicationId,
                user_id: userId,
                user_username: userUsername,
                answers: answers,
                status: 'pending'
            });

        if (subError) {
            return NextResponse.json({ error: subError.message }, { status: 500 });
        }

        // 3. Discord Notification in den #testing Channel schicken
        try {
            const discordMsg = {
                embeds: [{
                    title: "📝 New Application Submitted",
                    description: `**Application:** ${appData.name}\n**Applicant:** ${userUsername} (<@${userId}>)\n\nPlease review it on the [website](http://localhost:3000/applications).`,
                    color: 0xFF0000, // HFD Rot
                    timestamp: new Date().toISOString()
                }]
            };

            await fetch(`https://discord.com/api/v10/channels/1370403451778896055/messages`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bot ${process.env.DISCORD_BOT_TOKEN}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(discordMsg)
            });
        } catch (e) {
            console.error("Failed to send Discord notification", e);
            // Wir werfen hier keinen Fehler, die Bewerbung ist trotzdem gespeichert!
        }

        return NextResponse.json({ success: true });

    } catch (error) {
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}