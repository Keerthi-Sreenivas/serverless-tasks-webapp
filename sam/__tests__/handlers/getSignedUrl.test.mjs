import { jest } from '@jest/globals';

jest.unstable_mockModule('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({})),
  PutObjectCommand: jest.fn().mockImplementation((params) => params)
}));

jest.unstable_mockModule('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn().mockResolvedValue('https://s3.example.com/presigned-url')
}));

jest.unstable_mockModule('uuid', () => ({
  v4: jest.fn().mockReturnValue('mock-uuid')
}));

const { handler } = await import('../../src/handlers/getSignedUrl/app.mjs');

describe('getSignedUrl handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 401 when requestContext is missing', async () => {
    const event = { path: '/signed-url' };
    const result = await handler(event);
    expect(result.statusCode).toBe(401);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing user context');
  });

  it('returns 401 when authorizer is missing', async () => {
    const event = { requestContext: {}, path: '/signed-url' };
    const result = await handler(event);
    expect(result.statusCode).toBe(401);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing user context');
  });

  it('returns 401 when principalId is missing', async () => {
    const event = { requestContext: { authorizer: {} }, path: '/signed-url' };
    const result = await handler(event);
    expect(result.statusCode).toBe(401);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing user context');
  });

  it('returns 400 when queryStringParameters is missing', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      path: '/signed-url'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing query string parameters');
  });

  it('returns 400 when filename is missing', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      queryStringParameters: { filetype: 'image/png', taskId: 'task1' },
      path: '/signed-url'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or empty filename parameter');
  });

  it('returns 400 when filename is empty', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      queryStringParameters: { filename: '', filetype: 'image/png', taskId: 'task1' },
      path: '/signed-url'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or empty filename parameter');
  });

  it('returns 400 when filetype is missing', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      queryStringParameters: { filename: 'test.png', taskId: 'task1' },
      path: '/signed-url'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or empty filetype parameter');
  });

  it('returns 400 when taskId is missing', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      queryStringParameters: { filename: 'test.png', filetype: 'image/png' },
      path: '/signed-url'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or empty taskId parameter');
  });

  it('returns 200 with signed URL for valid request', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      queryStringParameters: { filename: 'photo.png', filetype: 'image/png', taskId: 'task123' },
      path: '/signed-url'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(200);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.uploadURL).toBe('https://s3.example.com/presigned-url');
    expect(body.objectName).toBe('user1/task123/mock-uuid.png');
  });
});
