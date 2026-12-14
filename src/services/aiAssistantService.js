
class AIAssistantService {

  analyzeEmergency(text) {
    if (!text || typeof text !== 'string') {
      return {
        detectedEmergency: 'General Emergency',
        primaryDepartment: 'fire',
        recommendedAdditional: ['ambulance'],
        priority: 'SOS',
        confidence: 70,
        reason: 'Emergency reported. Standard safety dispatch recommended.',
        aiSummary: 'Emergency reported by caller.'
      };
    }

    const t = text.toLowerCase();

    // 1. Gas + Fire combo
    if ((t.includes('gas') || t.includes('cylinder') || t.includes('lpg') || t.includes('smell')) &&
      (t.includes('fire') || t.includes('smoke') || t.includes('flame') || t.includes('blast') || t.includes('explode'))) {
      return {
        detectedEmergency: 'Gas Leakage with Fire Outbreak',
        primaryDepartment: 'fire',
        recommendedAdditional: ['gas', 'ambulance', 'police'],
        priority: 'SOS',
        confidence: 96,
        reason: 'Volatile gas detected in proximity to fire/smoke. High risk of explosion and toxic vapor spread.',
        aiSummary: 'Critical hazard: Active fire involving combustible gas/LPG supply. Immediate suppression and isolation needed.'
      };
    }

    // 2. Fire / Burning / Smoke
    if (t.includes('fire') || t.includes('smoke') || t.includes('burning') || t.includes('trapped') || t.includes('flames')) {
      const isBuilding = t.includes('building') || t.includes('flat') || t.includes('house') || t.includes('floor');
      return {
        detectedEmergency: isBuilding ? 'Building / Structural Fire' : 'Fire Emergency',
        primaryDepartment: 'fire',
        recommendedAdditional: ['ambulance', 'police'],
        priority: 'SOS',
        confidence: 94,
        reason: 'Active fire reported with smoke hazard. Co-dispatching Ambulance for potential burns/inhalation and Police for perimeter control.',
        aiSummary: 'Structure fire with rapid smoke propagation. Ladder access and medical triage recommended.'
      };
    }

    // 3. Cardiac / Unconscious / Medical Severe
    if (t.includes('heart') || t.includes('chest pain') || t.includes('unconscious') || t.includes('fainted') || t.includes('bleeding') || t.includes('stroke') || t.includes('breath')) {
      return {
        detectedEmergency: 'Acute Medical / Cardiac Emergency',
        primaryDepartment: 'ambulance',
        recommendedAdditional: ['medical'],
        priority: 'SOS',
        confidence: 95,
        reason: 'Vital signs or consciousness threatened. ALS Cardiac Ambulance with defibrillator urgently requested.',
        aiSummary: 'Critical patient in acute distress. Pre-alerting nearest emergency room trauma ward.'
      };
    }

    // 4. Road Accident / Crash / Vehicle collision
    if (t.includes('accident') || t.includes('crash') || t.includes('collision') || t.includes('overturned') || t.includes('hit and run')) {
      return {
        detectedEmergency: 'Severe Road Collision',
        primaryDepartment: 'ambulance',
        recommendedAdditional: ['police', 'traffic'],
        priority: 'SOS',
        confidence: 93,
        reason: 'Vehicular accident with potential trauma injuries and road blockage. Co-alerting Traffic and Police.',
        aiSummary: 'Multi-vehicle collision requiring medical transit and traffic corridor diversion.'
      };
    }

    // 5. Women Safety / Stalking / Harassment
    if (t.includes('stalk') || t.includes('follow') || t.includes('harass') || t.includes('unsafe') || t.includes('threat') || t.includes('abuse') || t.includes('alone')) {
      return {
        detectedEmergency: 'Women Distress & Safety Threat',
        primaryDepartment: 'women',
        recommendedAdditional: ['police'],
        priority: 'SOS',
        confidence: 92,
        reason: 'Immediate personal security threat detected. Nirbhaya Mobile Patrol and local police interceptor signaled.',
        aiSummary: 'Distress call from vulnerable citizen requiring immediate escort and rapid tactical interception.'
      };
    }

    // 6. Child Help / Lost Child / Child Danger
    if (t.includes('child') || t.includes('baby') || t.includes('kid') || t.includes('toddler') || t.includes('minor') || t.includes('lost child')) {
      return {
        detectedEmergency: 'Child Protection Alert',
        primaryDepartment: 'child',
        recommendedAdditional: ['police'],
        priority: 'SOS',
        confidence: 91,
        reason: 'Child safety or whereabouts compromised. Childline mobile welfare unit notified.',
        aiSummary: 'Child welfare emergency reported. Search and protection squad mobilized.'
      };
    }

    // 7. Disaster / Flood / Cyclone / Collapse
    if (t.includes('flood') || t.includes('water rising') || t.includes('cyclone') || t.includes('earthquake') || t.includes('landslide') || t.includes('collapse')) {
      return {
        detectedEmergency: 'Natural Calamity / Structural Inundation',
        primaryDepartment: 'disaster',
        recommendedAdditional: ['fire', 'volunteer', 'ambulance'],
        priority: 'SOS',
        confidence: 95,
        reason: 'Large-scale disaster risk with potential mass evacuation required.',
        aiSummary: 'Widespread environmental hazard requiring NDRF rescue crafts and civil defense volunteer aid.'
      };
    }

    // 8. Electricity / Live wire / Shock
    if (t.includes('electric') || t.includes('wire') || t.includes('transformer') || t.includes('spark') || t.includes('shock') || t.includes('electrocute')) {
      return {
        detectedEmergency: 'High Voltage Hazard & Grid Fault',
        primaryDepartment: 'electricity',
        recommendedAdditional: ['fire', 'ambulance'],
        priority: 'SOS',
        confidence: 90,
        reason: 'Active electrical hazard detected. Grid cut-off and insulated repair squad mobilized.',
        aiSummary: 'Exposed live power equipment creating lethal shock radius. Grid isolation team en route.'
      };
    }

    // 9. Animal Emergency
    if (t.includes('dog') || t.includes('cat') || t.includes('animal') || t.includes('snake') || t.includes('cow') || t.includes('wild')) {
      return {
        detectedEmergency: 'Animal Distress / Trapped Wildlife',
        primaryDepartment: 'animal',
        recommendedAdditional: ['volunteer'],
        priority: 'Normal',
        confidence: 89,
        reason: 'Injured or trapped animal reported. Veterinary rescue unit alerted.',
        aiSummary: 'Rescue squad equipped with veterinary nets and medical crate requested.'
      };
    }

    // 10. Senior Citizen
    if (t.includes('senior') || t.includes('elderly') || t.includes('grand') || t.includes('fall') || t.includes('old age')) {
      return {
        detectedEmergency: 'Elderly Citizen Emergency',
        primaryDepartment: 'senior',
        recommendedAdditional: ['ambulance'],
        priority: 'SOS',
        confidence: 88,
        reason: 'Senior citizen in acute distress or mobility loss.',
        aiSummary: 'Pranam elder care mobile health unit mobilized for on-site medical check and stabilization.'
      };
    }

    // Default fallback
    return {
      detectedEmergency: 'General Urgent Emergency',
      primaryDepartment: 'police',
      recommendedAdditional: ['ambulance'],
      priority: 'SOS',
      confidence: 80,
      reason: 'Urgent situation reported by citizen. First-responder dispatch initiated.',
      aiSummary: 'Incident reported with location coordinates. Operator assessment in progress.'
    };
  }

  /**
   * Browser Speech-to-Text Recognition Initializer
   */
  startSpeechRecognition(onResult, onError, onEnd) {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      if (onError) {
        onError(
          new Error('Speech recognition is not supported in this browser. Please type your emergency description.')
        );
      }
      return null;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          transcript += event.results[i][0].transcript;
        }
        if (onResult) {
          onResult(transcript, event.results[0]?.isFinal || false);
        }
      };

      recognition.onerror = (event) => {
        if (onError) onError(event);
      };

      recognition.onend = () => {
        if (onEnd) onEnd();
      };

      recognition.start();
      return recognition;
    } catch (err) {
      if (onError) onError(err);
      return null;
    }
  }
}
export const aiAssistantService = new AIAssistantService();