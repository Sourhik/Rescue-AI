import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import {
  parseCoordinatePair,
  normalizeTravelMode,
  parseRadiusMeters,
} from '../src/middleware/validate.js';
import { decodePolyline, haversineDistanceKm, googleMapsService } from '../src/services/googleMapsService.js';
import { env } from '../src/config/env.js';

const startTestServer = async () => {
  const app = createApp(null);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
};

test('Validation helpers reject invalid coordinates and normalize travel modes', () => {
  assert.equal(parseCoordinatePair(undefined, 88.36).valid, false);
  assert.equal(parseCoordinatePair(95, 88.36).valid, false);
  assert.equal(parseCoordinatePair(22.57, -190).valid, false);
  assert.equal(parseCoordinatePair(0, 0).valid, false);

  const ok = parseCoordinatePair('22.5726', '88.3639');
  assert.equal(ok.valid, true);
  assert.equal(ok.lat, 22.5726);
  assert.equal(ok.lng, 88.3639);

  assert.equal(normalizeTravelMode('driving'), 'DRIVE');
  assert.equal(normalizeTravelMode('WALKING'), 'WALK');
  assert.equal(normalizeTravelMode('invalid'), 'DRIVE');

  assert.equal(parseRadiusMeters('200', 5000), 5000);
  assert.equal(parseRadiusMeters('8000', 5000), 8000);
});

test('Polyline decoder and Haversine helper compute accurate values', () => {
  // Standard Google polyline sample "_p~iF~ps|U_ulLnnqC_mqNvxq`@"
  const pts = decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@');
  assert.equal(pts.length, 3);
  assert.ok(Math.abs(pts[0].lat - 38.5) < 0.001);
  assert.ok(Math.abs(pts[0].lng - -120.2) < 0.001);

  const dist = haversineDistanceKm(22.5726, 88.3639, 22.5855, 88.3567);
  assert.ok(dist > 1.0 && dist < 2.5);
});

test('REST API endpoints respond cleanly with validation and department data', async () => {
  const srv = await startTestServer();
  try {
    // 1. Health Check
    const healthRes = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, 'ok');
    assert.ok(Array.isArray(healthJson.googleMaps.apis));

    // 2. Departments List (13 departments)
    const deptRes = await fetch(`${srv.baseUrl}/api/departments`);
    assert.equal(deptRes.status, 200);
    const deptJson = await deptRes.json();
    assert.equal(deptJson.success, true);
    assert.equal(deptJson.count, 13);

    // 3. Single Department & 404
    const fireRes = await fetch(`${srv.baseUrl}/api/departments/fire`);
    assert.equal(fireRes.status, 200);
    const notFoundRes = await fetch(`${srv.baseUrl}/api/departments/nonexistent`);
    assert.equal(notFoundRes.status, 404);

    // 4. Official Emergency Numbers
    const numRes = await fetch(`${srv.baseUrl}/api/emergency-numbers?country=India`);
    assert.equal(numRes.status, 200);
    const numJson = await numRes.json();
    assert.equal(numJson.success, true);
    assert.ok(numJson.count >= 10);

    // 5. Coordinate validation on /api/location and /api/emergency-services/nearby
    const badLoc = await fetch(`${srv.baseUrl}/api/location?lat=200&lng=88`);
    assert.equal(badLoc.status, 400);

    const badType = await fetch(
      `${srv.baseUrl}/api/emergency-services/nearby?lat=22.5726&lng=88.3639&type=supermarket`
    );
    assert.equal(badType.status, 400);

    const badRoute = await fetch(`${srv.baseUrl}/api/emergency-services/route?originLat=22.57&originLng=88.36`);
    assert.equal(badRoute.status, 400);

    // 6. When server API key is not configured and network fallback is unavailable, return 503 instead of fake hospitals
    if (!env.googleMapsServerApiKey) {
      const noKeyRes = await fetch(
        `${srv.baseUrl}/api/emergency-services/nearby?lat=22.5726&lng=88.3639&type=hospital`
      );
      assert.ok([200, 503].includes(noKeyRes.status));
      const noKeyJson = await noKeyRes.json();
      if (noKeyRes.status === 503) {
        assert.equal(noKeyJson.details?.code, 'GOOGLE_MAPS_API_KEY_MISSING');
      } else {
        assert.equal(noKeyJson.provider, 'openstreetmap-fallback');
      }
    }
  } finally {
    await srv.close();
  }
});

