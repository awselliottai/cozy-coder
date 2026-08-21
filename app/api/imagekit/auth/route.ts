import ImageKit from 'imagekit';
import { NextResponse } from 'next/server';

export async function GET() {
    try {
        const publicKey = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY || process.env.IMAGEKIT_PUBLIC_KEY;
        const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
        const urlEndpoint = process.env.NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT || process.env.IMAGEKIT_URL_ENDPOINT;

        if (!publicKey || !privateKey || !urlEndpoint) {
            console.error('[ImageKit Auth] Missing credentials:', {
                hasPublicKey: !!publicKey,
                hasPrivateKey: !!privateKey,
                hasUrlEndpoint: !!urlEndpoint,
            });
            return NextResponse.json(
                { error: 'ImageKit credentials not properly configured on server' },
                { status: 500 }
            );
        }

        const imagekit = new ImageKit({
            publicKey,
            privateKey,
            urlEndpoint,
        });

        const auth = imagekit.getAuthenticationParameters();
        console.log('[ImageKit Auth] Successfully generated authentication parameters');
        return NextResponse.json(auth);
    } catch (error) {
        console.error('[ImageKit Auth] Failed to generate auth params:', error);
        return NextResponse.json(
            { error: 'Failed to generate authentication parameters' },
            { status: 500 }
        );
    }
}
