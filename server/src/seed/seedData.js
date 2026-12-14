import bcrypt from 'bcryptjs';
import { Department } from '../models/Department.js';
import { EmergencyNumber } from '../models/EmergencyNumber.js';
import { User } from '../models/User.js';
import { DepartmentOperator } from '../models/DepartmentOperator.js';
import { RescueTeam } from '../models/RescueTeam.js';

export const DEPARTMENTS_SEED = [
  {
    departmentId: 'police',
    departmentName: 'Police',
    departmentType: 'Law Enforcement',
    tagline: 'Law enforcement & immediate crime response',
    description:
      'Immediate emergency police response for crimes, assaults, accidents, civil unrest, and safety threats.',
    color: '#1565C0',
    lightColor: '#EBF3FC',
    icon: 'Shield',
    contactInformation: {
      hotline: '100 / 112',
      email: 'control.police@rescueai.gov.in',
      stationName: 'Central Police Station - Sector 4',
      stationAddress: '42 Republic Blvd, Central Zone',
      latitude: 22.5726,
      longitude: 88.3639,
    },
    emergencyTypes: ['Crime', 'Theft', 'Assault', 'Missing Person', 'Road Accident', 'Suspicious Activity', 'Other'],
    teams: [
      { id: 'POL-01', name: 'Patrol Alpha 1', members: 4, vehicle: 'Interceptor SUV', status: 'Available', officer: 'Inspector K. Verma', distanceKm: 1.2 },
      { id: 'POL-02', name: 'Rapid Response Unit', members: 6, vehicle: 'Tactical Van', status: 'Dispatched', officer: 'Sub-Insp. S. Roy', distanceKm: 2.8 },
    ],
  },
  {
    departmentId: 'fire',
    departmentName: 'Fire Service',
    departmentType: 'Fire & Structural Rescue',
    tagline: 'Fire suppression & structural rescue',
    description:
      'Rapid firefighting units, aerial ladders, search and rescue squads for structural fires and chemical blazes.',
    color: '#E53935',
    lightColor: '#FDEDED',
    icon: 'Flame',
    contactInformation: {
      hotline: '101',
      email: 'dispatch.fire@rescueai.gov.in',
      stationName: 'Metropolitan Fire Station HQ',
      stationAddress: '18 Fire Brigade Way, Metro North',
      latitude: 22.5855,
      longitude: 88.3567,
    },
    emergencyTypes: ['Building Fire', 'Vehicle Fire', 'Forest Fire', 'Electrical Fire', 'Gas Fire', 'People Trapped', 'Other'],
    teams: [
      { id: 'FIRE-01', name: 'Tender Unit Bravo', members: 6, vehicle: 'Heavy Fire Engine #4', status: 'Available', officer: 'Station Officer M. Das', distanceKm: 1.8 },
      { id: 'FIRE-02', name: 'Ladder Squad Alpha', members: 5, vehicle: '54m Hydraulic Platform', status: 'Dispatched', officer: 'Lead Firefighter A. Bose', distanceKm: 2.3 },
    ],
  },
  {
    departmentId: 'ambulance',
    departmentName: 'Ambulance',
    departmentType: 'Emergency Medical Transit',
    tagline: 'Critical patient transit & mobile ICU',
    description:
      'Advanced Life Support (ALS) and Basic Life Support (BLS) ambulances with certified paramedics and life-saving equipment.',
    color: '#D32F2F',
    lightColor: '#FDEDED',
    icon: 'Ambulance',
    contactInformation: {
      hotline: '102 / 108',
      email: 'fleet.ambulance@rescueai.gov.in',
      stationName: 'Emergency Medical Fleet Depot',
      stationAddress: '77 Health Ave, Medical District',
      latitude: 22.5697,
      longitude: 88.3512,
    },
    emergencyTypes: ['Medical Emergency', 'Road Accident', 'Severe Injury', 'Unconscious Person', 'Pregnancy Emergency', 'Heart Emergency', 'Other'],
    teams: [
      { id: 'AMB-01', name: 'ALS Critical Unit 10', members: 3, vehicle: 'Advanced Cardiac Ambulance', status: 'Available', officer: 'Paramedic S. Roy', distanceKm: 1.5 },
      { id: 'AMB-02', name: 'Rapid BLS Unit 04', members: 2, vehicle: 'Transit Ambulance', status: 'Dispatched', officer: 'EMT N. Banerjee', distanceKm: 2.4 },
    ],
  },
  {
    departmentId: 'medical',
    departmentName: 'Hospital / Medical',
    departmentType: 'Clinical & Trauma Care',
    tagline: 'Emergency trauma & clinical triage',
    description:
      'Direct link to nearest triage, emergency rooms, trauma wards, blood banks, and ICU admission preparedness.',
    color: '#2E7D32',
    lightColor: '#EDF7ED',
    icon: 'Hospital',
    contactInformation: {
      hotline: '104',
      email: 'er.medical@rescueai.gov.in',
      stationName: 'Apex Multi-Specialty Hospital ER',
      stationAddress: '105 Medical Enclave, Health City',
      latitude: 22.5621,
      longitude: 88.3712,
    },
    emergencyTypes: ['Emergency Treatment', 'Doctor Required', 'Critical Patient', 'Blood Requirement', 'Medical Assistance', 'Other'],
    teams: [
      { id: 'MED-01', name: 'ER Triage Team Alpha', members: 5, vehicle: 'Mobile Trauma Station', status: 'Available', officer: 'Dr. A. Sengupta', distanceKm: 2.1 },
    ],
  },
  {
    departmentId: 'disaster',
    departmentName: 'Disaster Management',
    departmentType: 'Disaster & Civil Defense',
    tagline: 'NDRF / Floods, cyclones & earthquakes',
    description:
      'Specialized disaster response force for flood rescue, building collapse extraction, cyclones, and landslides.',
    color: '#6A1B9A',
    lightColor: '#F5EEF8',
    icon: 'CloudLightning',
    contactInformation: {
      hotline: '1070 / 1077',
      email: 'ndrf.disaster@rescueai.gov.in',
      stationName: 'National Disaster Response Hub',
      stationAddress: 'Ring Road Sector 9, Disaster Base',
      latitude: 22.5912,
      longitude: 88.3845,
    },
    emergencyTypes: ['Flood', 'Cyclone', 'Earthquake', 'Landslide', 'Building Collapse', 'Extreme Weather', 'Other'],
    teams: [
      { id: 'DIS-01', name: 'NDRF Squad Bravo 4', members: 12, vehicle: 'Amphibious All-Terrain Truck', status: 'Available', officer: 'Commander R. K. Yadav', distanceKm: 3.2 },
    ],
  },
  {
    departmentId: 'electricity',
    departmentName: 'Electricity Emergency',
    departmentType: 'Utility Grid Emergency',
    tagline: 'Power grid faults & live wire hazards',
    description:
      'High-voltage containment, fallen live wires, transformer explosions, power grid failures, and shock hazards.',
    color: '#F9A825',
    lightColor: '#FEF9E7',
    icon: 'Zap',
    contactInformation: {
      hotline: '1912',
      email: 'grid.electricity@rescueai.gov.in',
      stationName: 'State Power Grid Control & Emergency Station',
      stationAddress: '22 Transmission Road, Power District',
      latitude: 22.5801,
      longitude: 88.3412,
    },
    emergencyTypes: ['Electric Shock', 'Broken Power Line', 'Transformer Problem', 'Fire from Electrical Fault', 'Power Failure', 'Other'],
    teams: [
      { id: 'ELE-01', name: 'Grid Isolation Squad 1', members: 4, vehicle: 'Insulated Boom Truck #12', status: 'Available', officer: 'Chief Eng. B. Roy', distanceKm: 1.9 },
    ],
  },
  {
    departmentId: 'gas',
    departmentName: 'Gas Leakage Emergency',
    departmentType: 'Hazmat & Gas Isolation',
    tagline: 'LPG/PNG gas leaks & vapor containment',
    description:
      'Emergency gas pipeline isolation, hazardous vapor containment, domestic and industrial gas leak mitigation.',
    color: '#EF6C00',
    lightColor: '#FDF2E9',
    icon: 'Fuel',
    contactInformation: {
      hotline: '1906',
      email: 'hazmat.gas@rescueai.gov.in',
      stationName: 'City Gas Safety & Rapid Response Depot',
      stationAddress: '9 Pipeline Corridor, Industrial Zone',
      latitude: 22.5534,
      longitude: 88.3456,
    },
    emergencyTypes: ['LPG Leak', 'Pipeline Leak', 'Gas Smell', 'Gas Fire', 'Cylinder Problem', 'Other'],
    teams: [
      { id: 'GAS-01', name: 'Vapor Suppression Unit 1', members: 4, vehicle: 'Hazmat Detection Van', status: 'Available', officer: 'Hazmat Insp. V. Gupta', distanceKm: 2.0 },
    ],
  },
  {
    departmentId: 'traffic',
    departmentName: 'Traffic Emergency',
    departmentType: 'Traffic & Green Corridor',
    tagline: 'Green corridor & road clearance',
    description:
      'Emergency green corridors for ambulances, severe highway pile-ups, road obstruction clearance, and traffic routing.',
    color: '#00838F',
    lightColor: '#E0F7FA',
    icon: 'TrafficCone',
    contactInformation: {
      hotline: '1073 / 103',
      email: 'corridor.traffic@rescueai.gov.in',
      stationName: 'Traffic Management & Emergency Operations HQ',
      stationAddress: '1 Central Expressway Junction',
      latitude: 22.5688,
      longitude: 88.369,
    },
    emergencyTypes: ['Road Accident', 'Traffic Jam', 'Road Block', 'Vehicle Breakdown', 'Dangerous Driving', 'Signal Problem', 'Other'],
    teams: [
      { id: 'TRF-01', name: 'Green Corridor Escort 1', members: 4, vehicle: '2x Interceptor Motorcycles + Cruiser', status: 'Available', officer: 'Traffic Insp. R. Jha', distanceKm: 1.4 },
    ],
  },
  {
    departmentId: 'women',
    departmentName: 'Women Help',
    departmentType: 'Women Safety & Crisis',
    tagline: 'Immediate women safety & crisis squad',
    description:
      'Dedicated 24/7 rapid female-led response team for harassment, domestic violence, distress, stalking, and emergency escort.',
    color: '#C2185B',
    lightColor: '#FCE4EC',
    icon: 'UserRound',
    contactInformation: {
      hotline: '1091 / 181',
      email: 'help.women@rescueai.gov.in',
      stationName: 'Women Safety & Special Crisis Cell',
      stationAddress: '14 Protection Way, City Center',
      latitude: 22.5745,
      longitude: 88.3589,
    },
    emergencyTypes: ['Harassment', 'Domestic Violence', 'Stalking', 'Threat', 'Unsafe Situation', 'Other'],
    teams: [
      { id: 'WOM-01', name: 'Nirbhaya Mobile Squad 1', members: 4, vehicle: 'Pink Patrol Cruiser #01', status: 'Available', officer: 'Insp. P. Roychowdhury', distanceKm: 1.3 },
    ],
  },
  {
    departmentId: 'child',
    departmentName: 'Child Help',
    departmentType: 'Child Welfare & Rescue',
    tagline: 'Child protection & missing child rescue',
    description:
      'Immediate emergency intervention for missing children, child abuse, dangerous abandonment, trafficking, and crisis shelter.',
    color: '#0288D1',
    lightColor: '#E1F5FE',
    icon: 'Baby',
    contactInformation: {
      hotline: '1098',
      email: 'childline@rescueai.gov.in',
      stationName: 'Child Protection & Welfare Command Hub',
      stationAddress: '55 Care Lane, Sector 3',
      latitude: 22.565,
      longitude: 88.361,
    },
    emergencyTypes: ['Missing Child', 'Child in Danger', 'Abuse', 'Medical Emergency', 'Lost Child', 'Other'],
    teams: [
      { id: 'CHD-01', name: 'Childline Rapid Response 1', members: 4, vehicle: 'Child Protection Van #02', status: 'Available', officer: 'Lead Officer S. Banerjee', distanceKm: 1.7 },
    ],
  },
  {
    departmentId: 'senior',
    departmentName: 'Senior Citizen Help',
    departmentType: 'Elderly Care & Assistance',
    tagline: 'Elderly care & fall assistance',
    description:
      'Urgent help for elderly citizens living alone, fall emergencies, acute medical distress, neglect, and elder assistance.',
    color: '#6D4C41',
    lightColor: '#EFEBE9',
    icon: 'Accessibility',
    contactInformation: {
      hotline: '14567',
      email: 'eldercare.senior@rescueai.gov.in',
      stationName: 'Senior Citizen Welfare & SOS Cell',
      stationAddress: '88 Harmony Road, South Park',
      latitude: 22.5512,
      longitude: 88.368,
    },
    emergencyTypes: ['Medical Emergency', 'Fall', 'Missing Senior', 'Unable to Travel', 'Emergency Assistance', 'Other'],
    teams: [
      { id: 'SNR-01', name: 'Pranam Senior Support 1', members: 3, vehicle: 'Elder Care Utility Van', status: 'Available', officer: 'Officer S. Chakraborty', distanceKm: 1.6 },
    ],
  },
  {
    departmentId: 'animal',
    departmentName: 'Animal Rescue',
    departmentType: 'Veterinary & Wildlife Rescue',
    tagline: 'Wildlife & domestic animal rescue',
    description:
      'Emergency veterinary ambulances for injured animals, trapped wildlife, snake rescues, and animal distress.',
    color: '#00796B',
    lightColor: '#E0F2F1',
    icon: 'PawPrint',
    contactInformation: {
      hotline: '1962',
      email: 'vet.animal@rescueai.gov.in',
      stationName: 'Animal Welfare & Emergency Vet Hospital',
      stationAddress: '12 Green Valley Road, Eco Park Zone',
      latitude: 22.589,
      longitude: 88.375,
    },
    emergencyTypes: ['Injured Animal', 'Trapped Animal', 'Stray Animal Emergency', 'Animal Accident', 'Wild Animal', 'Other'],
    teams: [
      { id: 'ANI-01', name: 'Wildlife & Vet Ambulance 1', members: 4, vehicle: 'Equipped Vet Ambulance #01', status: 'Available', officer: 'Dr. B. Das (Vet)', distanceKm: 2.2 },
    ],
  },
  {
    departmentId: 'volunteer',
    departmentName: 'Volunteer Rescue Team',
    departmentType: 'Civil Defense Volunteers',
    tagline: 'Community first responders & civil defense',
    description:
      'Certified civil defense volunteers, CPR-trained citizens, community crowd management, and rapid local disaster relief.',
    color: '#3949AB',
    lightColor: '#E8EAF6',
    icon: 'Users',
    contactInformation: {
      hotline: '1800-RESCUE',
      email: 'corps.volunteer@rescueai.gov.in',
      stationName: 'City Civil Defense & Volunteer Hub',
      stationAddress: '30 Community Square, East Wing',
      latitude: 22.576,
      longitude: 88.379,
    },
    emergencyTypes: ['Search & Rescue', 'Food / Water Assistance', 'Evacuation', 'Transport', 'Shelter Assistance', 'General Emergency Support'],
    teams: [
      { id: 'VOL-01', name: 'Civil Defense Corps Alpha', members: 8, vehicle: 'Community Transit Van', status: 'Available', officer: 'Volunteer Lead R. Mallick', distanceKm: 1.8 },
    ],
  },
];

