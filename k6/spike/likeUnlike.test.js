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
    http_req_duration: ['p(95)<500'],
  },
  setupTimeout: '10m',
};

export function setup() {
  const tokens = [];
  for (let i = 1; i <= 100; i++) {
    const res = http.post(
      'http://localhost:5000/api/v1/auth/login',
      JSON.stringify({ email: `test${i}@gmail.com`, password: 'Test@1234' }),
      { headers: { 'Content-Type': 'application/json' } }
    );
    const body = JSON.parse(res.body);
    if (body.data && body.data.accessToken) {
      tokens.push(body.data.accessToken);
    }
  }
  return tokens;
}

export default function (tokens) {
  const token = tokens[__VU % tokens.length];

  const BASE_URL = `http://localhost:5000/api/v1/like/69ca6141bec2813c610d5445`;

  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };

  const res = http.post(BASE_URL, null, params);

  check(res, {
    'is Status 200': (r) => r.status === 200,
    'is status 429 (Rate Limited)': (r) => r.status === 429,
  });

  sleep(3);
}
