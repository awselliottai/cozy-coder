import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    const { imageUrl, model = 'google/gemini-3-flash-preview', prompt } = await req.json();

    if (!imageUrl) {
        return NextResponse.json({ error: 'imageUrl is required' }, { status: 400 });
    }

    const analysisPrompt = prompt
        || 'Describe this image in detail. Include what you see: objects, people, colors, text, layout, mood, and any other notable elements. Be thorough but concise.';

    try {
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
            },
            body: JSON.stringify({
                model,
                messages: [
                    {
                        role: 'user',
                        content: [
                            {
                                type: 'image_url',
                                image_url: { url: imageUrl },
                            },
                            {
                                type: 'text',
                                text: analysisPrompt,
                            },
                        ],
                    },
                ],
                max_tokens: 1024,
            }),
        });

        if (!response.ok) {
            const errText = await response.text();
            return NextResponse.json(
                { error: `Vision API error: ${response.status}`, detail: errText },
                { status: 500 }
            );
        }

        const data = await response.json();
        const description = data.choices?.[0]?.message?.content ?? 'Could not analyze the image.';

        return NextResponse.json({ description });
    } catch (error) {
        return NextResponse.json(
            { error: 'Failed to analyze image', detail: String(error) },
            { status: 500 }
        );
    }
}
