import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';
import fs from 'fs';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const { mosqueName, city } = await request.json();

    if (!mosqueName) {
      return NextResponse.json({ success: false, message: 'Mosque name is required' }, { status: 400 });
    }

    const zai = await ZAI.create();

    const prompt = `Beautiful Islamic mosque building, ${mosqueName}${city ? `, ${city}, New Zealand` : ', New Zealand'}, green dome and minarets, Islamic architecture, serene natural setting, professional architectural photography, high quality, detailed`;

    const response = await zai.images.generations.create({
      prompt,
      size: '1344x768',
    });

    if (!response.data || !response.data[0] || !response.data[0].base64) {
      throw new Error('Invalid response from image generation API');
    }

    const imageBase64 = response.data[0].base64;
    const buffer = Buffer.from(imageBase64, 'base64');

    // Save to download directory
    const downloadDir = path.join(process.cwd(), 'download');
    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }

    const filename = `mosque-${Date.now()}.png`;
    const filepath = path.join(downloadDir, filename);
    fs.writeFileSync(filepath, buffer);

    return NextResponse.json({
      success: true,
      imageUrl: `/download/${filename}`,
      filename,
    });
  } catch (error) {
    console.error('Image generation error:', error);
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to generate image',
    }, { status: 500 });
  }
}