export const EMERGENCY_NUMBERS_SEED = [
  { country: 'India', department: 'National Unified Emergency', departmentId: 'police', emergencyPhoneNumber: '112', regionState: 'National', sourceOfInformation: 'Ministry of Home Affairs (ERSS India)' },
  { country: 'India', department: 'Police', departmentId: 'police', emergencyPhoneNumber: '100', regionState: 'National', sourceOfInformation: 'National Portal of India (india.gov.in)' },
  { country: 'India', department: 'Fire Service', departmentId: 'fire', emergencyPhoneNumber: '101', regionState: 'National', sourceOfInformation: 'National Portal of India (india.gov.in)' },
  { country: 'India', department: 'Ambulance', departmentId: 'ambulance', emergencyPhoneNumber: '102 / 108', regionState: 'National', sourceOfInformation: 'Ministry of Health & Family Welfare (NHM)' },
  { country: 'India', department: 'Medical Helpline', departmentId: 'medical', emergencyPhoneNumber: '104', regionState: 'National', sourceOfInformation: 'National Health Portal India' },
  { country: 'India', department: 'Disaster Management (NDRF / SDMA)', departmentId: 'disaster', emergencyPhoneNumber: '1070 / 1077', regionState: 'National', sourceOfInformation: 'National Disaster Management Authority (NDMA)' },
  { country: 'India', department: 'Electricity Emergency', departmentId: 'electricity', emergencyPhoneNumber: '1912', regionState: 'National', sourceOfInformation: 'Ministry of Power / State DISCOMs' },
  { country: 'India', department: 'LPG Gas Leakage Helpline', departmentId: 'gas', emergencyPhoneNumber: '1906', regionState: 'National', sourceOfInformation: 'Ministry of Petroleum & Natural Gas' },
  { country: 'India', department: 'Traffic Police / Highway Helpline', departmentId: 'traffic', emergencyPhoneNumber: '1073 / 1033', regionState: 'National', sourceOfInformation: 'NHAI / State Traffic Police' },
  { country: 'India', department: 'Women Helpline', departmentId: 'women', emergencyPhoneNumber: '1091 / 181', regionState: 'National', sourceOfInformation: 'Ministry of Women & Child Development' },
  { country: 'India', department: 'Childline India', departmentId: 'child', emergencyPhoneNumber: '1098', regionState: 'National', sourceOfInformation: 'Ministry of Women & Child Development (Childline)' },
  { country: 'India', department: 'Senior Citizen Helpline (Elderline)', departmentId: 'senior', emergencyPhoneNumber: '14567', regionState: 'National', sourceOfInformation: 'Ministry of Social Justice & Empowerment' },
  { country: 'India', department: 'Animal Helpline / Mobile Vet', departmentId: 'animal', emergencyPhoneNumber: '1962', regionState: 'National', sourceOfInformation: 'Department of Animal Husbandry & Dairying' },
  { country: 'United States', department: 'Unified Emergency (Police/Fire/Medical)', departmentId: 'police', emergencyPhoneNumber: '911', regionState: 'National', sourceOfInformation: 'FCC / National 911 Program' },
  { country: 'United Kingdom', department: 'Unified Emergency', departmentId: 'police', emergencyPhoneNumber: '999 / 112', regionState: 'National', sourceOfInformation: 'UK Government Emergency Services' },
  { country: 'European Union', department: 'Unified Emergency', departmentId: 'police', emergencyPhoneNumber: '112', regionState: 'EU-wide', sourceOfInformation: 'European Commission 112 Portal' },
];

