import bcrypt from 'bcryptjs';
import { DEPARTMENTS_SEED } from '../seed/seedData.js';

const hashSync = (plain) => bcrypt.hashSync(plain, 10);

const DEMO_USER_PASS_HASH = hashSync('DemoUser@123');
const DEMO_OP_PASS_HASH = hashSync('Operator@123');
const DEMO_ADMIN_PASS_HASH = hashSync('Admin@123');

const buildOperators = () =>
  DEPARTMENTS_SEED.map((dept, idx) => ({
    _id: `demo-op-${dept.departmentId}`,
    operatorId: `OP-${dept.departmentId.toUpperCase()}-01`,
    operatorName: `${dept.departmentName} Duty Officer`,
    email: `${dept.departmentId}.operator@rescueai.demo`,
    departmentId: dept.departmentId,
    badgeNumber: `RA-OP-${String(idx + 1).padStart(2, '0')}`,
    passwordHash: DEMO_OP_PASS_HASH,
    role: 'operator',
    isActive: true,
    createdAt: new Date().toISOString(),
  }));

const buildTeams = () =>
  DEPARTMENTS_SEED.flatMap((dept) =>
    (dept.teams || []).map((t) => ({
      _id: `demo-team-${t.id}`,
      teamId: t.id,
      name: t.name,
      departmentId: dept.departmentId,
      members: t.members || 4,
      vehicle: t.vehicle || 'Emergency Vehicle',
      officer: t.officer || 'Lead Officer',
      phone: dept.contactInformation?.hotline || '112',
      status: t.status || 'Available',
      distanceKm: t.distanceKm || 2.0,
    }))
  );

