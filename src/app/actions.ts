'use server';

import { KalshiClient } from '@/lib/kalshi';
import { saveReview, getReviews, Review } from '@/lib/db';

export async function getReviewsAction(eventId: string) {
    try {
        const reviews = await getReviews(eventId);
        return { reviews };
    } catch (error: any) {
        return { error: error.message };
    }
}

export async function saveReviewAction(reviewData: Omit<Review, 'id' | 'timestamp'>) {
    try {
        const review = await saveReview(reviewData);
        return { review };
    } catch (error: any) {
        return { error: error.message };
    }
}

const config = {
    keyId: process.env.KALSHI_KEY_ID || '',
    privateKey: process.env.KALSHI_PRIVATE_KEY?.replace(/\\n/g, '\n') || '',
    baseUrl: process.env.KALSHI_BASE_URL || 'https://trading-api.kalshi.com',
};

const kalshi = new KalshiClient(config);

export async function getMarketsData() {
    if (!config.keyId || !config.privateKey) {
        return { error: 'Kalshi API credentials not configured.' };
    }
    try {
        const data = await kalshi.getEvents(12);
        return { events: data.events };
    } catch (error: any) {
        console.error(error);
        return { error: error.message };
    }
}

import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

export async function summarizeEvent(eventId: string, title: string, description: string) {
    if (!genAI) {
        // Fallback to mock if no Gemini key
        await new Promise(resolve => setTimeout(resolve, 1500));
        return {
            summary: `
        ### AI Market Analysis: ${title}
        
        **Note:** Gemini API Key not configured. Using heuristic summary.
        
        **Current Outlook:**
        This market focuses on "${title}". Based on the description, participants are predicting the outcome of ${description || 'this specific event'}.
        
        **Generic Insights:**
        - Market sentiment is currently being evaluated.
        - Strategic positioning often increases 48h before event resolution.
      `
        };
    }

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const prompt = `
      You are an expert market analyst for Kalshi, a prediction market platform.
      Provide a concise 3-paragraph summary and analysis of the following market:
      
      Title: ${title}
      Details: ${description}
      Event ID: ${eventId}
      
      The summary should include:
      1. A clear explanation of what the market is predicting.
      2. The significance of this event in the current macro/socio-political climate.
      3. Potential drivers for "Yes" and "No" outcomes.
      
      Format the response in Markdown. Use bolding and lists for readability.
    `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        return { summary: response.text() };
    } catch (error: any) {
        console.error('Gemini Error:', error);
        return { error: 'Failed to generate AI summary.' };
    }
}