export async function seedDatabaseIfEmpty() {
  for (const dept of DEPARTMENTS_SEED) {
    await Department.updateOne(
      { departmentId: dept.departmentId },
      { $setOnInsert: dept },
      { upsert: true }
    );

    for (const team of dept.teams || []) {
      await RescueTeam.updateOne(
        { teamId: team.id },
        {
          $setOnInsert: {
            teamId: team.id,
            name: team.name,
            departmentId: dept.departmentId,
            members: team.members || 4,
            vehicle: team.vehicle || 'Response Vehicle',
            officer: team.officer || 'Lead Officer',
            phone: dept.contactInformation?.hotline || '112',
            status: team.status || 'Available',
            distanceKm: team.distanceKm || 2.0,
          },
        },
        { upsert: true }
      );
    }
  }

  for (const num of EMERGENCY_NUMBERS_SEED) {
    await EmergencyNumber.updateOne(
      {
        country: num.country,
        department: num.department,
        regionState: num.regionState,
      },
      { $setOnInsert: num },
      { upsert: true }
    );
  }

  // Seed Demo User & Admin Account (for project demonstration only)
  const demoUserHash = await bcrypt.hash('DemoUser@123', 10);
  await User.updateOne(
    { email: 'citizen@rescueai.demo' },
    {
      $setOnInsert: {
        fullName: 'Sourhik Chatterjee',
        phoneNumber: '+91 98301 23456',
        email: 'citizen@rescueai.demo',
        passwordHash: demoUserHash,
        role: 'user',
        country: 'India',
        state: 'West Bengal',
        city: 'Kolkata',
        areaLocality: 'Uttarpara, GT Road',
        bloodGroup: 'O+',
        emergencyContact: '+91 98300 98765 (Father)',
      },
    },
    { upsert: true }
  );

  const demoAdminHash = await bcrypt.hash('Admin@123', 10);
  await User.updateOne(
    { email: 'admin@rescueai.demo' },
    {
      $setOnInsert: {
        fullName: 'System Administrator',
        phoneNumber: '+91 98000 00001',
        email: 'admin@rescueai.demo',
        passwordHash: demoAdminHash,
        role: 'admin',
        country: 'India',
        state: 'West Bengal',
        city: 'Kolkata',
        areaLocality: 'Central Command HQ',
      },
    },
    { upsert: true }
  );

  // Seed 13 Demo Department Operators
  const demoOpHash = await bcrypt.hash('Operator@123', 10);
  for (let i = 0; i < DEPARTMENTS_SEED.length; i++) {
    const dept = DEPARTMENTS_SEED[i];
    await DepartmentOperator.updateOne(
      { email: `${dept.departmentId}.operator@rescueai.demo` },
      {
        $setOnInsert: {
          operatorId: `OP-${dept.departmentId.toUpperCase()}-01`,
          operatorName: `${dept.departmentName} Duty Officer`,
          email: `${dept.departmentId}.operator@rescueai.demo`,
          departmentId: dept.departmentId,
          badgeNumber: `RA-OP-${String(i + 1).padStart(2, '0')}`,
          passwordHash: demoOpHash,
          role: 'operator',
        },
      },
      { upsert: true }
    );
  }

  console.log(`✅ Seeded ${DEPARTMENTS_SEED.length} departments, operators, teams, demo users & ${EMERGENCY_NUMBERS_SEED.length} emergency numbers`);
}
