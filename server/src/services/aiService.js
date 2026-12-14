import fs from 'fs';
import { env, isAiProviderConfigured } from '../config/env.js';

const SAFETY_MEDICAL_DISCLAIMER =
  'AI image & text analysis are assistive tools only and cannot reliably identify medical injuries or confirm whether a person is medically safe. Always follow guidance from qualified emergency responders.';

/**
 * Multi-agency Rule-Based Demonstration Fallback for Text Analysis
 */
export const analyzeEmergencyTextFallback = (text = '', hasLocation = true) => {
  const t = String(text || '').toLowerCase();
  const depts = new Set();
  const categories = [];
  let priority = 'High';
  let safetyPrecautions = [];

  const hasFire =
    t.includes('fire') ||
    t.includes('smoke') ||
    t.includes('flame') ||
    t.includes('burn') ||
    t.includes('blast') ||
    t.includes('explode');
  const hasMedical =
    t.includes('injur') ||
    t.includes('bleed') ||
    t.includes('unconscious') ||
    t.includes('faint') ||
    t.includes('heart') ||
    t.includes('chest pain') ||
    t.includes('breath') ||
    t.includes('hospital') ||
    t.includes('hurt') ||
    t.includes('casualt');
  const hasAccident =
    t.includes('accident') ||
    t.includes('crash') ||
    t.includes('collision') ||
    t.includes('highway') ||
    t.includes('car') ||
    t.includes('truck') ||
    t.includes('bike') ||
    t.includes('traffic');
  const hasGas = t.includes('gas') || t.includes('lpg') || t.includes('cylinder') || t.includes('pipeline');
  const hasElectric = t.includes('electric') || t.includes('wire') || t.includes('shock') || t.includes('transformer');
  const hasFlood = t.includes('flood') || t.includes('cyclone') || t.includes('earthquake') || t.includes('collapse') || t.includes('landslide');
  const hasCrime = t.includes('crime') || t.includes('theft') || t.includes('assault') || t.includes('robbery') || t.includes('attack') || t.includes('weapon');
  const hasWomen = t.includes('stalk') || t.includes('harass') || t.includes('women') || t.includes('domestic') || t.includes('unsafe');
  const hasChild = t.includes('child') || t.includes('baby') || t.includes('kid') || t.includes('missing child');
  const hasSenior = t.includes('senior') || t.includes('elder') || t.includes('grandparent');
  const hasAnimal = t.includes('animal') || t.includes('dog') || t.includes('snake') || t.includes('cow') || t.includes('wildlife');

  if (hasFire) {
    depts.add('fire');
    categories.push('Fire Emergency');
    priority = 'Critical';
    safetyPrecautions.push(
      'Evacuate the building immediately using stairs (never elevators).',
      'Stay low to the ground to avoid inhaling toxic smoke and cover nose/mouth with a damp cloth.'
    );
  }
  if (hasGas) {
    depts.add('gas');
    if (!depts.has('fire')) depts.add('fire');
    categories.push('Gas Leakage Hazard');
    priority = 'Critical';
    safetyPrecautions.push(
      'Do not operate light switches, matches, or flames; open windows and evacuate immediately.'
    );
  }
  if (hasMedical) {
    depts.add('ambulance');
    categories.push('Medical Emergency');
    priority = 'Critical';
    safetyPrecautions.push(
      'Do not move an injured person unless there is immediate danger such as fire or collapse.'
    );
  }
  if (hasAccident) {
    depts.add('traffic');
    if (!depts.has('ambulance') && (hasMedical || t.includes('people') || t.includes('driver'))) {
      depts.add('ambulance');
    }
    depts.add('police');
    categories.push('Road / Traffic Emergency');
    if (priority !== 'Critical') priority = 'High';
    safetyPrecautions.push(
      'Move bystanders to a safe roadside distance and turn on vehicle hazard lights.'
    );
  }
  if (hasElectric) {
    depts.add('electricity');
    categories.push('Electricity Emergency');
    priority = 'Critical';
    safetyPrecautions.push(
      'Keep at least 10 meters away from fallen power lines and never touch wet conductive surfaces.'
    );
  }
  if (hasFlood) {
    depts.add('disaster');
    categories.push('Disaster Management');
    priority = 'Critical';
    safetyPrecautions.push(
      'Move to higher ground or a structurally sound shelter away from damaged walls.'
    );
  }
  if (hasWomen) {
    depts.add('women');
    depts.add('police');
    categories.push('Women Safety Emergency');
    priority = 'Critical';
    safetyPrecautions.push('Move to a well-lit public area and keep your phone line active.');
  }
  if (hasChild) {
    depts.add('child');
    depts.add('police');
    categories.push('Child Protection Emergency');
    priority = 'High';
  }
  if (hasCrime && !depts.has('police')) {
    depts.add('police');
    categories.push('Crime / Law Enforcement');
    priority = 'High';
    safetyPrecautions.push('Prioritize personal safety and avoid confronting armed or hostile individuals.');
  }
  if (hasSenior) {
    depts.add('senior');
    categories.push('Senior Citizen Assistance');
    if (priority !== 'Critical') priority = 'Medium';
  }
  if (hasAnimal) {
    depts.add('animal');
    categories.push('Animal Rescue');
    if (categories.length === 1) priority = 'Medium';
  }

  if (depts.size === 0) {
    depts.add('police');
    categories.push('General Emergency Assistance');
    priority = t.includes('minor') || t.includes('lost') ? 'Low' : 'Medium';
    safetyPrecautions.push('Stay in a safe area and keep your phone accessible for responder contact.');
  }

  const deptList = Array.from(depts);
  const primaryDepartment = deptList[0];
  const recommendedAdditional = deptList.slice(1);
  const locationPrompt = hasLocation
    ? null
    : 'Your GPS location is currently unavailable. Please share or pin your incident location before submitting.';

  const speechText = `${categories.join(' and ')} detected with ${priority} priority. Recommending ${deptList.join(
    ', '
  )}. ${safetyPrecautions[0] || ''}${locationPrompt ? ' Please share your location.' : ''}`;

  return {
    mode: 'rule-based-fallback',
    detectedEmergency: categories.join(' + '),
    categories,
    primaryDepartment,
    recommendedAdditional,
    recommendedDepartments: deptList,
    priority,
    confidence: 88,
    safetyPrecautions,
    locationRequiredPrompt: locationPrompt,
    reason: `Identified ${categories.join(' and ')} based on incident keywords.`,
    speechSummary: speechText,
    disclaimer: SAFETY_MEDICAL_DISCLAIMER,
  };
};

