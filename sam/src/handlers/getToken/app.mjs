import jwt from 'njwt';

export const handler = async (event) => {
  console.info(event);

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

  if (!body.username || typeof body.username !== 'string' || body.username.trim() === '') {
    return {
      statusCode: 400,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ message: 'Missing or empty username' })
    };
  }

  const user = body.username;
  const claims = { iss: 'getting-started-with-serverless', sub: user, scope: 'admins' };
  const token = jwt.create(claims, 'secretphrase');
  token.setExpiration(new Date('2099-01-01'));

  const response = {
    statusCode: 200,
    headers: {
      'Content-Type': 'text/plain',
      'Access-Control-Allow-Headers': 'text/plain',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST'
    },
    body: token.compact()
  };

  console.info(`response from: ${event.path} statusCode: ${response.statusCode} body: ${response.body}`);
  return response;
};
