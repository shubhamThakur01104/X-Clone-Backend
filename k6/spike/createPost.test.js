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

export function setup() {
  const tokens = [];

  for (let i = 1; i <= 10; i++) {
    const res = http.post(
      'http://localhost:5000/api/v1/auth/login',
      JSON.stringify({
        email: `test${i}@gmail.com`,
        password: 'Test@1234',
      }),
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
  const BASE_URL = 'http://localhost:5000/api/v1/post/create';

  const index = ((__ITER * 50 + __VU) % 1500) + 1;

  const token = tokens[__VU % tokens.length];

  const payload = JSON.stringify({
    description: `Just built a REST API with #nodejs and #express, deployed it using #docker. Feeling great!${index} 🚀`,
  });

  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };

  const res = http.post(BASE_URL, payload, params);

  check(res, {
    'is Status 200': (r) => r.status === 200,
    'is status 429 (Rate Limited)': (r) => r.status === 429,
  });

  sleep(3);
}