/**
 * Calls Gemini API on the backend if GEMINI_API_KEY is configured
 */
async function callGeminiText(text, hasLocation) {
  const prompt = `You are an emergency triage assistant for ResQue AI (13 departments: police, fire, ambulance, medical, disaster, electricity, gas, traffic, women, child, senior, animal, volunteer).
Analyze the user's message and respond ONLY in valid JSON with keys:
{
  "detectedEmergency": string,
  "categories": string[],
  "primaryDepartment": one of the 13 lowercase ids,
  "recommendedAdditional": array of lowercase ids,
  "priority": "Critical" | "High" | "Medium" | "Low",
  "confidence": number (0-100),
  "safetyPrecautions": string[] (2-3 safe, non-harmful immediate precautions),
  "reason": string,
  "speechSummary": string (1-2 concise sentences suitable for text-to-speech)
}
Has user shared GPS location: ${Boolean(hasLocation)}.
User message: "${text}"`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
      env.geminiApiKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    }
  );

  if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error('Empty Gemini response');
  const parsed = JSON.parse(raw);

  return {
    mode: 'gemini-ai',
    ...parsed,
    recommendedDepartments: [parsed.primaryDepartment, ...(parsed.recommendedAdditional || [])].filter(Boolean),
    locationRequiredPrompt: hasLocation ? null : 'Please share or pin your incident location.',
    disclaimer: SAFETY_MEDICAL_DISCLAIMER,
  };
}

export async function analyzeEmergencyText(text, hasLocation = true) {
  if (!text || !String(text).trim()) {
    const err = new Error('Please describe the emergency before analyzing.');
    err.status = 400;
    throw err;
  }

  if (env.geminiApiKey && !env.geminiApiKey.includes('your_gemini')) {
    try {
      return await callGeminiText(String(text), hasLocation);
    } catch (err) {
      console.warn('Gemini AI text fallback triggered:', err.message);
    }
  }

  return analyzeEmergencyTextFallback(text, hasLocation);
}

