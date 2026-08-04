import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';

const ddbClient = new DynamoDBClient();
const ddbDocClient = DynamoDBDocumentClient.from(ddbClient);
const tableName = process.env.TASKS_TABLE;

export const handler = async (event) => {
  console.info('received:', event);

  if (!event.requestContext || !event.requestContext.authorizer || !event.requestContext.authorizer.principalId) {
    return {
      statusCode: 401,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ message: 'Missing user context' })
    };
  }

  if (!event.body) {
    return {
      statusCode: 400,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ message: 'Missing request body' })
    };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch (e) {
    return {
      statusCode: 400,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ message: 'Invalid JSON in request body' })
    };
  }

  if (!body.title || typeof body.title !== 'string' || body.title.trim() === '') {
    return {
      statusCode: 400,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ message: 'Missing or empty title' })
    };
  }

  const user = event.requestContext.authorizer.principalId;
  const id = uuidv4();
  const createdAt = new Date().toISOString();

  const item = {
    user: `user#${user}`,
    id: `task#${id}`,
    title: body.title,
    description: body.description || '',
    createdAt
  };

  const params = {
    TableName: tableName,
    Item: item
  };

  console.log(`Creating task: ${JSON.stringify(params)}`);
  await ddbDocClient.send(new PutCommand(params));

  const response = {
    statusCode: 201,
    headers: {
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify(item)
  };

  console.info(`response from: ${event.path} statusCode: ${response.statusCode} body: ${response.body}`);
  return response;
};
