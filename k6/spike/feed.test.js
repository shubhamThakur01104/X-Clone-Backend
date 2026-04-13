import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const rateLimitCounter = new Counter('rate_limited_requests');

export const options = {
  stages: [
    { duration: '1m', target: 100 }, // Smooth ramp-up
    { duration: '2m', target: 500 }, // Push to peak
    { duration: '5m', target: 500 }, // Sustain to find memory leaks/resource exhaustion
    { duration: '1m', target: 0 }, // Cool down
  ],
  setupTimeout: '10m',
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'], // Fail test if >1% of network requests fail
  },
};

export function setup() {
  const tokens = [];
  const BASE_URL = 'http://localhost:5000/api/v1/auth/login';

  for (let i = 1; i <= 500; i++) {
    const payload = JSON.stringify({
      email: `test${i}@gmail.com`,
      password: 'Test@1234',
    });

    const res = http.post(BASE_URL, payload, {
      headers: { 'Content-Type': 'application/json' },
    });

    if (res.status === 200) {
      const body = JSON.parse(res.body);
      if (body.data && body.data.accessToken) {
        tokens.push(body.data.accessToken);
      }
    }
  }

  if (tokens.length === 0) {
    throw new Error('Setup failed: No tokens generated. Check your Auth API.');
  }

  return tokens;
}

export default function (tokens) {
  const BASE_URL = 'http://localhost:5000/api/v1/post/';

  // Ensure we don't crash if tokens array is smaller than expected
  const token = tokens[__VU % tokens.length];

  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };

  const res = http.get(BASE_URL, params);

  // This ensures a 200 status doesn't count as a "failed" 429 check.
  check(res, {
    'is Status 200': (r) => r.status === 200,
  });

  if (res.status === 429) {
    rateLimitCounter.add(1);
    check(res, { 'is status 429': (r) => r.status === 429 });
  }

  // Pacing: 1s sleep is more realistic for an active user than 3s.
  // If you want to stress the server, reduce this.
  sleep(1);
}