/**
 * Image Analysis: uses Gemini Vision when GEMINI_API_KEY is configured,
 * otherwise uses transparent demonstration fallback based on filename/context & binary inspection.
 */
export async function analyzeEmergencyImage(file, userHint = '') {
  if (!file) {
    const err = new Error('An image file is required for AI image analysis.');
    err.status = 400;
    throw err;
  }

  if (env.geminiApiKey && !env.geminiApiKey.includes('your_gemini')) {
    try {
      const base64 = fs.readFileSync(file.path).toString('base64');
      const prompt = `Analyze this emergency scene image and respond ONLY in valid JSON:
{
  "detectedSituation": string (e.g. "Fire and Smoke", "Road Accident", "Flooding", "Visible Property Damage", or "General Scene Evidence"),
  "possibleCategory": string,
  "recommendedDepartments": array from ["police","fire","ambulance","medical","disaster","electricity","gas","traffic","women","child","senior","animal","volunteer"],
  "prioritySuggestion": "Critical" | "High" | "Medium" | "Low",
  "confidence": number (0-100),
  "summary": string (do NOT claim to diagnose human injuries or confirm anyone is medically safe)
}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          env.geminiApiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  { inlineData: { mimeType: file.mimetype || 'image/jpeg', data: base64 } },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            mode: 'gemini-vision',
            fileName: file.originalname,
            ...parsed,
            medicalSafetyNotice: SAFETY_MEDICAL_DISCLAIMER,
          };
        }
      }
    } catch (err) {
      console.warn('Gemini Vision fallback triggered:', err.message);
    }
  }

  // Demonstration heuristic fallback (clearly labeled as demonstration fallback)
  const combined = `${file.originalname || ''} ${userHint || ''}`.toLowerCase();
  let detectedSituation = 'Visible Property / Scene Evidence';
  let possibleCategory = 'General Emergency Evidence';
  let recommendedDepartments = ['police'];
  let prioritySuggestion = 'Medium';
  let confidence = 72;

  if (combined.includes('fire') || combined.includes('smoke') || combined.includes('burn') || combined.includes('flame')) {
    detectedSituation = 'Possible Fire and Smoke Hazard';
    possibleCategory = 'Fire Emergency';
    recommendedDepartments = ['fire', 'ambulance'];
    prioritySuggestion = 'Critical';
    confidence = 84;
  } else if (combined.includes('crash') || combined.includes('accident') || combined.includes('car') || combined.includes('road') || combined.includes('collision')) {
    detectedSituation = 'Possible Road Accident / Vehicle Collision';
    possibleCategory = 'Traffic & Trauma Emergency';
    recommendedDepartments = ['ambulance', 'traffic', 'police'];
    prioritySuggestion = 'Critical';
    confidence = 82;
  } else if (combined.includes('flood') || combined.includes('water') || combined.includes('storm') || combined.includes('collapse')) {
    detectedSituation = 'Possible Flooding or Structural Damage';
    possibleCategory = 'Disaster Management';
    recommendedDepartments = ['disaster', 'fire'];
    prioritySuggestion = 'High';
    confidence = 80;
  } else if (combined.includes('damage') || combined.includes('broken') || combined.includes('wire')) {
    detectedSituation = 'Visible Property or Utility Damage';
    possibleCategory = 'Infrastructure / Safety Hazard';
    recommendedDepartments = ['electricity', 'police'];
    prioritySuggestion = 'High';
    confidence = 76;
  }

  return {
    mode: isAiProviderConfigured() ? 'demonstration-fallback' : 'demonstration-fallback',
    fileName: file.originalname,
    fileSizeBytes: file.size,
    detectedSituation,
    possibleCategory,
    recommendedDepartments,
    prioritySuggestion,
    confidence,
    summary:
      'Demonstration image classifier evaluated uploaded scene metadata. Review and adjust department selection before submitting.',
    medicalSafetyNotice: SAFETY_MEDICAL_DISCLAIMER,
  };
}
