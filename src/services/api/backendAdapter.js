import { BACKEND_ENUMS, API_CONFIG } from './config';

/**
 * Maps frontend 13 citizen departments to the backend's 3 core enum departments:
 * ["POLICE", "FIRE", "AMBULANCE"]
 */
export const mapDepartmentToBackend = (frontendDeptId) => {
  if (!frontendDeptId) return 'POLICE';
  const id = frontendDeptId.toLowerCase().trim();

  switch (id) {
    case 'police':
    case 'traffic':
    case 'women':
    case 'child':
      return 'POLICE';

    case 'fire':
    case 'disaster':
    case 'electricity':
    case 'gas':
      return 'FIRE';

    case 'ambulance':
    case 'medical':
    case 'senior':
    case 'animal':
    case 'volunteer':
    default:
      return 'AMBULANCE';
  }
};

export const mapDepartmentsToBackend = (primaryDeptId, additionalDeptIds = []) => {
  const backendDepts = new Set();

  if (primaryDeptId) {
    backendDepts.add(mapDepartmentToBackend(primaryDeptId));
  } else {
    backendDepts.add('FIRE');
  }

  if (Array.isArray(additionalDeptIds)) {
    additionalDeptIds.forEach((deptId) => {
      backendDepts.add(mapDepartmentToBackend(deptId));
    });
  }

  return Array.from(backendDepts);
};

export const mapEmergencyTypeToBackend = (frontendType, deptId = '') => {
  if (!frontendType) return 'OTHER';
  const t = frontendType.toUpperCase().trim();
  const d = deptId.toLowerCase();

  if (BACKEND_ENUMS.EMERGENCY_TYPES.includes(t)) {
    return t;
  }

  if (
    t.includes('FIRE') ||
    t.includes('SMOKE') ||
    t.includes('BLAZE') ||
    t.includes('EXPLOSION') ||
    t.includes('GAS') ||
    t.includes('LPG') ||
    t.includes('POWER LINE') ||
    t.includes('TRANSFORMER') ||
    d === 'fire' ||
    d === 'gas' ||
    d === 'electricity'
  ) {
    return 'FIRE';
  }

  if (
    t.includes('MEDICAL') ||
    t.includes('INJURY') ||
    t.includes('HEART') ||
    t.includes('CARDIAC') ||
    t.includes('UNCONSCIOUS') ||
    t.includes('DOCTOR') ||
    t.includes('PATIENT') ||
    t.includes('BLOOD') ||
    t.includes('PREGNANCY') ||
    t.includes('FALL') ||
    t.includes('ANIMAL') ||
    d === 'ambulance' ||
    d === 'medical' ||
    d === 'senior' ||
    d === 'animal'
  ) {
    return 'MEDICAL';
  }

  if (
    t.includes('ACCIDENT') ||
    t.includes('CRASH') ||
    t.includes('COLLISION') ||
    t.includes('VEHICLE BREAKDOWN') ||
    t.includes('ROAD BLOCK') ||
    d === 'traffic'
  ) {
    return 'ACCIDENT';
  }

  if (
    t.includes('CRIME') ||
    t.includes('THEFT') ||
    t.includes('ASSAULT') ||
    t.includes('MISSING') ||
    t.includes('HARASSMENT') ||
    t.includes('DOMESTIC') ||
    t.includes('STALKING') ||
    t.includes('THREAT') ||
    t.includes('UNSAFE') ||
    t.includes('ABUSE') ||
    t.includes('SUSPICIOUS') ||
    d === 'police' ||
    d === 'women' ||
    d === 'child'
  ) {
    return 'CRIME';
  }

  return 'OTHER';
};

/**
 * Prepares the full EmergencyReport payload compatible with both /api/emergency-reports and /sos
 */