test('Google Places (New) + Routes Matrix + Route integration sorts by real road distance', async () => {
  const originalKey = env.googleMapsServerApiKey;
  const originalFetch = global.fetch;

  env.googleMapsServerApiKey = 'TEST_KEY_FOR_MOCKED_UNIT_TEST';

  global.fetch = async (url) => {
    if (String(url).includes('places:searchNearby')) {
      return new Response(
        JSON.stringify({
          places: [
            {
              id: 'place_far',
              displayName: { text: 'Far General Hospital' },
              formattedAddress: '10 Far Road',
              location: { latitude: 22.61, longitude: 88.4 },
              types: ['hospital'],
              nationalPhoneNumber: '033-1111-2222',
            },
            {
              id: 'place_near',
              displayName: { text: 'Near Trauma Hospital' },
              formattedAddress: '5 Near Street',
              location: { latitude: 22.58, longitude: 88.37 },
              types: ['hospital'],
              nationalPhoneNumber: '033-3333-4444',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (String(url).includes('computeRouteMatrix')) {
      return new Response(
        JSON.stringify([
          { originIndex: 0, destinationIndex: 0, distanceMeters: 6200, duration: '900s', condition: 'ROUTE_EXISTS' },
          { originIndex: 0, destinationIndex: 1, distanceMeters: 1450, duration: '240s', condition: 'ROUTE_EXISTS' },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (String(url).includes('computeRoutes')) {
      return new Response(
        JSON.stringify({
          routes: [
            {
              distanceMeters: 1450,
              duration: '240s',
              polyline: { encodedPolyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@' },
              legs: [{ steps: [] }],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ error: { message: 'Unexpected URL' } }), { status: 404 });
  };

  try {
    const nearby = await googleMapsService.findNearbyEmergencyServices({
      lat: 22.5726,
      lng: 88.3639,
      type: 'hospital',
      radius: 5000,
      travelMode: 'DRIVE',
    });

    assert.equal(nearby.services.length, 2);
    assert.equal(nearby.routeCalculated, true);
    // Nearest by road distance (1450m) must be sorted first!
    assert.equal(nearby.services[0].name, 'Near Trauma Hospital');
    assert.equal(nearby.services[0].roadDistanceMeters, 1450);
    assert.equal(nearby.services[0].durationText, '4 min');
    assert.ok(nearby.services[0].navigationUrl.includes('google.com/maps/dir'));

    const route = await googleMapsService.computeRoute({
      originLat: 22.5726,
      originLng: 88.3639,
      destLat: 22.58,
      destLng: 88.37,
      travelMode: 'DRIVE',
    });

    assert.equal(route.distanceMeters, 1450);
    assert.equal(route.durationText, '4 min');
    assert.equal(route.path.length, 3);
  } finally {
    env.googleMapsServerApiKey = originalKey;
    global.fetch = originalFetch;
  }
});

test('Auth (JWT/bcrypt), Multi-agency Incident, Operator Reject/Accept, AI Triage & Admin RBAC', async () => {
  const srv = await startTestServer();
  try {
    // 1. Register new citizen user
    const uniqueEmail = `test_${Date.now()}@rescueai.demo`;
    const regRes = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Citizen',
        phoneNumber: `+9199${String(Date.now()).slice(-8)}`,
        email: uniqueEmail,
        password: 'Password@123',
        country: 'India',
        state: 'West Bengal',
        city: 'Kolkata',
        area: 'Salt Lake',
      }),
    });
    assert.equal(regRes.status, 201);
    const regJson = await regRes.json();
    assert.ok(regJson.token);
    assert.equal(regJson.user.role, 'user');

    // 2. Citizen cannot access /api/admin/overview (403)
    const unauthAdmin = await fetch(`${srv.baseUrl}/api/admin/overview`);
    assert.equal(unauthAdmin.status, 401);
    const forbiddenAdmin = await fetch(`${srv.baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${regJson.token}` },
    });
    assert.equal(forbiddenAdmin.status, 403);

    // 3. Admin login & access /api/admin/overview (200)
    const adminLoginRes = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'admin@rescueai.demo', password: 'Admin@123' }),
    });
    assert.equal(adminLoginRes.status, 200);
    const adminLogin = await adminLoginRes.json();
    assert.equal(adminLogin.user.role, 'admin');

    const adminOvRes = await fetch(`${srv.baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${adminLogin.token}` },
    });
    assert.equal(adminOvRes.status, 200);
    const adminOv = await adminOvRes.json();
    assert.equal(adminOv.data.totals.departments, 13);

    // 4. Operator login
    const opRes = await fetch(`${srv.baseUrl}/api/auth/operator-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        departmentId: 'fire',
        email: 'fire.operator@rescueai.demo',
        password: 'Operator@123',
      }),
    });
    assert.equal(opRes.status, 200);
    const opJson = await opRes.json();
    assert.equal(opJson.operator.role, 'operator');

    // 5. AI Text Triage (multi-agency scenario)
    const aiRes = await fetch(`${srv.baseUrl}/api/ai/analyze-text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Smoke is coming from the third floor and someone is injured.',
        hasLocation: false,
      }),
    });
    assert.equal(aiRes.status, 200);
    const aiJson = await aiRes.json();
    assert.equal(aiJson.data.priority, 'Critical');
    assert.ok(aiJson.data.recommendedDepartments.includes('fire'));
    assert.ok(aiJson.data.recommendedDepartments.includes('ambulance'));
    assert.ok(aiJson.data.locationRequiredPrompt);

    // 6. Multi-agency incident creation, status update, reject validation & notifications
    const incRes = await fetch(`${srv.baseUrl}/api/emergency-reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${regJson.token}`,
      },
      body: JSON.stringify({
        emergencyType: 'Highway Collision & Fire',
        emergencyDescription: 'Car burning and injured driver',
        gpsLatitude: 22.5726,
        gpsLongitude: 88.3639,
        selectedDepartment: 'ambulance',
        additionalDepartmentSupport: ['fire', 'traffic'],
        medicalSupportRequired: true,
        priority: 'Critical',
      }),
    });
    assert.equal(incRes.status, 201);
    const incJson = await incRes.json();
    const emId = incJson.data.emergencyId;
    assert.ok(emId.startsWith('RA-'));

    // Reject without reason fails (400)
    const badReject = await fetch(`${srv.baseUrl}/api/emergency-reports/${emId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'REJECTED' }),
    });
    assert.equal(badReject.status, 400);

    // Accept & check notifications
    const acceptRes = await fetch(`${srv.baseUrl}/api/emergency-reports/${emId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${opJson.token}`,
      },
      body: JSON.stringify({ status: 'ACCEPTED', deptId: 'fire', note: 'Fire unit accepted' }),
    });
    assert.equal(acceptRes.status, 200);

    const notifRes = await fetch(`${srv.baseUrl}/api/notifications`);
    assert.equal(notifRes.status, 200);
    const notifJson = await notifRes.json();
    assert.ok(notifJson.data.some((n) => n.emergencyId === emId));

    // 7. Admin incidents endpoint stores full client details (name, email, phone, date, time, department)
    const adminIncRes = await fetch(`${srv.baseUrl}/api/admin/incidents`, {
      headers: { Authorization: `Bearer ${adminLogin.token}` },
    });
    assert.equal(adminIncRes.status, 200);
    const adminIncJson = await adminIncRes.json();
    const recorded = adminIncJson.data.find((i) => i.emergencyId === emId);
    assert.ok(recorded);
    assert.equal(recorded.userName, 'Test Citizen');
    assert.equal(recorded.userEmail, uniqueEmail);
    assert.ok(recorded.phoneNumber);
    assert.ok(recorded.sosDate);
    assert.ok(recorded.sosTime);
    assert.equal(recorded.selectedDepartment, 'ambulance');
  } finally {
    await srv.close();
  }
});

test('Multi-route alternative ranking colors shortest light-green, middle yellow, longest bright-red & supports department_office', async () => {
  const originalKey = env.googleMapsServerApiKey;
  const originalFetch = global.fetch;

  env.googleMapsServerApiKey = 'TEST_KEY_FOR_MULTI_ROUTE_TEST';
  global.fetch = async (url) => {
    if (String(url).includes('computeRoutes')) {
      return new Response(
        JSON.stringify({
          routes: [
            {
              distanceMeters: 4200,
              duration: '660s',
              polyline: { encodedPolyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@' },
              legs: [{ steps: [] }],
            },
            {
              distanceMeters: 1800,
              duration: '240s',
              polyline: { encodedPolyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@' },
              legs: [{ steps: [] }],
            },
            {
              distanceMeters: 2900,
              duration: '420s',
              polyline: { encodedPolyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@' },
              legs: [{ steps: [] }],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (String(url).includes('places:searchNearby')) {
      return new Response(
        JSON.stringify({
          places: [
            {
              id: 'office_1',
              displayName: { text: 'Municipal Corporation & Electricity Office' },
              formattedAddress: '10 Civic Road',
              location: { latitude: 22.685, longitude: 88.29 },
              types: ['local_government_office'],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (String(url).includes('computeRouteMatrix')) {
      return new Response(
        JSON.stringify([
          { originIndex: 0, destinationIndex: 0, distanceMeters: 950, duration: '180s', condition: 'ROUTE_EXISTS' },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ error: { message: 'Unexpected URL' } }), { status: 404 });
  };

  try {
    const route = await googleMapsService.computeRoute({
      originLat: 22.6831,
      originLng: 88.2866,
      destLat: 22.701,
      destLng: 88.301,
      travelMode: 'DRIVE',
    });

    assert.equal(route.alternativeRoutes.length, 3);
    assert.equal(route.alternativeRoutes[0].rank, 'shortest');
    assert.equal(route.alternativeRoutes[0].color, '#4ADE80');
    assert.equal(route.alternativeRoutes[1].rank, 'middle');
    assert.equal(route.alternativeRoutes[1].color, '#FACC15');
    assert.equal(route.alternativeRoutes[2].rank, 'longest');
    assert.equal(route.alternativeRoutes[2].color, '#FF1E1E');

    const deptRes = await googleMapsService.findNearbyEmergencyServices({
      lat: 22.6831,
      lng: 88.2866,
      type: 'department_office',
      radius: 10000,
    });
    assert.equal(deptRes.services.length, 1);
    assert.equal(deptRes.counts.department_office, 1);
  } finally {
    env.googleMapsServerApiKey = originalKey;
    global.fetch = originalFetch;
  }
});

test('Dual arrival confirmation (User + Staff) completes SOS and saves Rescue Team + Website ratings', async () => {
  const srv = await startTestServer();
  try {
    // 0. Unauthenticated SOS creation is blocked (401)
    const unauthSos = await fetch(`${srv.baseUrl}/api/emergency-reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emergencyType: 'Medical Emergency',
        gpsLatitude: 22.6831,
        gpsLongitude: 88.2866,
        selectedDepartment: 'ambulance',
      }),
    });
    assert.equal(unauthSos.status, 401);

    const reg = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Sourhik Demo',
        phoneNumber: `+9198${String(Date.now()).slice(-8)}`,
        email: `arrive_${Date.now()}@rescueai.demo`,
        password: 'Password@123',
      }),
    });
    assert.equal(reg.status, 201);
    const citizenToken = (await reg.json()).token;

    const createRes = await fetch(`${srv.baseUrl}/api/emergency-reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${citizenToken}`,
      },
      body: JSON.stringify({
        emergencyType: 'Medical Emergency',
        emergencyDescription: 'Need urgent ambulance support',
        gpsLatitude: 22.6831,
        gpsLongitude: 88.2866,
        selectedDepartment: 'ambulance',
        userName: 'Sourhik Demo',
        phoneNumber: '+919830123456',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()).data;
    const emId = created.emergencyId;

    // 1. User clicks Arrived first -> userArrived=true, not yet RESOLVED
    const userArriveRes = await fetch(`${srv.baseUrl}/api/emergency-reports/${emId}/arrive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'user', deptId: 'ambulance', actorName: 'Sourhik Demo' }),
    });
    assert.equal(userArriveRes.status, 200);
    const userArriveJson = await userArriveRes.json();
    assert.equal(userArriveJson.bothConfirmed, false);
    assert.equal(userArriveJson.data.arrivalConfirmation.userArrived, true);
    assert.equal(userArriveJson.data.arrivalConfirmation.staffArrived, false);
    assert.notEqual(userArriveJson.data.reportStatus, 'RESOLVED');

    // 2. Staff clicks Arrived second -> bothConfirmed=true, SOS becomes RESOLVED
    const staffArriveRes = await fetch(`${srv.baseUrl}/api/emergency-reports/${emId}/arrive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'staff', deptId: 'ambulance', actorName: 'Ambulance Lead' }),
    });
    assert.equal(staffArriveRes.status, 200);
    const staffArriveJson = await staffArriveRes.json();
    assert.equal(staffArriveJson.bothConfirmed, true);
    assert.equal(staffArriveJson.data.arrivalConfirmation.userArrived, true);
    assert.equal(staffArriveJson.data.arrivalConfirmation.staffArrived, true);
    assert.equal(staffArriveJson.data.reportStatus, 'RESOLVED');

    // 3. Invalid rating (<1 or >5) fails validation (400)
    const badRatingRes = await fetch(`${srv.baseUrl}/api/emergency-reports/${emId}/rating`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rescueTeamRating: 6, websiteRating: 4 }),
    });
    assert.equal(badRatingRes.status, 400);

    // 4. Valid two-part star rating saves both Rescue Team and Website ratings
    const ratingRes = await fetch(`${srv.baseUrl}/api/emergency-reports/${emId}/rating`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rescueTeamRating: 5,
        websiteRating: 4,
        comment: 'Fast response and easy to track',
        submittedBy: 'Sourhik Demo',
      }),
    });
    assert.equal(ratingRes.status, 200);
    const ratingJson = await ratingRes.json();
    assert.equal(ratingJson.data.feedback.rescueTeamRating, 5);
    assert.equal(ratingJson.data.feedback.websiteRating, 4);
    assert.equal(ratingJson.data.feedback.comment, 'Fast response and easy to track');
    assert.ok(ratingJson.data.feedback.submittedAt);
  } finally {
    await srv.close();
  }
});

