export const INITIAL_EMERGENCIES = [
  {
    emergencyId: "RA-2026-000184",
    priority: "SOS",
    primaryDepartment: "fire",
    additionalDepartments: ["ambulance", "police"],
    user: {
      name: "Sourhik Chatterjee",
      phone: "+91 98301 23456",
      bloodGroup: "O+",
      emergencyContact: "+91 98300 98765 (Father)"
    },
    address: {
      country: "India",
      state: "West Bengal",
      city: "Kolkata",
      area: "Uttarpara, GT Road",
      landmark: "Opposite Riverfront Market"
    },
    location: {
      latitude: 22.6669,
      longitude: 88.3478,
      address: "142 Grand Trunk Road, Uttarpara, Hooghly"
    },
    emergencyType: "Building / Structural Fire",
    description: "Massive fire broke out on the second floor of a 4-storey commercial building. Heavy smoke trapped 4-5 office workers on the rooftop. Immediate ladder truck and ambulances required!",
    media: [
      {
        id: "m-1",
        type: "image",
        name: "fire_second_floor_smoke.jpg",
        url: "https://images.unsplash.com/photo-1542385151-efd9000785a0?w=600&auto=format&fit=crop&q=80"
      }
    ],
    emergencyTime: new Date(Date.now() - 1000 * 60 * 14).toISOString(), // 14 mins ago
    status: "DISPATCHED",
    assignedTeam: {
      id: "FIRE-02",
      name: "Ladder Squad Alpha",
      vehicle: "54m Hydraulic Platform",
      officer: "Lead Firefighter A. Bose",
      phone: "+91 98311 00223"
    },
    timeline: [
      { status: "SOS_RECEIVED", time: new Date(Date.now() - 1000 * 60 * 14).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Emergency SOS triggered by citizen with GPS location." },
      { status: "ACKNOWLEDGED", time: new Date(Date.now() - 1000 * 60 * 12).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Fire HQ verified coordinates. Alerted Ambulance and Police divisions." },
      { status: "TEAM_ASSIGNED", time: new Date(Date.now() - 1000 * 60 * 10).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Ladder Squad Alpha assigned (Vehicle: Hydraulic Platform)." },
      { status: "DISPATCHED", time: new Date(Date.now() - 1000 * 60 * 8).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Squad en route with siren beacon. ETA 4 mins." }
    ],
    coordinationStatus: {
      ambulance: { status: "DISPATCHED", unit: "ALS Critical Unit 10" },
      police: { status: "ACKNOWLEDGED", unit: "Patrol Alpha 1" }
    }
  },
  {
    emergencyId: "RA-2026-000185",
    priority: "SOS",
    primaryDepartment: "medical",
    additionalDepartments: ["ambulance"],
    user: {
      name: "Ananya Mukherjee",
      phone: "+91 98745 67890",
      bloodGroup: "B+",
      emergencyContact: "+91 98744 11223 (Husband)"
    },
    address: {
      country: "India",
      state: "West Bengal",
      city: "Kolkata",
      area: "Salt Lake Sector 5",
      landmark: "Near Technopolis Tower"
    },
    location: {
      latitude: 22.5867,
      longitude: 88.4178,
      address: "Plot DH-6, Action Area II, Salt Lake Sector 5"
    },
    emergencyType: "Cardiac Arrest / Chest Pain",
    description: "58-year-old male collapsed suddenly while walking, unconscious with weak pulse. CPR initiated by bystander. Defibrillator and ICU ambulance needed immediately.",
    media: [],
    emergencyTime: new Date(Date.now() - 1000 * 60 * 6).toISOString(), // 6 mins ago
    status: "ON_THE_WAY",
    assignedTeam: {
      id: "AMB-01",
      name: "ALS Critical Unit 10",
      vehicle: "Advanced Cardiac Ambulance",
      officer: "Paramedic S. Roy",
      phone: "+91 98322 11445"
    },
    timeline: [
      { status: "SOS_RECEIVED", time: new Date(Date.now() - 1000 * 60 * 6).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "SOS trigger received for suspected acute cardiac arrest." },
      { status: "ACKNOWLEDGED", time: new Date(Date.now() - 1000 * 60 * 5).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Apex Trauma Hospital alerted ER ICU bed reservation." },
      { status: "DISPATCHED", time: new Date(Date.now() - 1000 * 60 * 3).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "ALS Critical Unit 10 dispatched with cardiologist guidance." }
    ],
    coordinationStatus: {
      ambulance: { status: "ON_THE_WAY", unit: "ALS Critical Unit 10" }
    }
  },
  {
    emergencyId: "RA-2026-000186",
    priority: "Normal",
    primaryDepartment: "traffic",
    additionalDepartments: ["police"],
    user: {
      name: "Rohan Gupta",
      phone: "+91 97488 44332",
      bloodGroup: "A+",
      emergencyContact: "+91 97488 00001"
    },
    address: {
      country: "India",
      state: "West Bengal",
      city: "Kolkata",
      area: "Park Circus Connector",
      landmark: "Maa Flyover Exit Ramp"
    },
    location: {
      latitude: 22.5450,
      longitude: 88.3812,
      address: "Maa Flyover North Bound Ramp, Park Circus"
    },
    emergencyType: "Multi-Vehicle Highway Pile-up",
    description: "3 cars collided due to sudden wet slick. Two lanes blocked. Minor injuries, but traffic completely choked backwards up to 3 kms.",
    media: [
      {
        id: "m-2",
        type: "image",
        name: "flyover_traffic_blockage.jpg",
        url: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=600&auto=format&fit=crop&q=80"
      }
    ],
    emergencyTime: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    status: "TEAM_ASSIGNED",
    assignedTeam: {
      id: "TRF-03",
      name: "Rapid Obstruction Unit",
      vehicle: "Mobile Crane + Utility Truck",
      officer: "Officer S. Halder",
      phone: "+91 98319 77889"
    },
    timeline: [
      { status: "SOS_RECEIVED", time: new Date(Date.now() - 1000 * 60 * 35).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Incident reported by commuter." },
      { status: "ACKNOWLEDGED", time: new Date(Date.now() - 1000 * 60 * 30).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Traffic Control cameras verified road blockage." },
      { status: "TEAM_ASSIGNED", time: new Date(Date.now() - 1000 * 60 * 20).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Rapid Obstruction Crane dispatched to tow vehicles." }
    ],
    coordinationStatus: {
      police: { status: "ACKNOWLEDGED", unit: "Patrol Bravo 2" }
    }
  },
  {
    emergencyId: "RA-2026-000187",
    priority: "SOS",
    primaryDepartment: "gas",
    additionalDepartments: ["fire", "disaster"],
    user: {
      name: "Debashis Banerjee",
      phone: "+91 98305 66778",
      bloodGroup: "AB+",
      emergencyContact: "+91 98305 99999"
    },
    address: {
      country: "India",
      state: "West Bengal",
      city: "Kolkata",
      area: "Taratala Industrial Area",
      landmark: "Near Warehouse 7"
    },
    location: {
      latitude: 22.5180,
      longitude: 88.3120,
      address: "17 Taratala Main Road, Industrial Estate"
    },
    emergencyType: "Underground Pipeline Rupture",
    description: "Excavator accidentally ruptured 4-inch pressurized PNG pipeline during drainage work. High hiss sound and strong chemical smell spreading toward residential colony.",
    media: [],
    emergencyTime: new Date(Date.now() - 1000 * 60 * 22).toISOString(),
    status: "DISPATCHED",
    assignedTeam: {
      id: "GAS-03",
      name: "Emergency Hazmat Crew",
      vehicle: "Gas Neutralization Truck",
      officer: "Officer A. Qureshi",
      phone: "+91 98334 55112"
    },
    timeline: [
      { status: "SOS_RECEIVED", time: new Date(Date.now() - 1000 * 60 * 22).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Gas leakage alert raised by site manager." },
      { status: "ACKNOWLEDGED", time: new Date(Date.now() - 1000 * 60 * 18).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "City gas main valve remote cut-off initiated." },
      { status: "DISPATCHED", time: new Date(Date.now() - 1000 * 60 * 12).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Hazmat team dispatched with isolation equipment." }
    ],
    coordinationStatus: {
      fire: { status: "DISPATCHED", unit: "Water Cannon Squad" },
      disaster: { status: "ACKNOWLEDGED", unit: "NDRF Squad Bravo 4" }
    }
  },
  {
    emergencyId: "RA-2026-000188",
    priority: "Normal",
    primaryDepartment: "animal",
    additionalDepartments: ["volunteer"],
    user: {
      name: "Priyanka Sen",
      phone: "+91 98312 88441",
      bloodGroup: "O-",
      emergencyContact: "+91 98312 00112"
    },
    address: {
      country: "India",
      state: "West Bengal",
      city: "Kolkata",
      area: "New Town Action Area 1",
      landmark: "Near Eco Space"
    },
    location: {
      latitude: 22.5780,
      longitude: 88.4610,
      address: "Street 104, Action Area 1, New Town"
    },
    emergencyType: "Trapped Animal in Drain / Well / Tree",
    description: "A young stray dog fell into an open 12-ft underground storm drain beside the playground. Water level is rising, barking in panic.",
    media: [],
    emergencyTime: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
    status: "ARRIVED",
    assignedTeam: {
      id: "ANI-01",
      name: "Wildlife & Vet Ambulance 1",
      vehicle: "Equipped Vet Ambulance #01",
      officer: "Dr. B. Das (Vet)",
      phone: "+91 98302 99887"
    },
    timeline: [
      { status: "SOS_RECEIVED", time: new Date(Date.now() - 1000 * 60 * 50).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Animal distress report filed." },
      { status: "ACKNOWLEDGED", time: new Date(Date.now() - 1000 * 60 * 40).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Rescue crew assigned with harness net." },
      { status: "DISPATCHED", time: new Date(Date.now() - 1000 * 60 * 25).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Vet unit en route to New Town." },
      { status: "ARRIVED", time: new Date(Date.now() - 1000 * 60 * 5).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Team at scene. Lowering safety sling." }
    ],
    coordinationStatus: {
      volunteer: { status: "ARRIVED", unit: "Red Cross First Responder 3" }
    }
  },
  {
    emergencyId: "RA-2026-000189",
    priority: "SOS",
    primaryDepartment: "women",
    additionalDepartments: ["police"],
    user: {
      name: "Roshni Roy",
      phone: "+91 98755 33221",
      bloodGroup: "A+",
      emergencyContact: "+91 98755 00009 (Mother)"
    },
    address: {
      country: "India",
      state: "West Bengal",
      city: "Kolkata",
      area: "Gariahat Overbridge",
      landmark: "Near Tram Depot"
    },
    location: {
      latitude: 22.5190,
      longitude: 88.3650,
      address: "Gariahat Crossing, South Kolkata"
    },
    emergencyType: "Stalking / Unsafe Location Distress",
    description: "Two unknown individuals following on bike for past 15 minutes in dimly lit lane after bus drop. Took shelter inside 24-hour pharmacy.",
    media: [],
    emergencyTime: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    status: "ON_THE_WAY",
    assignedTeam: {
      id: "WOM-01",
      name: "Nirbhaya Mobile Squad 1",
      vehicle: "Pink Patrol Cruiser #01",
      officer: "Insp. P. Roychowdhury",
      phone: "+91 98310 44556"
    },
    timeline: [
      { status: "SOS_RECEIVED", time: new Date(Date.now() - 1000 * 60 * 8).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Distress SOS activated from Gariahat." },
      { status: "ACKNOWLEDGED", time: new Date(Date.now() - 1000 * 60 * 7).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Nirbhaya patrol van located 1.2 km away." },
      { status: "DISPATCHED", time: new Date(Date.now() - 1000 * 60 * 5).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: "Cruiser dispatched with siren off for tactical interception." }
    ],
    coordinationStatus: {
      police: { status: "DISPATCHED", unit: "Patrol Alpha 1" }
    }
  },
  {
    emergencyId: "RA-2026-000173",
    priority: "Normal",
    primaryDepartment: "senior",
    additionalDepartments: ["ambulance"],
    user: {
      name: "Bimalesh Ghosh (82 yrs)",
      phone: "+91 98319 12345",
      bloodGroup: "O+",
      emergencyContact: "+91 98319 54321 (Son in Bangalore)"
    },
    address: {
      country: "India",
      state: "West Bengal",
      city: "Kolkata",
      area: "Ballygunge Circular Road",
      landmark: "Flat 3B, Sunshine Apartments"
    },
    location: {
      latitude: 22.5280,
      longitude: 88.3610,
      address: "Flat 3B, 24 Ballygunge Circular Rd"
    },
    emergencyType: "Elderly Fall / Immobilized Alone",
    description: "Senior citizen slipped in bathroom, unable to get up due to hip pain. Door locked from inside with latch. Caretaker on site needs assistance.",
    media: [],
    emergencyTime: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    status: "RESOLVED",
    assignedTeam: {
      id: "SNR-01",
      name: "Pranam Senior Support 1",
      vehicle: "Elder Care Utility Van",
      officer: "Officer S. Chakraborty",
      phone: "+91 98311 88990"
    },
    timeline: [
      { status: "SOS_RECEIVED", time: "02:15 PM", note: "Elderly assistance SOS received." },
      { status: "ACKNOWLEDGED", time: "02:18 PM", note: "Pranam welfare team dispatched." },
      { status: "ARRIVED", time: "02:35 PM", note: "Team assisted entry, stabilized hip with splint." },
      { status: "RESOLVED", time: "03:40 PM", note: "Patient safely admitted to orthopedic center. Family notified." }
    ],
    coordinationStatus: {
      ambulance: { status: "RESOLVED", unit: "Rapid BLS Unit 04" }
    }
  }
];
