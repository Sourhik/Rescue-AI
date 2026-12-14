export const DEPARTMENTS = [
  {
    id: "police",
    name: "Police",
    shortName: "Police",
    color: "#1565C0",
    lightColor: "#EBF3FC",
    icon: "Shield",
    tagline: "Law enforcement & immediate crime response",
    description: "Immediate emergency police response for crimes, assaults, accidents, civil unrest, and safety threats.",
    hotline: "100 / 112",
    emergencyTypes: [
      "Crime",
      "Theft",
      "Assault",
      "Missing Person",
      "Road Accident",
      "Suspicious Activity",
      "Other"
    ],
    teams: [
      { id: "POL-01", name: "Patrol Alpha 1", members: 4, vehicle: "Interceptor SUV", status: "Available", officer: "Inspector K. Verma", distanceKm: 1.2 },
      { id: "POL-02", name: "Rapid Response Unit", members: 6, vehicle: "Tactical Van", status: "Dispatched", officer: "Sub-Insp. S. Roy", distanceKm: 2.8 },
      { id: "POL-03", name: "Patrol Bravo 2", members: 4, vehicle: "Cruiser Sedan", status: "Available", officer: "Officer R. Sharma", distanceKm: 3.4 },
      { id: "POL-04", name: "Special Task Force", members: 8, vehicle: "Heavy Tactical Carrier", status: "Available", officer: "Captain D. Sen", distanceKm: 4.5 }
    ],
    station: {
      name: "Central Police Station - Sector 4",
      address: "42 Republic Blvd, Central Zone",
      lat: 22.5726,
      lng: 88.3639
    }
  },
  {
    id: "fire",
    name: "Fire Service",
    shortName: "Fire Service",
    color: "#E53935",
    lightColor: "#FDEDED",
    icon: "Flame",
    tagline: "Fire suppression & structural rescue",
    description: "Rapid firefighting units, aerial ladders, search and rescue squads for structural fires and chemical blazes.",
    hotline: "101",
    emergencyTypes: [
      "Building Fire",
      "Vehicle Fire",
      "Forest Fire",
      "Electrical Fire",
      "Gas Fire",
      "People Trapped",
      "Other"
    ],
    teams: [
      { id: "FIRE-01", name: "Tender Unit Bravo", members: 6, vehicle: "Heavy Fire Engine #4", status: "Available", officer: "Station Officer M. Das", distanceKm: 1.8 },
      { id: "FIRE-02", name: "Ladder Squad Alpha", members: 5, vehicle: "54m Hydraulic Platform", status: "Dispatched", officer: "Lead Firefighter A. Bose", distanceKm: 2.3 },
      { id: "FIRE-03", name: "Water Cannon Squad", members: 4, vehicle: "Foam/Water Tender #2", status: "Available", officer: "Officer P. Mukherjee", distanceKm: 3.1 },
      { id: "FIRE-04", name: "Search & Rescue Unit", members: 6, vehicle: "Rescue Tender #1", status: "Available", officer: "Captain T. Ghosh", distanceKm: 4.0 }
    ],
    station: {
      name: "Metropolitan Fire Station HQ",
      address: "18 Fire Brigade Way, Metro North",
      lat: 22.5855,
      lng: 88.3567
    }
  },
  {
    id: "ambulance",
    name: "Ambulance",
    shortName: "Ambulance",
    color: "#D32F2F",
    lightColor: "#FDEDED",
    icon: "Ambulance",
    tagline: "Critical patient transit & mobile ICU",
    description: "Advanced Life Support (ALS) and Basic Life Support (BLS) ambulances with certified paramedics and life-saving equipment.",
    hotline: "102 / 108",
    emergencyTypes: [
      "Medical Emergency",
      "Road Accident",
      "Severe Injury",
      "Unconscious Person",
      "Pregnancy Emergency",
      "Heart Emergency",
      "Other"
    ],
    teams: [
      { id: "AMB-01", name: "ALS Critical Unit 10", members: 3, vehicle: "Advanced Cardiac Ambulance", status: "Available", officer: "Paramedic S. Roy", distanceKm: 1.5 },
      { id: "AMB-02", name: "Rapid BLS Unit 04", members: 2, vehicle: "Transit Ambulance", status: "Dispatched", officer: "EMT N. Banerjee", distanceKm: 2.4 },
      { id: "AMB-03", name: "Neonatal Care Unit", members: 3, vehicle: "Pediatric Mobile ICU", status: "Available", officer: "Dr. K. Sen (EMT)", distanceKm: 3.8 },
      { id: "AMB-04", name: "Trauma Response 07", members: 4, vehicle: "Heavy Rescue Ambulance", status: "Available", officer: "Lead Paramedic V. Nair", distanceKm: 4.6 }
    ],
    station: {
      name: "Emergency Medical Fleet Depot",
      address: "77 Health Ave, Medical District",
      lat: 22.5697,
      lng: 88.3512
    }
  },
  {
    id: "medical",
    name: "Hospital / Medical",
    shortName: "Hospital / Medical",
    color: "#2E7D32",
    lightColor: "#EDF7ED",
    icon: "Hospital",
    tagline: "Emergency trauma & clinical triage",
    description: "Direct link to nearest triage, emergency rooms, trauma wards, blood banks, and ICU admission preparedness.",
    hotline: "104",
    emergencyTypes: [
      "Emergency Treatment",
      "Doctor Required",
      "Critical Patient",
      "Blood Requirement",
      "Medical Assistance",
      "Other"
    ],
    teams: [
      { id: "MED-01", name: "ER Triage Team Alpha", members: 5, vehicle: "Mobile Trauma Station", status: "Available", officer: "Dr. A. Sengupta", distanceKm: 2.1 },
      { id: "MED-02", name: "Mobile Blood Unit", members: 3, vehicle: "Refrigerated Transit Van", status: "Available", officer: "Dr. P. Mitra", distanceKm: 3.5 },
      { id: "MED-03", name: "Surgical Prep Squad", members: 4, vehicle: "Medical Field Unit", status: "Available", officer: "Dr. S. Chatterjee", distanceKm: 4.2 }
    ],
    station: {
      name: "Apex Multi-Specialty Hospital ER",
      address: "105 Medical Enclave, Health City",
      lat: 22.5621,
      lng: 88.3712
    }
  },
  {
    id: "disaster",
    name: "Disaster Management",
    shortName: "Disaster Mgmt",
    color: "#6A1B9A",
    lightColor: "#F5EEF8",
    icon: "CloudLightning",
    tagline: "NDRF / Floods, cyclones & earthquakes",
    description: "Specialized disaster response force for flood rescue, building collapse extraction, cyclones, and landslides.",
    hotline: "1070 / 1077",
    emergencyTypes: [
      "Flood",
      "Cyclone",
      "Earthquake",
      "Landslide",
      "Building Collapse",
      "Extreme Weather",
      "Other"
    ],
    teams: [
      { id: "DIS-01", name: "NDRF Squad Bravo 4", members: 12, vehicle: "Amphibious All-Terrain Truck", status: "Available", officer: "Commander R. K. Yadav", distanceKm: 3.2 },
      { id: "DIS-02", name: "Inflatable Boat Team 2", members: 6, vehicle: "Zodiac Rescue Craft #09", status: "Dispatched", officer: "Inspector M. Khan", distanceKm: 4.1 },
      { id: "DIS-03", name: "Canine Search Squad", members: 4, vehicle: "K9 Search Van", status: "Available", officer: "Handler D. Paul", distanceKm: 5.0 }
    ],
    station: {
      name: "National Disaster Response Hub",
      address: "Ring Road Sector 9, Disaster Base",
      lat: 22.5912,
      lng: 88.3845
    }
  },
  {
    id: "electricity",
    name: "Electricity Emergency",
    shortName: "Electricity",
    color: "#F9A825",
    lightColor: "#FEF9E7",
    icon: "Zap",
    tagline: "Power grid faults & live wire hazards",
    description: "High-voltage containment, fallen live wires, transformer explosions, power grid failures, and shock hazards.",
    hotline: "1912",
    emergencyTypes: [
      "Electric Shock",
      "Broken Power Line",
      "Transformer Problem",
      "Fire from Electrical Fault",
      "Power Failure",
      "Other"
    ],
    teams: [
      { id: "ELE-01", name: "Grid Isolation Squad 1", members: 4, vehicle: "Insulated Boom Truck #12", status: "Available", officer: "Chief Eng. B. Roy", distanceKm: 1.9 },
      { id: "ELE-02", name: "High-Voltage Emergency 3", members: 3, vehicle: "Fault Repair Van", status: "Dispatched", officer: "Tech Lead S. Mondal", distanceKm: 2.7 },
      { id: "ELE-03", name: "Rapid Line Repair", members: 4, vehicle: "Bucket Truck #05", status: "Available", officer: "Officer K. Dutta", distanceKm: 3.6 }
    ],
    station: {
      name: "State Power Grid Control & Emergency Station",
      address: "22 Transmission Road, Power District",
      lat: 22.5801,
      lng: 88.3412
    }
  },
  {
    id: "gas",
    name: "Gas Leakage Emergency",
    shortName: "Gas Leakage",
    color: "#EF6C00",
    lightColor: "#FDF2E9",
    icon: "Fuel",
    tagline: "LPG/PNG gas leaks & vapor containment",
    description: "Emergency gas pipeline isolation, hazardous vapor containment, domestic and industrial gas leak mitigation.",
    hotline: "1906",
    emergencyTypes: [
      "LPG Leak",
      "Pipeline Leak",
      "Gas Smell",
      "Gas Fire",
      "Cylinder Problem",
      "Other"
    ],
    teams: [
      { id: "GAS-01", name: "Vapor Suppression Unit 1", members: 4, vehicle: "Hazmat Detection Van", status: "Available", officer: "Hazmat Insp. V. Gupta", distanceKm: 2.0 },
      { id: "GAS-02", name: "Pipeline Sealing Squad", members: 3, vehicle: "Pipeline Valve Truck", status: "Available", officer: "Engineer N. Saha", distanceKm: 3.1 },
      { id: "GAS-03", name: "Emergency Hazmat Crew", members: 5, vehicle: "Gas Neutralization Truck", status: "Dispatched", officer: "Officer A. Qureshi", distanceKm: 4.4 }
    ],
    station: {
      name: "City Gas Safety & Rapid Response Depot",
      address: "9 Pipeline Corridor, Industrial Zone",
      lat: 22.5534,
      lng: 88.3456
    }
  },
  {
    id: "traffic",
    name: "Traffic Emergency",
    shortName: "Traffic Emergency",
    color: "#00838F",
    lightColor: "#E0F7FA",
    icon: "TrafficCone",
    tagline: "Green corridor & road clearance",
    description: "Emergency green corridors for ambulances, severe highway pile-ups, road obstruction clearance, and traffic routing.",
    hotline: "1073 / 103",
    emergencyTypes: [
      "Road Accident",
      "Traffic Jam",
      "Road Block",
      "Vehicle Breakdown",
      "Dangerous Driving",
      "Signal Problem",
      "Other"
    ],
    teams: [
      { id: "TRF-01", name: "Green Corridor Escort 1", members: 4, vehicle: "2x Interceptor Motorcycles + Cruiser", status: "Available", officer: "Traffic Insp. R. Jha", distanceKm: 1.4 },
      { id: "TRF-02", name: "Highway Clearing Squad", members: 4, vehicle: "Heavy Duty Tow Rig #08", status: "Available", officer: "Sgt. G. Mukherjee", distanceKm: 2.9 },
      { id: "TRF-03", name: "Rapid Obstruction Unit", members: 3, vehicle: "Mobile Crane + Utility Truck", status: "Dispatched", officer: "Officer S. Halder", distanceKm: 3.7 }
    ],
    station: {
      name: "Traffic Management & Emergency Operations HQ",
      address: "1 Central Expressway Junction",
      lat: 22.5688,
      lng: 88.3690
    }
  },
  {
    id: "women",
    name: "Women Help",
    shortName: "Women Help",
    color: "#C2185B",
    lightColor: "#FCE4EC",
    icon: "UserRound",
    tagline: "Immediate women safety & crisis squad",
    description: "Dedicated 24/7 rapid female-led response team for harassment, domestic violence, distress, stalking, and emergency escort.",
    hotline: "1091 / 181",
    emergencyTypes: [
      "Harassment",
      "Domestic Violence",
      "Stalking",
      "Threat",
      "Unsafe Situation",
      "Other"
    ],
    teams: [
      { id: "WOM-01", name: "Nirbhaya Mobile Squad 1", members: 4, vehicle: "Pink Patrol Cruiser #01", status: "Available", officer: "Insp. P. Roychowdhury", distanceKm: 1.3 },
      { id: "WOM-02", name: "Crisis Support Unit 3", members: 3, vehicle: "Rapid Distress Vehicle #04", status: "Available", officer: "Sub-Insp. A. Das", distanceKm: 2.6 },
      { id: "WOM-03", name: "Counseling & Legal Rescue", members: 3, vehicle: "Field Response Van", status: "Dispatched", officer: "Officer M. Sen", distanceKm: 4.1 }
    ],
    station: {
      name: "Women Safety & Special Crisis Cell",
      address: "14 Protection Way, City Center",
      lat: 22.5745,
      lng: 88.3589
    }
  },
  {
    id: "child",
    name: "Child Help",
    shortName: "Child Help",
    color: "#0288D1",
    lightColor: "#E1F5FE",
    icon: "Baby",
    tagline: "Child protection & missing child rescue",
    description: "Immediate emergency intervention for missing children, child abuse, dangerous abandonment, trafficking, and crisis shelter.",
    hotline: "1098",
    emergencyTypes: [
      "Missing Child",
      "Child in Danger",
      "Abuse",
      "Medical Emergency",
      "Lost Child",
      "Other"
    ],
    teams: [
      { id: "CHD-01", name: "Childline Rapid Response 1", members: 4, vehicle: "Child Protection Van #02", status: "Available", officer: "Lead Officer S. Banerjee", distanceKm: 1.7 },
      { id: "CHD-02", name: "Search & Welfare Squad", members: 3, vehicle: "Mobile Welfare Cruiser", status: "Available", officer: "Officer R. Ganguly", distanceKm: 3.3 }
    ],
    station: {
      name: "Child Protection & Welfare Command Hub",
      address: "55 Care Lane, Sector 3",
      lat: 22.5650,
      lng: 88.3610
    }
  },
  {
    id: "senior",
    name: "Senior Citizen Help",
    shortName: "Senior Citizen Help",
    color: "#6D4C41",
    lightColor: "#EFEBE9",
    icon: "Accessibility",
    tagline: "Elderly care & fall assistance",
    description: "Urgent help for elderly citizens living alone, fall emergencies, acute medical distress, neglect, and elder assistance.",
    hotline: "14567",
    emergencyTypes: [
      "Medical Emergency",
      "Fall",
      "Missing Senior",
      "Unable to Travel",
      "Emergency Assistance",
      "Other"
    ],
    teams: [
      { id: "SNR-01", name: "Pranam Senior Support 1", members: 3, vehicle: "Elder Care Utility Van", status: "Available", officer: "Officer S. Chakraborty", distanceKm: 1.6 },
      { id: "SNR-02", name: "Rapid Elder Assist 2", members: 3, vehicle: "Mobile Health Unit #06", status: "Dispatched", officer: "Nurse Lead T. Majumder", distanceKm: 3.0 }
    ],
    station: {
      name: "Senior Citizen Welfare & SOS Cell",
      address: "88 Harmony Road, South Park",
      lat: 22.5512,
      lng: 88.3680
    }
  },
  {
    id: "animal",
    name: "Animal Rescue",
    shortName: "Animal Rescue",
    color: "#00796B",
    lightColor: "#E0F2F1",
    icon: "PawPrint",
    tagline: "Wildlife & domestic animal rescue",
    description: "Emergency veterinary ambulances for injured animals, trapped wildlife, snake rescues, and animal distress.",
    hotline: "1962",
    emergencyTypes: [
      "Injured Animal",
      "Trapped Animal",
      "Stray Animal Emergency",
      "Animal Accident",
      "Wild Animal",
      "Other"
    ],
    teams: [
      { id: "ANI-01", name: "Wildlife & Vet Ambulance 1", members: 4, vehicle: "Equipped Vet Ambulance #01", status: "Available", officer: "Dr. B. Das (Vet)", distanceKm: 2.2 },
      { id: "ANI-02", name: "Snake & Reptile Catch Squad", members: 2, vehicle: "Rapid Rescue Bike Unit", status: "Available", officer: "Rescuer A. Sarkar", distanceKm: 3.4 },
      { id: "ANI-03", name: "Large Animal Rescue Team", members: 5, vehicle: "Hydraulic Crane Truck", status: "Available", officer: "Lead Rescuer J. Ghosh", distanceKm: 4.8 }
    ],
    station: {
      name: "Animal Welfare & Emergency Vet Hospital",
      address: "12 Green Valley Road, Eco Park Zone",
      lat: 22.5890,
      lng: 88.3750
    }
  },
  {
    id: "volunteer",
    name: "Volunteer Rescue Team",
    shortName: "Volunteer Rescue Team",
    color: "#3949AB",
    lightColor: "#E8EAF6",
    icon: "Users",
    tagline: "Community first responders & civil defense",
    description: "Certified civil defense volunteers, CPR-trained citizens, community crowd management, and rapid local disaster relief.",
    hotline: "1800-RESCUE",
    emergencyTypes: [
      "Search & Rescue",
      "Food / Water Assistance",
      "Evacuation",
      "Transport",
      "Shelter Assistance",
      "General Emergency Support"
    ],
    teams: [
      { id: "VOL-01", name: "Civil Defense Corps Alpha", members: 8, vehicle: "Community Transit Van", status: "Available", officer: "Volunteer Lead R. Mallick", distanceKm: 1.8 },
      { id: "VOL-02", name: "Red Cross First Responder 3", members: 6, vehicle: "First Aid Unit #02", status: "Available", officer: "Volunteer S. Poddar", distanceKm: 2.9 },
      { id: "VOL-03", name: "Youth Disaster Relief Squad", members: 10, vehicle: "All-Terrain Bus", status: "Dispatched", officer: "Coordinator D. Barman", distanceKm: 4.2 }
    ],
    station: {
      name: "City Civil Defense & Volunteer Hub",
      address: "30 Community Square, East Wing",
      lat: 22.5760,
      lng: 88.3790
    }
  },
  {
    id: "other",
    name: "Other Emergency Support",
    shortName: "Other Support",
    color: "#E96F75",
    lightColor: "#FCEBEC",
    icon: "HelpCircle",
    tagline: "General emergency triage & multi-agency dispatch",
    description: "24/7 unified control center for urgent situations that require immediate triage or cross-department coordination.",
    hotline: "112",
    emergencyTypes: [
      "General Emergency",
      "Public Safety Hazard",
      "Stranded / Lost",
      "Infrastructure Hazard",
      "Urgent Assistance",
      "Other"
    ],
    teams: [
      { id: "OTH-01", name: "Unified Triage Unit 1", members: 4, vehicle: "Multi-Agency Response Van", status: "Available", officer: "Duty Coordinator", distanceKm: 1.5 }
    ],
    station: {
      name: "Unified 112 Emergency Control Hub",
      address: "1 Central Emergency Command Plaza",
      lat: 22.5726,
      lng: 88.3639
    }
  }
];

export const getDepartmentById = (id) => {
  if (!id) return DEPARTMENTS[0];
  return DEPARTMENTS.find((d) => d.id.toLowerCase() === id.toLowerCase()) || DEPARTMENTS[0];
};
