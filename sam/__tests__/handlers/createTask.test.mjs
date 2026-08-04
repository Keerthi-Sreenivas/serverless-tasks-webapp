import { jest } from '@jest/globals';

const mockSend = jest.fn();

jest.unstable_mockModule('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn().mockImplementation(() => ({}))
}));

jest.unstable_mockModule('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: jest.fn().mockReturnValue({ send: mockSend })
  },
  PutCommand: jest.fn().mockImplementation((params) => params)
}));

jest.unstable_mockModule('uuid', () => ({
  v4: jest.fn().mockReturnValue('mock-uuid-123')
}));

const { handler } = await import('../../src/handlers/createTask/app.mjs');

describe('createTask handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSend.mockResolvedValue({});
  });

  it('returns 401 when requestContext is missing', async () => {
    const event = { path: '/tasks' };
    const result = await handler(event);
    expect(result.statusCode).toBe(401);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing user context');
  });

  it('returns 401 when authorizer is missing', async () => {
    const event = { requestContext: {}, path: '/tasks' };
    const result = await handler(event);
    expect(result.statusCode).toBe(401);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing user context');
  });

  it('returns 401 when principalId is missing', async () => {
    const event = { requestContext: { authorizer: {} }, path: '/tasks' };
    const result = await handler(event);
    expect(result.statusCode).toBe(401);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing user context');
  });

  it('returns 400 when body is missing', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      body: null,
      path: '/tasks'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing request body');
  });

  it('returns 400 when body is invalid JSON', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      body: 'not json',
      path: '/tasks'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Invalid JSON in request body');
  });

  it('returns 400 when title is missing', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      body: JSON.stringify({}),
      path: '/tasks'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or empty title');
  });

  it('returns 400 when title is empty string', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      body: JSON.stringify({ title: '' }),
      path: '/tasks'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or empty title');
  });

  it('returns 400 when title is only whitespace', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      body: JSON.stringify({ title: '   ' }),
      path: '/tasks'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body);
    expect(body.message).toBe('Missing or empty title');
  });

  it('returns 201 with created task for valid request', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      body: JSON.stringify({ title: 'My Task', description: 'A description' }),
      path: '/tasks'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(201);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    const body = JSON.parse(result.body);
    expect(body.user).toBe('user#user1');
    expect(body.id).toBe('task#mock-uuid-123');
    expect(body.title).toBe('My Task');
    expect(body.description).toBe('A description');
    expect(body.createdAt).toBeDefined();
    expect(mockSend).toHaveBeenCalledTimes(1);
  });

  it('returns 201 with default empty description when not provided', async () => {
    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      body: JSON.stringify({ title: 'My Task' }),
      path: '/tasks'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(201);
    const body = JSON.parse(result.body);
    expect(body.description).toBe('');
  });
});