export const demoStore = {
  users: [
    {
      _id: 'demo-user-001',
      fullName: 'Sourhik Chatterjee',
      phoneNumber: '+91 98301 23456',
      email: 'citizen@rescueai.demo',
      passwordHash: DEMO_USER_PASS_HASH,
      role: 'user',
      isActive: true,
      country: 'India',
      state: 'West Bengal',
      city: 'Kolkata',
      areaLocality: 'Uttarpara, GT Road',
      gpsLatitude: 22.667,
      gpsLongitude: 88.3411,
      bloodGroup: 'O+',
      allergies: 'None reported',
      medicalConditions: 'None reported',
      medicalNotes: 'Demo citizen account for Rescue AI final-year project.',
      emergencyContact: '+91 98300 98765 (Father)',
      emergencyContacts: [
        {
          id: 'cnt-default-1',
          name: 'Subrata Chatterjee',
          phone: '+91 98300 98765',
          relationship: 'Father',
          isPrimary: true,
        },
        {
          id: 'cnt-default-2',
          name: 'Unified Helpline',
          phone: '112',
          relationship: 'Emergency Line',
          isPrimary: false,
        },
      ],
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
    {
      _id: 'demo-admin-001',
      fullName: 'System Administrator',
      phoneNumber: '+91 98000 00001',
      email: 'admin@rescueai.demo',
      passwordHash: DEMO_ADMIN_PASS_HASH,
      role: 'admin',
      isActive: true,
      country: 'India',
      state: 'West Bengal',
      city: 'Kolkata',
      areaLocality: 'Central Command HQ',
      bloodGroup: 'A+',
      createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    },
  ],
  operators: buildOperators(),
  teams: buildTeams(),
  incidents: [
    {
      _id: 'demo-inc-184',
      emergencyId: 'RA-2026-000184',
      userId: 'demo-user-001',
      userName: 'Sourhik Chatterjee',
      userEmail: 'citizen@rescueai.demo',
      phoneNumber: '+91 98301 23456',
      emergencyType: 'Building / Structural Fire',
      backendEmergencyType: 'FIRE',
      emergencyDescription:
        'Sample Demo Incident: Smoke detected on the second floor of a commercial building with injured occupant.',
      gpsLatitude: 22.667,
      gpsLongitude: 88.3411,
      latitude: 22.667,
      longitude: 88.3411,
      locationAddress: 'Grand Trunk Road, Uttarpara, Hooghly, West Bengal',
      address: {
        country: 'India',
        state: 'West Bengal',
        city: 'Kolkata',
        area: 'Uttarpara, GT Road',
        landmark: 'Near Riverfront Market',
      },
      selectedDepartment: 'fire',
      departments: ['FIRE', 'AMBULANCE', 'POLICE'],
      medicalSupportRequired: true,
      additionalDepartmentSupport: ['ambulance', 'police'],
      priority: 'Critical',
      reportStatus: 'DISPATCHED',
      status: 'DISPATCHED',
      assignedTeam: {
        id: 'FIRE-02',
        name: 'Ladder Squad Alpha',
        vehicle: '54m Hydraulic Platform',
        officer: 'Lead Firefighter A. Bose',
        phone: '+91 98311 00223',
      },
      departmentStatuses: {
        fire: { status: 'DISPATCHED', unit: 'Ladder Squad Alpha' },
        ambulance: { status: 'DISPATCHED', unit: 'ALS Critical Unit 10' },
        police: { status: 'ACCEPTED', unit: 'Patrol Alpha 1' },
      },
      isSimulatedDemo: true,
      timeline: [
        {
          status: 'SOS_RECEIVED',
          time: '10:15 AM',
          deptId: 'fire',
          note: '[DEMO SAMPLE] Emergency report submitted with GPS location.',
        },
        {
          status: 'ACCEPTED',
          time: '10:16 AM',
          deptId: 'fire',
          note: '[DEMO SAMPLE] Fire Service & Ambulance co-alerted under single Incident ID.',
        },
        {
          status: 'DISPATCHED',
          time: '10:18 AM',
          deptId: 'fire',
          note: '[DEMO SAMPLE] Ladder Squad Alpha dispatched.',
        },
      ],
      createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    },
    {
      _id: 'demo-inc-185',
      emergencyId: 'RA-2026-000185',
      userId: 'demo-user-002',
      userName: 'Ananya Mukherjee',
      userEmail: 'ananya.demo@rescueai.demo',
      phoneNumber: '+91 98745 67890',
      emergencyType: 'Road Accident & Vehicle Fire',
      backendEmergencyType: 'ACCIDENT',
      emergencyDescription:
        'Sample Demo Incident: Highway collision involving burning vehicle and injured passengers.',
      gpsLatitude: 22.5867,
      gpsLongitude: 88.4178,
      latitude: 22.5867,
      longitude: 88.4178,
      locationAddress: 'Salt Lake Sector 5, Kolkata, West Bengal',
      address: {
        country: 'India',
        state: 'West Bengal',
        city: 'Kolkata',
        area: 'Salt Lake Sector 5',
        landmark: 'Near Technopolis',
      },
      selectedDepartment: 'ambulance',
      departments: ['AMBULANCE', 'FIRE', 'POLICE'],
      medicalSupportRequired: true,
      additionalDepartmentSupport: ['fire', 'traffic'],
      priority: 'Critical',
      reportStatus: 'SOS_RECEIVED',
      status: 'SOS_RECEIVED',
      assignedTeam: null,
      departmentStatuses: {
        ambulance: { status: 'SOS_RECEIVED', unit: 'Pending Assignment' },
        fire: { status: 'SOS_RECEIVED', unit: 'Pending Assignment' },
        traffic: { status: 'SOS_RECEIVED', unit: 'Pending Assignment' },
      },
      isSimulatedDemo: true,
      timeline: [
        {
          status: 'SOS_RECEIVED',
          time: '10:25 AM',
          deptId: 'ambulance',
          note: '[DEMO SAMPLE] Multi-agency highway incident created (Ambulance + Fire + Traffic).',
        },
      ],
      createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    },
  ],
  updates: [
    {
      _id: 'demo-upd-1',
      emergencyId: 'RA-2026-000184',
      status: 'DISPATCHED',
      departmentId: 'fire',
      actorName: 'Fire Service Duty Officer',
      actorRole: 'operator',
      note: 'Ladder Squad Alpha dispatched to scene.',
      createdAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    },
  ],
  notifications: [
    {
      _id: 'demo-notif-1',
      notificationId: 'NOTIF-DEMO-001',
      type: 'NEW_EMERGENCY',
      title: 'Demo Multi-Agency Incident RA-2026-000185',
      message: 'Sample highway accident requiring Ambulance, Fire Service, and Traffic Emergency.',
      emergencyId: 'RA-2026-000185',
      targetRole: 'all',
      targetDepartments: ['ambulance', 'fire', 'traffic'],
      readBy: [],
      createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    },
  ],
};
