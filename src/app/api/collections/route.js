// src/app/api/collection/route.js
export async function GET() {
  const response = await fetch(`https://api.getpostman.com/collections/31351042-10581a6e-cd2c-480f-9477-00691e778fee`,{
    headers: {
      'x-api-key': `${process.env.NEXT_PUBLIC_PMAN_KEY}`, // API key is secure here
    },
  });

  const data = await response.json();

  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
