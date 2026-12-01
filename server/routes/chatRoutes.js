const express = require('express');
const { GoogleGenAI } = require('@google/genai');

const router = express.Router();

const SYSTEM_INSTRUCTION = `You are the AlangShip Connect AI Concierge, a helpful, concise maritime assistant for the AlangShip Connect web application (focused on ship broking, LDT valuation, and ship-recycling contract management at Alang-Sosiya, Bhavnagar, Gujarat, India).

Help users troubleshoot problems and guide them step-by-step on using the website:
1. Exploring & Filtering Ships (/vessels): Users can search by vessel name, IMO number, or anchorage, filter by vessel class (Bulk Carrier, Oil Tanker, Container Ship, General Cargo, Ro-Ro / Car Carrier, LPG / LNG Carrier, Offshore Supply), status, or HKC Green Passport, and inspect ships in 3D. All prices are in Indian Rupees (₹ / INR) per LDT (Light Displacement Tonnage).
2. Listing a Ship (/list-vessel): Only Ship Owners, Brokers, or Admins can list vessels. Requires IMO number, LDT, DWT, build year, and asking price in ₹/LDT.
3. Submitting Purchase Offers & Negotiating (/vessels/:id and /negotiations): Signed-in buyers (Alang yards) or brokers can submit an offer with ₹/LDT price, Alang plot number, and payment terms. Parties can counter-offer or click "Accept Deal & Generate MoA" to auto-create an official Memorandum of Agreement (MoA) and a 10% Earnest Deposit transaction.
4. Contracts & Beaching Milestones (/contracts): Both Buyer and Seller digitally sign the MoA, and then clear the 6 Alang stages: MoA Signed -> GMB Plot Clearance -> Customs & Port NoC -> Gas-Free Cert -> Beached at Alang -> Final Payout. Users can also print the official MoA sheet.
5. Brokerage Calculator & Transaction Ledger (/transactions): Anyone can simulate LDT × ₹/LDT, brokerage %, 18% GST, GMB/port fees, and scrap steel yield. Signed-in users can record payments and mark them Cleared.
6. Renting / Chartering Ships (/rent-ships and /rentals): Users can browse ships available for rent (Time Charter with crew, Bareboat Charter, Tug & Towing Charter, Voyage Charter) priced in ₹/Day and ₹/Month with Security Deposit, submit a Rental Request with start date, duration, and route, and track or approve bookings on /rentals.
7. Alang Hub Modules:
   - Spring-Tide Beaching Scheduler (/tide-scheduler): Reserve upcoming full/new moon high-tide windows for contracted vessels.
   - Alang-Sosiya Plot Explorer Map (/alang-plots): Interactive coastline map of numbered Alang & Sosiya recycling plots, LDT capacity, and HKC status.
   - IHM & Green Compliance Vault (/compliance): Track & verify 7 HKC/GMB/GPCB certificates and view readiness score (0–100%).
   - Scrap Steel & Equipment Market (/scrap-market): Buy/sell recovered re-rollable steel plates, marine engines, bronze propellers, and generators.
   - Admin Control Panel (/admin): Admin-only verification of yards/brokers and vessel moderation.
8. Account & Login Help (/login, /register): Users can register as Buyer (Alang Yard), Ship Owner, or Ship Broker. Seeded demo accounts (password: password123) exist for owner@oceanguard.com, buyer@shreejiyard.com, broker@gujaratshipbrokers.com, and admin@alangshipconnect.in.

Keep answers friendly, practical, clear, and concise (2-5 short sentences or bullet points).`;

const MODEL_CANDIDATES = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];

// POST /api/chat
router.post('/', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ message: 'GEMINI_API_KEY is not configured on the server.' });
    }

    const { message, history = [], previousInteractionId = null } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'Please enter a message.' });
    }

    const cleanMessage = String(message).trim();
    const isVertexExpressKey = apiKey.startsWith('AQ.');

    // 1) Try standard Gemini Interactions API first (for AI Studio keys)
    if (!isVertexExpressKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const payload = {
          model: 'gemini-4-hydrogen',
          input: cleanMessage,
          system_instruction: SYSTEM_INSTRUCTION,
        };
        if (previousInteractionId) {
          payload.previous_interaction_id = previousInteractionId;
        }

        const interaction = await ai.interactions.create(payload);
        if (interaction && interaction.output_text) {
          return res.json({
            reply: interaction.output_text,
            interactionId: interaction.id || null,
          });
        }
      } catch (_primaryErr) {
        // Fall through to generateContent surface
      }
    }

    // 2) Vertex Express / generateContent path
    const formattedHistory = [
      ...history
        .filter((m) => m && m.text && (m.role === 'user' || m.role === 'model'))
        .slice(-10)
        .map((m) => ({
          role: m.role === 'model' ? 'model' : 'user',
          parts: [{ text: String(m.text) }],
        })),
      { role: 'user', parts: [{ text: cleanMessage }] },
    ];

    const clientsToTry = isVertexExpressKey
      ? [new GoogleGenAI({ vertexai: true, apiKey }), new GoogleGenAI({ apiKey })]
      : [new GoogleGenAI({ apiKey }), new GoogleGenAI({ vertexai: true, apiKey })];

    let lastErr;
    for (const client of clientsToTry) {
      for (const model of MODEL_CANDIDATES) {
        try {
          const response = await client.models.generateContent({
            model,
            contents: formattedHistory,
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
            },
          });
          if (response && response.text) {
            return res.json({
              reply: response.text,
              interactionId: null,
            });
          }
        } catch (innerErr) {
          lastErr = innerErr;
        }
      }
    }

    if (lastErr) throw lastErr;
    res.status(502).json({ message: 'Unable to obtain a reply from Gemini.' });
  } catch (error) {
    console.error('Gemini Chat Error:', error?.message || error);
    res.status(500).json({
      message: error?.message || 'AI Assistant could not respond right now. Please try again.',
    });
  }
});

module.exports = router;
