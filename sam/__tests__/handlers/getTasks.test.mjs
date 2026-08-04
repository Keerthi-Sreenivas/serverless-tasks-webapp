import { jest } from '@jest/globals';

const mockSend = jest.fn();

jest.unstable_mockModule('@aws-sdk/client-dynamodb', () => ({
  DynamoDBClient: jest.fn().mockImplementation(() => ({}))
}));

jest.unstable_mockModule('@aws-sdk/lib-dynamodb', () => ({
  DynamoDBDocumentClient: {
    from: jest.fn().mockReturnValue({ send: mockSend })
  },
  QueryCommand: jest.fn().mockImplementation((params) => params)
}));

const { handler } = await import('../../src/handlers/getTasks/app.mjs');

describe('getTasks handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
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

  it('returns 200 with items for valid request', async () => {
    const items = [{ id: 'task#1', title: 'Test Task' }];
    mockSend.mockResolvedValue({ Items: items });

    const event = {
      requestContext: { authorizer: { principalId: 'user1' } },
      path: '/tasks'
    };
    const result = await handler(event);
    expect(result.statusCode).toBe(200);
    expect(result.headers['Access-Control-Allow-Origin']).toBe('*');
    expect(JSON.parse(result.body)).toEqual(items);
  });
});
