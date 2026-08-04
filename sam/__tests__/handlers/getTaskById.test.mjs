import { jest } from '@jest/globals';

const mockSend = jest.fn();

jest.unstable_mockModule('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn().mockImplementation(() => ({}))
}));

jest.unstable_mockModule('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: jest.fn().mockReturnValue({ send: mockSend })
  },
  GetCommand: jest.fn().mockImplementation((params) => params)
}));

const { handler } = await import('../../src/handlers/getTaskById/app.mjs');

describe('getTaskById handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 401 when requestContext is missing', async () => {
    const event = { path: '/tasks/123' };
    const result = await handler(event);
    expect(result.statusCode).toBe(401);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing user context');
  });

  it('returns 401 when authorizer is missing', async () => {
    const event = { requestContext: {}, path: '/tasks/123' };
    const result = await handler(event);
    expect(result.statusCode).toBe(401);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing user context');
  });

  it('returns 401 when principalId is missing', async () => {
    const event = { requestContext: { authorizer: {} }, path: '/tasks/123' };
    const result = await handler(event);
    expect(result.statusCode).toBe(401);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing user context');
  });

  it('returns 400 when pathParameters is missing', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      path: '/tasks/123'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or invalid task id');
  });

  it('returns 400 when id is missing', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      pathParameters: {},
      path: '/tasks/123'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or invalid task id');
  });

  it('returns 400 when id is empty', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      pathParameters: { id: '' },
      path: '/tasks/123'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or invalid task id');
  });

  it('returns 400 when id is only whitespace', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      pathParameters: { id: '   ' },
      path: '/tasks/123'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or invalid task id');
  });

  it('returns 200 with item for valid request', async () => {
    const item = { id: 'task#abc', title: 'Test Task', user: 'user#user1' };
    mockSend.mockResolvedValue({ Item: item });

    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      pathParameters: { id: 'abc' },
      path: '/tasks/abc'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(200);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    expect(JSON.parse(result.body)).toEqual(item);
  });
});
