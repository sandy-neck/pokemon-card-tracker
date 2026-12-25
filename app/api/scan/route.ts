import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'
import { fetchOfficialImage } from '@/lib/pokemon-tcg'
import { describeAiError, parseJsonResponse, toUsd } from '@/lib/ai'

export const maxDuration = 60

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

export async function POST(req: Request) {
  try {
    const { imageBase64, mimeType } = await req.json()

    if (!imageBase64) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 })
    }

    const response = await client.messages.create({
      model: 'claude-sonnet-5',
      max_tokens: 1400,
      thinking: { type: 'disabled' },
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mimeType || 'image/jpeg',
                data: imageBase64,
              },
            },
            {
              type: 'text',
              text: `You are a Pokémon card expert and professional grader. Analyze this card image carefully and return a JSON object with exactly these fields:

{
  "name": "the card name in English (translate if the card is printed in another language)",
  "language": "the language printed on the card: English, Japanese, Korean, Chinese, German, French, Italian, Spanish, Portuguese, Indonesian, Thai, etc.",
  "original_name": "the card name exactly as printed on the card in its original script/language, or null if the card is already in English",
  "set_name": "the set or expansion name",
  "card_number": "card number like 25/102",
  "rarity": "Common, Uncommon, Rare, Holo Rare, Ultra Rare, Secret Rare, etc",
  "hp": "HP number as string, or empty string if not a Pokemon card",
  "card_type": "Pokemon, Trainer, or Energy",
  "pokemon_type": "Fire, Water, Grass, Lightning, Psychic, Fighting, Darkness, Metal, Dragon, Fairy, Colorless, or empty string",
  "condition": "Mint, Near Mint, Lightly Played, Moderately Played, Heavily Played, or Damaged",
  "condition_notes": "1-2 sentences describing visible wear, edge whitening, scratches, centering",
  "estimated_value_usd": 0.00,
  "ai_description": "1-2 sentence description of the card",
  "ai_valuation_notes": "1-2 sentences explaining what drives this card's value"
}

If the card is printed in a language other than English, set "name" to the standard English translation of that card (the name it is officially known by in English-language sets, when one exists), and put the name exactly as printed on the card into "original_name". If the card is already in English, set "language" to "English" and "original_name" to null.

For estimated_value_usd: use your best knowledge of this specific card's actual TCGPlayer/eBay sold-listing prices — not a generic price tier for its rarity. Two cards of the same rarity and era can differ significantly in value based on character popularity, print run, and demand, so do not default to a common "round number" estimate. Use cents-level precision when the real market price supports it (e.g. $3.85 or $6.20 rather than always $3.50 or $6.50 or $4.50). A non-English print of a card is often priced differently than its English counterpart — factor that in rather than reusing the English card's typical price. Consider the set era, rarity, card popularity, and the condition you observed. Be realistic and grounded.

Return ONLY the JSON object. No markdown, no code blocks, no other text.`,
            },
          ],
        },
      ],
    })

    const content = response.content[0]
    if (content.type !== 'text') {
      return NextResponse.json({ error: 'Unexpected response from AI' }, { status: 500 })
    }

    let result: Record<string, unknown>
    try {
      result = parseJsonResponse(content.text)
    } catch {
      result = {}
    }
    if (!result.name) {
      return NextResponse.json(
        { error: 'Could not identify the card. Try again with better lighting and a flat surface.' },
        { status: 422 }
      )
    }
    result.estimated_value_usd = toUsd(result.estimated_value_usd)

    // Fetch official card image from Pokémon TCG API — search by the English name
    const official_image_url = await fetchOfficialImage(
      result.name as string,
      result.set_name as string,
      result.card_number as string,
      result.language as string
    )

    return NextResponse.json({ ...result, official_image_url })
  } catch (error) {
    console.error('Scan error:', error)
    const { message, status } = describeAiError(error)
    return NextResponse.json({ error: message }, { status })
  }
}
