import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { image, mediaType, platform } = await request.json();
    
    const apiKey = process.env.CLAUDE_API_KEY;
    
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key not configured' },
        { status: 500 }
      );
    }

    const platformNames: Record<string, string> = {
      'meta': 'Meta Ads (Facebook/Instagram)',
      'google-display': 'Google Display Network',
      'google-search': 'Google Search Image Assets',
      'tiktok': 'TikTok Ads',
      'pinterest': 'Pinterest Ads'
    };

    const prompt = `Analyze this furniture ad image for ${platformNames[platform] || 'Meta Ads'}.

Return ONLY valid JSON (no markdown, no extra text):
{
  "productFocus": {"score": <0-30>, "reason": "<15 words max in Bulgarian>"},
  "realism": {"score": <0-20>, "reason": "<15 words max in Bulgarian>"},
  "textCompliance": {"score": <0-15>, "reason": "<15 words max in Bulgarian>"},
  "formatReadiness": {"score": <0-15>, "reason": "<15 words max in Bulgarian>"},
  "functionProof": {"score": <0-10>, "reason": "<15 words max in Bulgarian>"},
  "brandHygiene": {"score": <0-10>, "reason": "<15 words max in Bulgarian>"},
  "hardFails": [],
  "recommendations": ["rec1 in Bulgarian", "rec2", "rec3", "rec4", "rec5"],
  "platformNote": "<20 words about platform fit in Bulgarian>"
}

Scoring: productFocus(30), realism(20), textCompliance(15), formatReadiness(15), functionProof(10), brandHygiene(10) = 100 total.
Return ONLY the JSON object.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mediaType,
                data: image
              }
            },
            { type: 'text', text: prompt }
          ]
        }]
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: errorData.error?.message || `API error: ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    let content = data.content[0].text;
    
    // Clean markdown if present
    if (content.includes('```')) {
      content = content.replace(/```json\s*/gi, '').replace(/```\s*/g, '');
    }
    
    // Parse JSON
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0]);
      return NextResponse.json(result);
    }
    
    return NextResponse.json(
      { error: 'Could not parse response' },
      { status: 500 }
    );
    
  } catch (error: any) {
    console.error('Analysis error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
