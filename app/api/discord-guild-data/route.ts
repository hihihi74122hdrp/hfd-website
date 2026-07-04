import { NextResponse } from 'next/server';

export async function GET() {
    const GUILD_ID = '1054413844132409414';
    const rolesMap: any = {};
    const emojisMap: any = {};

    try {
        const rolesRes = await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/roles`, {
            headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
            cache: 'no-store'
        });
        if (rolesRes.ok) {
            (await rolesRes.json()).forEach((r: any) => {
                // Farbe von Integer zu Hex umwandeln (z.B. 8390921 -> #804d55)
                // Wenn Farbe 0 ist (Standard), nutzen wir Discord-Grau
                const hexColor = r.color !== 0 ? '#' + r.color.toString(16).padStart(6, '0') : '#99aab5';
                rolesMap[r.id] = { name: r.name, color: hexColor };
            });
        }

        const emojisRes = await fetch(`https://discord.com/api/v10/guilds/${GUILD_ID}/emojis`, {
            headers: { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` },
            cache: 'no-store'
        });
        if (emojisRes.ok) {
            (await emojisRes.json()).forEach((e: any) => {
                const ext = e.animated ? 'gif' : 'png';
                emojisMap[e.id] = `<img src="https://cdn.discordapp.com/emojis/${e.id}.${ext}?size=24" alt="${e.name}" style="width:20px;height:20px;display:inline-block;vertical-align:middle;" />`;
            });
        }

        return NextResponse.json({ rolesMap, emojisMap });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch guild data' }, { status: 500 });
    }
}