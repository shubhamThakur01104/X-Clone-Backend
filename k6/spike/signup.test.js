import http from 'k6/http';

import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 0 }, // 0 users
    { duration: '5s', target: 500 }, // achanak 500 users
    { duration: '10s', target: 500 }, // 500 pe raho
    { duration: '5s', target: 0 }, // wapas 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% requests 500ms se fast honi chahiye
  },
};

export default function () {
  const BASE_URL = 'http://localhost:5000/api/v1/auth/signup';

  const index = ((__ITER * 50 + __VU) % 1500) + 1;
  const payload = JSON.stringify({
    fullName: { firstName: `Test${index}`, lastName: `User` },
    email: `test${index}@gmail.com`,
    userName: `testuser${index}`,
    age: 20,
    contactNo: `98765${String(index).padStart(5, '0')}`,
    bio: `This is for testing ${index}`,
    password: 'Test@1234',
  });

  const params = {
    headers: { 'Content-Type': 'application/json' },
  };

  const res = http.post(BASE_URL, payload, params);

  check(res, {
    'is Status 200': (r) => r.status === 200,
    'is Status 409 (User already exist)': (r) => r.status === 409,
    'is status 429 (Rate Limited)': (r) => r.status === 429,
  });

  sleep(3);
}
