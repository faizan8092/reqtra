import { NextResponse } from 'next/server';

export async function POST(request) {
    try {
        const requestData = await request.json();

        const { method, url, params, headers, authorization, body } = requestData;

        // Build query parameters
        const queryParams = new URLSearchParams();
        params
            .filter(param => param.checked && param.key)
            .forEach(param => queryParams.append(param.key, param.value));

        const finalUrl = queryParams.toString()
            ? `${url}?${queryParams.toString()}`
            : url;

        // Build headers
        const requestHeaders = {};
        headers
            .filter(header => header.checked && header.key)
            .forEach(header => requestHeaders[header.key] = header.value);

        // Add authorization
        if (authorization.type === 'bearer' && authorization.token) {
            requestHeaders['Authorization'] = `Bearer ${authorization.token}`;
        }
        else if (authorization.type === 'basic' && authorization.username && authorization.password) {
            const credentials = btoa(`${authorization.username}:${authorization.password}`);
            requestHeaders['Authorization'] = `Basic ${credentials}`;
        }
        else if (authorization.type === 'api-key' && authorization.apiKey && authorization.apiKeyName) {
            requestHeaders[authorization.apiKeyName] = authorization.apiKey; // <-- FIXED
        }


        // Build request body
        let requestBody = undefined;

        if (method !== 'GET' && body.type !== 'none') {
            if (body.type === 'json') {
                requestHeaders['Content-Type'] = 'application/json';
                requestBody = JSON.stringify(body.jsonData); // ensure it's stringified
            }
            else if (body.type === 'text') {
                requestHeaders['Content-Type'] = 'text/plain';
                requestBody = body.textData;
            }
            else if (body.type === 'form-data') {
                const formData = new FormData();
                body.formData
                    .filter(item => item.key)
                    .forEach(item => {
                        formData.append(item.key, item.value);
                    });
                requestBody = formData;
                // Do NOT set Content-Type manually for form-data
            }
        }

        // Make the actual API call
        const response = await fetch(finalUrl, {
            method,
            headers: body.type === 'form-data'
                ? Object.fromEntries(Object.entries(requestHeaders).filter(([key]) => key.toLowerCase() !== 'content-type'))
                : requestHeaders,
            body: method !== 'GET' ? requestBody : undefined,
        });

        const contentType = response.headers.get('content-type');
        let responseData;

        if (contentType && contentType.includes('application/json')) {
            responseData = await response.json();
        } else {
            responseData = await response.text();
        }

        return NextResponse.json({
            status: response.status,
            statusText: response.statusText,
            headers: Object.fromEntries(response.headers.entries()),
            data: responseData
        });

    } catch (error) {
        return NextResponse.json(
            { error: error.message || 'Unknown error' },
            { status: 500 }
        );
    }
}