export const formatCreateSOSPayload = (frontendData) => {
  const primaryDept = frontendData.primaryDepartment || 'fire';
  const additionalDepts = frontendData.additionalDepartments || [];

  const backendDepartments = mapDepartmentsToBackend(primaryDept, additionalDepts);
  const backendEmergencyType = mapEmergencyTypeToBackend(frontendData.emergencyType, primaryDept);

  const latitude = Number(frontendData.latitude);
  const longitude = Number(frontendData.longitude);

  if (
    frontendData.latitude === null ||
    frontendData.latitude === undefined ||
    Number.isNaN(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    throw new Error('Valid GPS latitude (-90 to 90) is required before dispatching.');
  }

  if (
    frontendData.longitude === null ||
    frontendData.longitude === undefined ||
    Number.isNaN(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error('Valid GPS longitude (-180 to 180) is required before dispatching.');
  }

  const medicalSupportRequired =
    typeof frontendData.medicalSupportRequired === 'boolean'
      ? frontendData.medicalSupportRequired
      : ['medical', 'ambulance'].includes(primaryDept.toLowerCase()) ||
      additionalDepts.some((d) => ['medical', 'ambulance'].includes(d.toLowerCase()));

  const payload = {
    emergencyType: frontendData.emergencyType || backendEmergencyType,
    backendEmergencyType,
    emergencyDescription: frontendData.description || 'Emergency assistance requested via Rescue AI.',
    gpsLatitude: latitude,
    gpsLongitude: longitude,
    latitude,
    longitude,
    locationAccuracy: frontendData.locationAccuracy || null,
    locationAddress: frontendData.locationAddress || '',
    address: {
      country: frontendData.country || '',
      state: frontendData.state || '',
      city: frontendData.city || '',
      area: frontendData.area || '',
      landmark: frontendData.landmark || '',
    },
    selectedDepartment: primaryDept.toLowerCase(),
    primaryDepartment: primaryDept.toLowerCase(),
    departments: backendDepartments,
    additionalDepartmentSupport: additionalDepts,
    medicalSupportRequired,
    priority: frontendData.priority || (frontendData.isSOS ? 'SOS' : 'Normal'),
    userName: frontendData.userName || frontendData.name || 'Citizen Caller',
    userEmail: frontendData.userEmail || frontendData.email || '',
    phoneNumber: frontendData.userPhone || frontendData.phone || '',
  };

  if (frontendData.userId) {
    payload.userId = String(frontendData.userId);
  } else if (frontendData.userName || frontendData.userPhone) {
    payload.userId = `${frontendData.userName || 'Citizen'}_${(frontendData.userPhone || '').replace(/[^0-9]/g, '').slice(-4) || 'SOS'
      }`;
  }

  return payload;
};

/**
 * Normalizes a backend EmergencyReport / SOS document into the frontend Emergency model.
 */
export const normalizeSOSFromBackend = (backendDoc, localMetadata = {}) => {
  if (!backendDoc) return null;

  const mongoId = backendDoc._id || backendDoc.id;
  const shortId =
    backendDoc.emergencyId ||
    localMetadata.emergencyId ||
    (mongoId ? `RA-2026-${String(mongoId).slice(-6).toUpperCase()}` : 'RA-2026-UNKNOWN');

  const backendDepts = Array.isArray(backendDoc.departments) ? backendDoc.departments : ['FIRE'];

  let primaryDept =
    localMetadata.primaryDepartment ||
    backendDoc.selectedDepartment ||
    backendDepts[0]?.toLowerCase() ||
    'fire';

  let additionalDepts =
    localMetadata.additionalDepartments ||
    backendDoc.additionalDepartmentSupport ||
    [];

  if (!localMetadata.primaryDepartment && !backendDoc.selectedDepartment) {
    if (backendDepts[0] === 'POLICE') primaryDept = 'police';
    else if (backendDepts[0] === 'FIRE') primaryDept = 'fire';
    else if (backendDepts[0] === 'AMBULANCE') primaryDept = 'ambulance';

    additionalDepts = backendDepts.slice(1).map((d) => {
      if (d === 'POLICE') return 'police';
      if (d === 'FIRE') return 'fire';
      return 'ambulance';
    });
  }

  const attachments = (backendDoc.attachments || []).map((att, idx) => {
    let url = att.url || '';
    if (url.startsWith('/uploads')) {
      url = `${API_CONFIG.BASE_URL}${url}`;
    }
    return {
      id: `att-${idx}-${Date.now()}`,
      url,
      type: att.type || 'image',
      name: att.originalName || `Attachment_${idx + 1}`,
    };
  });

  const createdAt = backendDoc.createdAt ? new Date(backendDoc.createdAt) : new Date();
  const status = backendDoc.reportStatus || backendDoc.status || 'SOS_RECEIVED';

  const lat = Number(backendDoc.gpsLatitude ?? backendDoc.latitude);
  const lng = Number(backendDoc.gpsLongitude ?? backendDoc.longitude);

  const timeline =
    Array.isArray(backendDoc.timeline) && backendDoc.timeline.length > 0
      ? backendDoc.timeline
      : localMetadata.timeline || [
        {
          status: 'SOS_RECEIVED',
          time: createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          note: '🚨 SOS received by backend emergency dispatcher with confirmed GPS coordinates.',
        },
      ];

  return {
    _id: mongoId,
    emergencyId: shortId,
    backendId: mongoId,
    userId: backendDoc.userId || localMetadata.userId || '',
    userEmail: backendDoc.userEmail || localMetadata.userEmail || '',
    sosDate:
      backendDoc.sosDate ||
      createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    sosTime:
      backendDoc.sosTime ||
      createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    priority: backendDoc.priority || localMetadata.priority || 'SOS',
    primaryDepartment: primaryDept,
    additionalDepartments: additionalDepts,
    medicalSupportRequired: Boolean(backendDoc.medicalSupportRequired),
    emergencyType: backendDoc.emergencyType || localMetadata.emergencyType || 'General Emergency',
    description:
      backendDoc.emergencyDescription ||
      localMetadata.description ||
      `Emergency alert (${backendDoc.emergencyType}) received via Rescue AI.`,
    user: localMetadata.user || {
      name: backendDoc.userName || backendDoc.userId || 'Citizen Caller',
      email: backendDoc.userEmail || '',
      phone: backendDoc.phoneNumber || 'Not Provided',
      bloodGroup: 'Not Specified',
      emergencyContact: 'Not Specified',
    },
    address: backendDoc.address?.area
      ? backendDoc.address
      : localMetadata.address || {
        country: backendDoc.address?.country || '',
        state: backendDoc.address?.state || '',
        city: backendDoc.address?.city || '',
        area: backendDoc.locationAddress || `Lat ${lat.toFixed(4)}, Lng ${lng.toFixed(4)}`,
        landmark: '',
      },
    location: {
      latitude: lat,
      longitude: lng,
      address:
        backendDoc.locationAddress ||
        localMetadata.locationAddress ||
        `Coordinates [${lat.toFixed(4)}, ${lng.toFixed(4)}]`,
    },
    status,
    media: attachments.length > 0 ? attachments : localMetadata.media || [],
    attachments: backendDoc.attachments || [],
    emergencyTime: createdAt.toISOString(),
    assignedTeam: backendDoc.assignedTeam || localMetadata.assignedTeam || null,
    timeline,
    coordinationStatus:
      backendDoc.coordinationStatus ||
      backendDoc.departmentStatuses ||
      localMetadata.coordinationStatus ||
      {},
    arrivalConfirmation: backendDoc.arrivalConfirmation || localMetadata.arrivalConfirmation || {
      staffArrived: false,
      staffArrivedAt: null,
      staffArrivedBy: '',
      userArrived: false,
      userArrivedAt: null,
      userArrivedBy: '',
      completedAt: null,
    },
    feedback: backendDoc.feedback || localMetadata.feedback || {
      rescueTeamRating: null,
      websiteRating: null,
      comment: '',
      submittedAt: null,
      submittedBy: '',
    },
    createdAt: backendDoc.createdAt,
    updatedAt: backendDoc.updatedAt,
  };
};