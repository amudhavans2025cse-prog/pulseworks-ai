import {GoogleGenAI} from '@google/genai';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
let ai;

export async function analyzeContent(content) {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is required to analyze content.");
  }

  ai ??= new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: content,
  });
  return response.text;
}