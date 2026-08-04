import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, DeleteCommand } from '@aws-sdk/lib-dynamodb';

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

  if (!event.pathParameters || !event.pathParameters.id || event.pathParameters.id.trim() === '') {
    return {
      statusCode: 400,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ message: 'Missing or invalid task id' })
    };
  }

  const user = event.requestContext.authorizer.principalId;
  const id = event.pathParameters.id;

  const params = {
    TableName: tableName,
    Key: { user: `user#${user}`, id: `task#${id}` }
  };

  console.log(`Deleting task: ${id} for user ${user}`);
  const data = await ddbDocClient.send(new DeleteCommand(params));

  const response = {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify(data.Item)
  };

  console.info(`response from: ${event.path} statusCode: ${response.statusCode} body: ${response.body}`);
  return response;
};
