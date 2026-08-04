import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';

const ddbClient = new DynamoDBClient();
const ddbDocClient = DynamoDBDocumentClient.from(ddbClient);
const tableName = process.env.TASKS_TABLE;

export const handler = async (event) => {
  console.info('received:', event);

  const user = event.requestContext.authorizer.principalId;
  const body = JSON.parse(event.body || '{}');

  if (!body.title || !body.body) {
    return {
      statusCode: 400,
      headers: {
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ message: 'Missing required fields: title and body' })
    };
  }

  // dueDate is optional. The frontend sends an ISO date string (YYYY-MM-DD)
  // from the <input type="date"> control, or null when left blank.
  const dueDate = body.dueDate || null;

  const id = uuidv4();
  const item = {
    user: `user#${user}`,
    id: `task#${id}`,
    title: body.title,
    body: body.body,
    dueDate,
    createdAt: new Date().toISOString()
  };

  const params = {
    TableName: tableName,
    Item: item
  };

  console.info(`Writing to table ${tableName}`, item);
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