test('Logged-in citizen can only access and manage their own SOS status (User A vs User B isolation)', async () => {
  const srv = await startTestServer();
  try {
    const suffix = Date.now();
    const regA = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'User Alpha',
        phoneNumber: `+9191${String(suffix).slice(-8)}`,
        email: `alpha_${suffix}@rescueai.demo`,
        password: 'Password@123',
      }),
    });
    assert.equal(regA.status, 201);
    const tokenA = (await regA.json()).token;

    const regB = await fetch(`${srv.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'User Beta',
        phoneNumber: `+9192${String(suffix).slice(-8)}`,
        email: `beta_${suffix}@rescueai.demo`,
        password: 'Password@123',
      }),
    });
    assert.equal(regB.status, 201);
    const tokenB = (await regB.json()).token;

    // User A creates an SOS
    const createA = await fetch(`${srv.baseUrl}/api/emergency-reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        emergencyType: 'SOS Distress Signal',
        emergencyDescription: 'Private SOS by Alpha',
        gpsLatitude: 22.6831,
        gpsLongitude: 88.2866,
        selectedDepartment: 'police',
      }),
    });
    assert.equal(createA.status, 201);
    const emIdA = (await createA.json()).data.emergencyId;

    // User A sees their own SOS
    const listA = await fetch(`${srv.baseUrl}/api/emergency-reports`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(listA.status, 200);
    const dataA = (await listA.json()).data;
    assert.ok(dataA.some((item) => item.emergencyId === emIdA));

    // User B list must NOT contain User A's SOS
    const listB = await fetch(`${srv.baseUrl}/api/emergency-reports`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(listB.status, 200);
    const dataB = (await listB.json()).data;
    assert.equal(dataB.some((item) => item.emergencyId === emIdA), false);

    // User B cannot view User A's SOS directly (403) or press Arrived on it (403)
    const getB = await fetch(`${srv.baseUrl}/api/emergency-reports/${emIdA}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(getB.status, 403);

    const arriveB = await fetch(`${srv.baseUrl}/api/emergency-reports/${emIdA}/arrive`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenB}`,
      },
      body: JSON.stringify({ role: 'user' }),
    });
    assert.equal(arriveB.status, 403);
  } finally {
    await srv.close();
  }
});
