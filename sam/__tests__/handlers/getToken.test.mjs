import { jest } from '@jest/globals';

const mockCompact = jest.fn().mockReturnValue('mock-token-string');
const mockSetExpiration = jest.fn();
const mockCreate = jest.fn().mockReturnValue({
  compact: mockCompact,
  setExpiration: mockSetExpiration
});

jest.unstable_mockModule('njwt', () => ({
  default: { create: mockCreate }
}));

const { handler } = await import('../../src/handlers/getToken/app.mjs');

describe('getToken handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 400 when body is missing', async () => {
    const event = { body: null, path: '/token' };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing request body');
  });

  it('returns 400 when body is empty string', async () => {
    const event = { body: '', path: '/token' };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing request body');
  });

  it('returns 400 when body is invalid JSON', async () => {
    const event = { body: 'not json{', path: '/token' };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Invalid JSON in request body');
  });

  it('returns 400 when username is missing', async () => {
    const event = { body: JSON.stringify({}), path: '/token' };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or empty username');
  });

  it('returns 400 when username is empty string', async () => {
    const event = { body: JSON.stringify({ username: '' }), path: '/token' };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or empty username');
  });

  it('returns 400 when username is only whitespace', async () => {
    const event = { body: JSON.stringify({ username: '   ' }), path: '/token' };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or empty username');
  });

  it('returns 200 with token for valid request', async () => {
    const event = { body: JSON.stringify({ username: 'testuser' }), path: '/token' };
    const result = await handler(event);
    expect(result.statusCode).toBe(200);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    expect(result.body).toBe('mock-token-string');
    expect(mockCreate).toHaveBeenCalledWith(
      { iss: 'getting-started-with-serverless', sub: 'testuser', scope: 'admins' },
      'secretphrase'
    );
    expect(mockSetExpiration).toHaveBeenCalled();
  });
});
