'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { PaperAirplaneIcon, PlusIcon, XMarkIcon, StopIcon, PauseIcon, PlayIcon, DocumentDuplicateIcon, CheckIcon } from '@heroicons/react/24/outline';
import styles from './ApiRequestBuilder.module.css';
import { useSelector, useDispatch } from 'react-redux';
import { setMetrics, resetMetrics } from '../../app/redux/slices/perfMetricsSlice';



const ApiRequestBuilder = ({
    onRequestChange,
    onSendRequest
}) => {
    const dispatch = useDispatch();
    const [activeTab, setActiveTab] = useState('params');
    const [isLoading, setIsLoading] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [response, setResponse] = useState(null);
    const [error, setError] = useState(null);

    // Performance Testing Configuration (matching HTML file)
    const [batchCount, setBatchCount] = useState(1);
    const [concurrency, setConcurrency] = useState(10);
    const [requestTimeout, setRequestTimeout] = useState(30000);
    const [apiResponse, setApiResponse] = useState(null);
    //console.log("response from the API", apiResponse)


    // Delay configuration (HTML-equivalent)
    const [batchDelay, setBatchDelay] = useState(10); // 10ms between batches (HTML uses 10ms)
    const [requestDelay, setRequestDelay] = useState(0); // reserved for future (not used by HTML)
    const [adaptiveDelay, setAdaptiveDelay] = useState(false);
    const [maxRetries, setMaxRetries] = useState(0);

    // Performance Metrics State
    // const [performanceMetrics, setPerformanceMetrics] = useState({
    //     totalRequests: 0,
    //     successful: 0,
    //     failed: 0,
    //     retried: 0,
    //     rps: 0,
    //     currentBatch: 0,
    //     responseTime: { avg: 0, min: 0, max: 0 },
    //     successRate: 0,
    //     latencyPercentiles: [
    //         { percentile: 'P50', value: 0 },
    //         { percentile: 'P90', value: 0 },
    //         { percentile: 'P95', value: 0 },
    //         { percentile: 'P99', value: 0 }
    //     ],
    //     responseTimeHistory: [],
    //     rpsHistory: [],
    //     statusCodes: [],
    //     currentDelayMs: 0
    // });

    // Control refs
    const abortControllerRef = useRef(null); // kept for cleanup; not used to cancel in-flight requests
    const pauseResolverRef = useRef(null);
    const delayTimeoutRef = useRef(null);
    const shouldStopRef = useRef(false); // STOP flag (do not abort in-flight)

    // Helper sleep (used for pause + inter-batch delay)
    const sleep = (ms) => new Promise((resolve) => {
        delayTimeoutRef.current = setTimeout(resolve, ms);
    });

    const metricsRef = useRef({
        responseTimes: [],
        statusCodes: {},
        startTime: 0,
        completedRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        retriedRequests: 0,
        currentBatch: 0,
        adaptiveDelayMs: 0,
        rpsHistory: [],
    });

    const lastDispatchTsRef = useRef(0);
    const shouldDispatchNow = () => {
        const now = performance.now();
        if (now - lastDispatchTsRef.current > 120) {
            lastDispatchTsRef.current = now;
            return true;
        }
        return false;
    };


    const [request, setRequest] = useState({
        method: 'GET',
        url: '',
        params: [],
        headers: [],
        authorization: {
            type: 'none',
            token: ``,
            username: '',
            password: '',
            apiKey: '',
            apiKeyName: '',
            apiKeyLocation: 'header'
        },
        body: {
            type: 'none',
            formData: [],
            jsonData: '{\n  \n}',
            textData: ''
        }
    });

    const { activeRequest } = useSelector((state) => state.collections);

    useEffect(() => {
        if (activeRequest?.request) {
            // Map basic request properties
            const newRequest = {
                ...request,
                method: activeRequest.request.method || 'GET',
                url: activeRequest.request?.url?.raw || '',
            };

            // Map Authorization
            if (activeRequest.request.auth) {
                const authConfig = activeRequest.request.auth;

                if (authConfig.type === 'bearer') {
                    const tokenObj = authConfig.bearer?.find(item => item.key === 'token');
                    newRequest.authorization = {
                        type: 'bearer',
                        token: tokenObj?.value || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjE3NTk4MzY1MDYsImlhdCI6MTc1OTc1MDEwNiwicGF5bG9hZCI6eyJfaWQiOiI2ODIzMzAzNjA2NzI2MTJmYzJkYzdkOGUiLCJkZXZpY2UiOnsiYm90IjoiTm8iLCJicm93c2VyIjoiQ2hyb21lIiwiZGV2aWNlIjoiRGVza3RvcCIsIm9zIjoiV2luZG93cyAxMCIsInZlcnNpb24iOiIxMzYuMC4wLjAifSwiZW1haWwiOiJGYWl6YW5AdGV6bWluZHMuY29tIiwiZm5hbWUiOiJUZXN0IiwiaXAiOnsiY2l0eSI6IlB1bmUiLCJjb3VudHJ5IjoiSW5kaWEiLCJpcCI6IjExNi43NS4xMzMuMTc0IiwiaXNwIjoiSGF0aHdheSBJUCBvdmVyIENhYmxlIEludGVybmV0IEFjY2VzcyIsIm9yZyI6IkhhdGh3YXkgQ2FibGUgYW5kIERhdGFjb20gTGltaXRlZCIsInJlZ2lvbiI6Ik1IIn0sImxuYW1lIjoiVXNlciIsInBhc3NfaGFzaCI6IiQyYSQxMCQyNHFUV2lIWm1iT1lGd2lNN0ppaldPbDk0OXhaVnhqZzdpeGVHa1VrTUVOYzZEbHhtOXQxLiIsInByb19pbWciOnsib3JpZ2luYWwiOiJkZXYvNjgyMzMwMzYwNjcyNjEyZmMyZGM3ZDhlL2Fzc2V0L3Byb2ZpbGVfcGljL29yaWdpbmFsLnBuZyJ9LCJzdG9yZV9pZCI6IjY4YzI1NzI4NDZmYWFmMTZkMDY1N2YyNSJ9fQ.7mdUN72kDcS6PyDuYatKgXvz5pQL36Q-6iRi4KcCrrQ',
                        username: '',
                        password: '',
                        apiKey: '',
                        apiKeyName: '',
                        apiKeyLocation: 'header'
                    };
                } else if (authConfig.type === 'apikey') {
                    const keyObj = authConfig.apikey?.find(item => item.key === 'key');
                    const valueObj = authConfig.apikey?.find(item => item.key === 'value');
                    const locationObj = authConfig.apikey?.find(item => item.key === 'in');

                    newRequest.authorization = {
                        type: 'api-key',
                        token: '',
                        username: '',
                        password: '',
                        apiKey: valueObj?.value || '',
                        apiKeyName: keyObj?.value || '',
                        apiKeyLocation: locationObj?.value === 'header' ? 'header' : 'query'
                    };
                } else if (authConfig.type === 'basic') {
                    const usernameObj = authConfig.basic?.find(item => item.key === 'username');
                    const passwordObj = authConfig.basic?.find(item => item.key === 'password');

                    newRequest.authorization = {
                        type: 'basic',
                        token: '',
                        username: usernameObj?.value || '',
                        password: passwordObj?.value || '',
                        apiKey: '',
                        apiKeyName: '',
                        apiKeyLocation: 'header'
                    };
                }
            }

            // Map Body with proper JSON detection
            if (activeRequest.request.body) {
                const bodyConfig = activeRequest.request.body;

                if (bodyConfig.mode === 'raw') {
                    // Clean up escaped JSON and detect content type
                    let cleanedRaw = bodyConfig.raw || '';
                    if (cleanedRaw.includes('\\r\\n')) {
                        cleanedRaw = cleanedRaw.replace(/\\r\\n/g, '\n');
                    }
                    if (cleanedRaw.includes('\\"')) {
                        cleanedRaw = cleanedRaw.replace(/\\"/g, '"');
                    }

                    const isJson = bodyConfig.options?.raw?.language === 'json' ||
                        (cleanedRaw && cleanedRaw.trim().startsWith('{'));

                    newRequest.body = {
                        type: isJson ? 'json' : 'text',
                        formData: [],
                        jsonData: isJson ? cleanedRaw : '{\n \n}',
                        textData: !isJson ? cleanedRaw : ''
                    };
                } else if (bodyConfig.mode === 'formdata') {
                    newRequest.body = {
                        type: 'form-data',
                        formData: bodyConfig.formdata ? bodyConfig.formdata.map((f, index) => ({
                            id: `${Date.now()}_${index}`,
                            key: f.key,
                            value: f.value,
                            description: f.description || '',
                            checked: true,
                            type: f.type || 'text',
                        })) : [],
                        jsonData: '{\n \n}',
                        textData: ''
                    };
                }
            }

            // Map Headers
            if (activeRequest.request.header && Array.isArray(activeRequest.request.header)) {
                newRequest.headers = activeRequest.request.header.map((h, index) => ({
                    id: `${Date.now()}_${index}`,
                    key: h.key,
                    value: h.value,
                    description: h.description || '',
                    checked: true,
                }));
            }

            // Map Query Parameters
            if (activeRequest.request.url?.query && Array.isArray(activeRequest.request.url.query)) {
                newRequest.params = activeRequest.request.url.query.map((q, index) => ({
                    id: `${Date.now()}_${index}`,
                    key: q.key,
                    value: q.value,
                    description: q.description || '',
                    checked: true,
                }));
            }

            setRequest(newRequest);
        }
    }, [activeRequest]);

    // Cleanup
    useEffect(() => {
        return () => {
            if (delayTimeoutRef.current) {
                clearTimeout(delayTimeoutRef.current);
            }
            abortControllerRef.current?.abort();
        };
    }, []);

    // Calculate percentiles
    const calculatePercentile = (arr, percentile) => {
        if (arr.length === 0) return 0;
        const sorted = [...arr].sort((a, b) => a - b);
        const index = Math.ceil((percentile / 100) * sorted.length) - 1;
        return sorted[Math.max(0, index)];
    };

    // Adaptive delay (kept; HTML runner doesn't use it)
    const calculateAdaptiveDelay = useCallback(() => {
        if (!adaptiveDelay) return requestDelay;

        const metrics = metricsRef.current;
        if (metrics.responseTimes.length < 5) return requestDelay;

        const recentTimes = metrics.responseTimes.slice(-10);
        const avgResponseTime = recentTimes.reduce((a, b) => a + b, 0) / recentTimes.length;

        let adaptedDelay = requestDelay;
        if (avgResponseTime > 2000) adaptedDelay = requestDelay + 500;
        else if (avgResponseTime > 1000) adaptedDelay = requestDelay + 200;
        else if (avgResponseTime < 200) adaptedDelay = Math.max(0, requestDelay - 50);

        return Math.min(adaptedDelay, 5000);
    }, [adaptiveDelay, requestDelay]);

    // Promise-based delay (used by sleep; also checks abort during delay)
    const delay = (ms) => {
        return new Promise((resolve, reject) => {
            delayTimeoutRef.current = setTimeout(resolve, ms);
            if (abortControllerRef.current?.signal.aborted) {
                if (delayTimeoutRef.current) clearTimeout(delayTimeoutRef.current);
                reject(new Error('Request aborted during delay'));
            }
        });
    };

    const updateMetrics = () => {
        const m = metricsRef.current;
        const elapsed = (Date.now() - m.startTime) / 1000;
        const rps = elapsed > 0 ? m.completedRequests / elapsed : 0;

        const avg = m.responseTimes.length ? m.responseTimes.reduce((a, b) => a + b, 0) / m.responseTimes.length : 0;
        const min = m.responseTimes.length ? Math.min(...m.responseTimes) : 0;
        const max = m.responseTimes.length ? Math.max(...m.responseTimes) : 0;
        const successRate = m.completedRequests > 0 ? (m.successfulRequests / m.completedRequests) * 100 : 0;

        const statusCodesArray = Object.entries(m.statusCodes).map(([code, count]) => ({
            code,
            count,
            color: getStatusCodeColor(code),
        }));

        m.rpsHistory = [...m.rpsHistory, rps].slice(-5);

        const newMetrics = {
            totalRequests: batchCount,
            successful: m.successfulRequests,
            failed: m.failedRequests,
            retried: m.retriedRequests,
            rps: Number(rps.toFixed(1)),
            currentBatch: m.currentBatch,
            responseTime: { avg: Math.round(avg), min: Math.round(min), max: Math.round(max) },
            successRate: Number(successRate.toFixed(1)),
            latencyPercentiles: [
                { percentile: 'P50', value: Math.round(calculatePercentile(m.responseTimes, 50)) },
                { percentile: 'P90', value: Math.round(calculatePercentile(m.responseTimes, 90)) },
                { percentile: 'P95', value: Math.round(calculatePercentile(m.responseTimes, 95)) },
                { percentile: 'P99', value: Math.round(calculatePercentile(m.responseTimes, 99)) },
            ],
            responseTimeHistory: m.responseTimes.slice(-10),
            rpsHistory: m.rpsHistory,
            statusCodes: statusCodesArray,
            currentDelayMs: m.adaptiveDelayMs,
        };

        if (shouldDispatchNow()) {
            dispatch(setMetrics(newMetrics));      // 🔴 live update to Redux
        }

        return newMetrics;
    };


    const getStatusCodeColor = (statusCode) => {
        const code = parseInt(statusCode.split(' ')[0]);
        if (code >= 200 && code < 300) return '#06be00ff';
        if (code >= 300 && code < 400) return '#f59e0b';
        if (code >= 400 && code < 500) return '#ef4444';
        if (code >= 500) return '#6b7280';
        return '#8b5cf6';
    };

    // Pause gate (kept for compatibility; main runner pauses between batches)
    const waitIfPaused = () => {
        return new Promise((resolve) => {
            if (!isPaused) {
                resolve();
            } else {
                pauseResolverRef.current = resolve;
            }
        });
    };

    // Build request options (no global signal; per-request controllers used instead)
    const buildRequestOptions = () => {
        let finalUrl = request.url.replace('{{baseURL}}', 'https://dapi.egrowthengine.com/v1');

        const queryParams = new URLSearchParams();

        // include user params
        request.params
            .filter(param => param.checked && param.key)
            .forEach(param => queryParams.append(param.key, param.value));

        const headers = {};
        request.headers
            .filter(header => header.checked && header.key)
            .forEach(header => { headers[header.key] = header.value; });

        // auth
        if (request.authorization.type === 'bearer' && request.authorization.token) {
            headers['Authorization'] = `Bearer ${request.authorization.token}`;
        } else if (request.authorization.type === 'basic' && request.authorization.username && request.authorization.password) {
            const credentials = btoa(`${request.authorization.username}:${request.authorization.password}`);
            headers['Authorization'] = `Basic ${credentials}`;
        } else if (request.authorization.type === 'api-key' && request.authorization.apiKey && request.authorization.apiKeyName) {
            if (request.authorization.apiKeyLocation === 'header') {
                headers[request.authorization.apiKeyName] = request.authorization.apiKey;
            }
        }

        // **API key in query must be appended BEFORE url is built**
        if (
            request.authorization.type === 'api-key' &&
            request.authorization.apiKeyLocation === 'query' &&
            request.authorization.apiKeyName &&
            request.authorization.apiKey
        ) {
            queryParams.append(request.authorization.apiKeyName, request.authorization.apiKey);
        }

        const url = queryParams.toString()
            ? `${finalUrl}?${queryParams.toString()}`
            : finalUrl;

        let body = undefined;
        if (request.method !== 'GET' && request.body.type !== 'none') {
            if (request.body.type === 'json') {
                if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
                body = request.body.jsonData;
            } else if (request.body.type === 'text') {
                if (!headers['Content-Type']) headers['Content-Type'] = 'text/plain';
                body = request.body.textData;
            } else if (request.body.type === 'form-data') {
                const formData = new FormData();
                request.body.formData
                    .filter(item => item.checked && item.key)
                    .forEach(item => { formData.append(item.key, item.value); });
                body = formData;
                if (headers['Content-Type']) delete headers['Content-Type'];
            }
        }

        return {
            url,
            options: {
                method: request.method,
                headers, // always send headers; browser handles multipart Content-Type
                body
            }
        };
    };


    // Per-request execution with its own AbortController (HTML behavior)
    const executeRequest = async (retryCount = 0) => {
        const requestStart = performance.now();
        const { url, options } = buildRequestOptions();

        try {
            const ctrl = new AbortController();
            const timeoutId = setTimeout(() => ctrl.abort(), requestTimeout);

            const response = await fetch(url, { ...options, signal: ctrl.signal });
            clearTimeout(timeoutId);

            // capture body (raw + parsed)
            const responseText = await response.text();
            let parsedJson = null;
            try { parsedJson = JSON.parse(responseText); } catch { }

            const requestEnd = performance.now();
            const responseTime = requestEnd - requestStart;

            // metrics
            metricsRef.current.responseTimes.push(responseTime);
            metricsRef.current.completedRequests++;
            const statusText = `${response.status} ${response.statusText}`;
            metricsRef.current.statusCodes[statusText] = (metricsRef.current.statusCodes[statusText] || 0) + 1;

            const packet = {
                success: response.ok,
                ok: response.ok,
                status: response.status,
                statusText: response.statusText,
                responseTime,
                url,
                method: options.method,
                requestHeaders: options.headers || {},
                requestBodyPreview:
                    options.body && typeof options.body === 'string'
                        ? options.body
                        : request.body?.type === 'json' ? request.body.jsonData
                            : request.body?.type === 'text' ? request.body.textData
                                : request.body?.type === 'form-data' ? '[form-data]' : undefined,
                responseHeaders: Object.fromEntries(response.headers.entries()),
                rawText: responseText,
                json: parsedJson
            };

            if (response.ok) {
                metricsRef.current.successfulRequests++;
                return packet;
            } else {
                metricsRef.current.failedRequests++;
                if (retryCount < maxRetries) {
                    metricsRef.current.retriedRequests++;
                    return await executeRequest(retryCount + 1);
                }
                return { ...packet, error: `HTTP ${response.status}` };
            }
        } catch (err) {
            const requestEnd = performance.now();
            const responseTime = requestEnd - requestStart;

            metricsRef.current.responseTimes.push(responseTime);
            metricsRef.current.completedRequests++;
            metricsRef.current.failedRequests++;

            if (err?.name === 'AbortError') {
                metricsRef.current.statusCodes['Request Timeout'] =
                    (metricsRef.current.statusCodes['Request Timeout'] || 0) + 1;
            } else {
                metricsRef.current.statusCodes['Network Error'] =
                    (metricsRef.current.statusCodes['Network Error'] || 0) + 1;
            }

            // retry only for non-timeout network errors
            if (retryCount < maxRetries && err?.name !== 'AbortError') {
                metricsRef.current.retriedRequests++;
                return await executeRequest(retryCount + 1);
            }

            return {
                success: false,
                ok: false,
                status: 0,
                statusText: err?.name || 'Error',
                responseTime,
                url,
                method: options.method,
                requestHeaders: options.headers || {},
                requestBodyPreview:
                    options.body && typeof options.body === 'string'
                        ? options.body
                        : request.body?.type === 'json' ? request.body.jsonData
                            : request.body?.type === 'text' ? request.body.textData
                                : request.body?.type === 'form-data' ? '[form-data]' : undefined,
                responseHeaders: {},
                rawText: '',
                json: null,
                error: err?.message || 'Unknown error'
            };
        }
    };



    // Main runner — burst model with pause-between-batches + inter-batch delay
    const sendRequest = async () => {


        if (!request.url) {
            setError('Please enter a URL');
            return;
        }

        // Reset state
        setIsLoading(true);
        setIsPaused(false);
        setError(null);
        setResponse(null);
        abortControllerRef.current = new AbortController();
        shouldStopRef.current = false;

        // Reset metrics
        metricsRef.current = {
            responseTimes: [],
            statusCodes: {},
            startTime: Date.now(),
            completedRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            retriedRequests: 0,
            currentBatch: 0,
            adaptiveDelayMs: 0,
            rpsHistory: [],
        };

        dispatch(resetMetrics()); // right after you reset metricsRef.current and before looping batches

        // console.log('🚀 Starting Performance Test - WILL COMPLETE ALL REQUESTS:', {
        //     totalRequests: batchCount,
        //     concurrency,
        //     timeout: requestTimeout,
        //     maxRetries
        // });

        try {
            const results = [];
            const totalBatches = Math.ceil(batchCount / Math.max(concurrency, 1));

            for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
                // Respect STOP (don’t schedule new batches)
                if (shouldStopRef.current) {
                    // console.log('🛑 Stop requested: stopping before scheduling next batch.');
                    break;
                }

                // Pause only BETWEEN batches (HTML behavior)
                while (isPaused && !shouldStopRef.current) {
                    await sleep(100);
                }
                if (shouldStopRef.current) break;

                const batchNumber = batchIndex + 1;
                metricsRef.current.currentBatch = batchNumber;

                const startIndex = batchIndex * concurrency;
                const endIndex = Math.min(startIndex + concurrency, batchCount);
                const requestsInBatch = endIndex - startIndex;

                // console.log(`📦 Processing batch ${batchNumber}/${totalBatches} (${requestsInBatch} requests)`);

                const batchPromises = [];
                for (let i = 0; i < requestsInBatch; i++) {
                    batchPromises.push(executeRequest());
                }

                const batchResults = await Promise.allSettled(batchPromises);
                results.push(...batchResults);

                const batchSuccesses = batchResults.filter(r => r.status === 'fulfilled' && r.value?.success).length;
                const batchFailures = batchResults.filter(r => r.status === 'rejected' || (r.status === 'fulfilled' && !r.value?.success)).length;
                // console.log(`✅ Batch ${batchNumber} completed: ${batchSuccesses} success, ${batchFailures} failed`);

                // Update metrics after each batch
                updateMetrics();

                // Inter-batch delay (10ms like HTML), unless last batch or stopping
                const lastBatch = batchIndex >= totalBatches - 1;
                if (!lastBatch && !shouldStopRef.current) {
                    await sleep(batchDelay ?? 10);
                }
            }

            // Capture first successful response for display
            // Take the first fulfilled result (success OR error) so you always see full payloads like 403 bodies
            let samplePacket = null;
            for (const result of results) {
                if (result.status === 'fulfilled' && result.value) {
                    samplePacket = result.value;
                    break;
                }
            }

            const finalMetrics = updateMetrics();
            dispatch(setMetrics(finalMetrics));
            setResponse(finalMetrics);


            // console.log('🎯 Performance Test COMPLETED - All requests processed:', {
            //     totalProcessed: finalMetrics.successful + finalMetrics.failed,
            //     successful: finalMetrics.successful,
            //     failed: finalMetrics.failed,
            //     retried: finalMetrics.retried,
            //     successRate: `${finalMetrics.successRate}%`
            // });

            setResponse(finalMetrics);

            if (samplePacket) {
                setApiResponse(samplePacket);
            } else {
                setApiResponse({ hasData: false });
            }

        } catch (err) {
            // console.error('❌ Critical system error (not request failure):', err);
            setError(`Critical error: ${err instanceof Error ? err.message : 'Unknown error'}`);
        } finally {
            setIsLoading(false);
            //  console.log('🏁 Performance test session ended');
        }
    };

    useEffect(() => {
        const onKeyDown = (e) => {
            // Ctrl+Enter (Windows/Linux) or Cmd+Enter (macOS)
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                if (!isLoading && request.url.trim()) {
                    sendRequest();
                }
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isLoading, request.url, sendRequest]);



    // Natural request execution (kept, unused by batch runner)
    const executeRequestNatural = async (retryCount = 0) => {
        await waitIfPaused();

        const requestStart = performance.now();
        const { url, options } = buildRequestOptions();

        try {
            const ctrl = new AbortController();
            const timeoutId = setTimeout(() => ctrl.abort(), requestTimeout);

            const response = await fetch(url, { ...options, signal: ctrl.signal });
            clearTimeout(timeoutId);

            const requestEnd = performance.now();
            const responseTime = requestEnd - requestStart;

            metricsRef.current.responseTimes.push(responseTime);
            metricsRef.current.completedRequests++;

            const statusText = `${response.status} ${response.statusText}`;
            metricsRef.current.statusCodes[statusText] = (metricsRef.current.statusCodes[statusText] || 0) + 1;

            if (response.ok) {
                metricsRef.current.successfulRequests++;
                return { success: true, status: response.status, responseTime };
            } else {
                if (retryCount < maxRetries && !abortControllerRef.current?.signal.aborted) {
                    metricsRef.current.retriedRequests++;
                    //  console.log(`🔄 Retrying request (attempt ${retryCount + 1}/${maxRetries})`);
                    return await executeRequestNatural(retryCount + 1);
                }
                metricsRef.current.failedRequests++;
                return { success: false, status: response.status, responseTime };
            }

        } catch (err) {
            const requestEnd = performance.now();
            const responseTime = requestEnd - requestStart;

            metricsRef.current.responseTimes.push(responseTime);
            metricsRef.current.completedRequests++;

            if (retryCount < maxRetries && !abortControllerRef.current?.signal.aborted && err?.name !== 'AbortError') {
                metricsRef.current.retriedRequests++;
                //     console.log(`🔄 Retrying after network error (attempt ${retryCount + 1}/${maxRetries}):`, err?.message);
                return await executeRequestNatural(retryCount + 1);
            }

            metricsRef.current.failedRequests++;

            if (err?.name === 'AbortError') {
                metricsRef.current.statusCodes['Request Timeout'] = (metricsRef.current.statusCodes['Request Timeout'] || 0) + 1;
            } else {
                metricsRef.current.statusCodes['Network Error'] = (metricsRef.current.statusCodes['Network Error'] || 0) + 1;
            }

            return { success: false, error: err?.message, responseTime };
        }
    };

    // Controls
    const stopRequest = () => {
        // Do NOT abort in-flight; just prevent new batches
        shouldStopRef.current = true;
        if (delayTimeoutRef.current) {
            clearTimeout(delayTimeoutRef.current);
        }
        setIsLoading(false);
        setIsPaused(false);
        // console.log('🛑 Performance Test Stopped');
    };

    const pauseRequest = () => {
        setIsPaused(true);
        // console.log('⏸️ Performance Test Paused');
    };

    const resumeRequest = () => {
        setIsPaused(false);
        if (pauseResolverRef.current) {
            pauseResolverRef.current();
            pauseResolverRef.current = null;
        }
        //  console.log('▶️ Performance Test Resumed');
    };

    // Existing functions
    const updateRequest = (updates) => {
        const newRequest = { ...request, ...updates };
        setRequest(newRequest);
        onRequestChange?.(newRequest);
    };

    const addKeyValuePair = (section) => {
        const newItem = {
            id: Date.now().toString(),
            key: '',
            value: '',
            description: '',
            checked: true
        };
        updateRequest({
            [section]: [...request[section], newItem]
        });
    };

    const updateKeyValuePair = (section, id, field, value) => {
        const updatedItems = request[section].map(item =>
            item.id === id ? { ...item, [field]: value } : item
        );
        updateRequest({ [section]: updatedItems });
    };

    const removeKeyValuePair = (section, id) => {
        const updatedItems = request[section].filter(item => item.id !== id);
        updateRequest({ [section]: updatedItems });
    };

    const addFormDataItem = () => {
        const newItem = {
            id: Date.now().toString(),
            key: '',
            value: '',
            description: '',
            checked: true,
            type: 'text'
        };
        updateRequest({
            body: {
                ...request.body,
                formData: [...request.body.formData, newItem]
            }
        });
    };

    const updateFormDataItem = (id, field, value) => {
        const updatedItems = request.body.formData.map(item =>
            item.id === id ? { ...item, [field]: value } : item
        );
        updateRequest({
            body: {
                ...request.body,
                formData: updatedItems
            }
        });
    };

    const removeFormDataItem = (id) => {
        const updatedItems = request.body.formData.filter(item => item.id !== id);
        updateRequest({
            body: {
                ...request.body,
                formData: updatedItems
            }
        });
    };

    const handleFileUpload = (id, file) => {
        if (file) {
            updateFormDataItem(id, 'value', file.name);
        }
    };

    const tabs = [
        { id: 'params', label: 'Params', count: request.params.filter(p => p.checked).length },
        { id: 'authorization', label: 'Authorization', active: request.authorization.type !== 'none' },
        { id: 'headers', label: 'Headers', count: request.headers.filter(h => h.checked).length },
        { id: 'body', label: 'Body', active: request.body.type !== 'none' }
    ];

    return (
        <div className={styles.container}>
            {/* Request URL and Method */}
            <div className={styles.requestSection}>
                <div className={styles.requestForm}>
                    <select
                        value={request.method}
                        onChange={(e) => updateRequest({ method: e.target.value })}
                        className={styles.methodSelect}
                        data-method={request.method}
                    >
                        <option value="GET">GET</option>
                        <option value="POST">POST</option>
                        <option value="PUT">PUT</option>
                        <option value="DELETE">DELETE</option>
                        <option value="PATCH">PATCH</option>
                    </select>

                    <input
                        type="text"
                        value={request.url}
                        onChange={(e) => updateRequest({ url: e.target.value })}
                        placeholder="Enter request URL"
                        className={styles.urlInput}
                    />

                    {/* Control Buttons */}
                    <div className={styles.controlButtons}>
                        {!isLoading ? (
                            <button
                                onClick={sendRequest}
                                className={styles.sendButton}
                                disabled={!request.url.trim()}
                                title="Send (Ctrl/Cmd + Enter)"
                            >
                                <PaperAirplaneIcon style={{ width: '16px', height: '16px', color: '#ffff' }} />
                                Send
                            </button>
                        ) : (
                            <div style={{ display: "flex", gap: "4px" }}>
                                <button onClick={stopRequest} className={styles.stopButton}>
                                    <StopIcon style={{ width: '16px', height: '16px', color: '#ffff' }} />
                                    {/* Stop */}
                                </button>
                                {isPaused ? (
                                    <button onClick={resumeRequest} className={styles.resumeButton}>
                                        <PlayIcon style={{ width: '16px', height: '16px', color: '#ffff' }} />
                                        {/* Resume */}
                                    </button>
                                ) : (
                                    <button onClick={pauseRequest} className={styles.pauseButton}>
                                        <PauseIcon style={{ width: '16px', height: '16px', color: '#ffff' }} />
                                        {/* Pause */}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>




            {/* Tabs */}
            <div className={styles.tabsContainer}>
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ''}`}
                        disabled={isLoading && activeTab !== tab.id}
                    >
                        {tab.label}
                        {('count' in tab && tab.count > 0) && (
                            <span className={styles.tabCount}>{tab.count}</span>
                        )}
                        {('active' in tab && tab.active) && (
                            <span className={styles.tabIndicator}></span>
                        )}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className={styles.tabContent}>
                {activeTab === 'params' && (
                    <ParamsTab
                        params={request.params}
                        onAdd={() => addKeyValuePair('params')}
                        onUpdate={(id, field, value) => updateKeyValuePair('params', id, field, value)}
                        onRemove={(id) => removeKeyValuePair('params', id)}
                        disabled={isLoading}
                    />
                )}
                {activeTab === 'authorization' && (
                    <div className={styles.tabContent}>
                        <div className={styles.authTypeSelector}>
                            <label>Authorization Type:</label>
                            <select
                                value={request.authorization.type}
                                onChange={(e) => updateRequest({
                                    authorization: { ...request.authorization, type: e.target.value }
                                })}
                                className={styles.select}
                                disabled={isLoading}
                            >
                                <option value="none">No Auth</option>
                                <option value="api-key">API Key</option>
                                <option value="bearer">Bearer Token</option>
                                <option value="basic">Basic Auth</option>
                            </select>
                        </div>

                        {request.authorization.type === 'api-key' && (
                            <div className={styles.authFields}>
                                <div className={styles.fieldGroup}>
                                    <label>API Key Name:</label>
                                    <input
                                        type="text"
                                        value={request.authorization.apiKeyName}
                                        onChange={(e) => updateRequest({
                                            authorization: { ...request.authorization, apiKeyName: e.target.value }
                                        })}
                                        placeholder="e.g., X-API-Key, x-goog-api-key"
                                        className={styles.input}
                                        disabled={isLoading}
                                    />
                                </div>
                                <div className={styles.fieldGroup}>
                                    <label>API Key Value:</label>
                                    <input
                                        type="text"
                                        value={request.authorization.apiKey}
                                        onChange={(e) => updateRequest({
                                            authorization: { ...request.authorization, apiKey: e.target.value }
                                        })}
                                        placeholder="Your API Key"
                                        className={styles.input}
                                        disabled={isLoading}
                                    />
                                </div>
                                <div className={styles.fieldGroup}>
                                    <label>Add to:</label>
                                    <select
                                        value={request.authorization.apiKeyLocation}
                                        onChange={(e) => updateRequest({
                                            authorization: { ...request.authorization, apiKeyLocation: e.target.value }
                                        })}
                                        className={styles.select}
                                        disabled={isLoading}
                                    >
                                        <option value="header">Header</option>
                                        <option value="query">Query Params</option>
                                    </select>
                                </div>
                            </div>
                        )}

                        {request.authorization.type === 'bearer' && (
                            <div className={styles.authFields}>
                                <div className={styles.fieldGroup}>
                                    <label>Bearer Token:</label>
                                    <input
                                        type="text"
                                        value={request.authorization.token}
                                        onChange={(e) => updateRequest({
                                            authorization: { ...request.authorization, token: e.target.value }
                                        })}
                                        placeholder="Your Bearer Token"
                                        className={styles.input}
                                        disabled={isLoading}
                                    />
                                </div>
                            </div>
                        )}

                        {request.authorization.type === 'basic' && (
                            <div className={styles.authFields}>
                                <div className={styles.fieldGroup}>
                                    <label>Username:</label>
                                    <input
                                        type="text"
                                        value={request.authorization.username}
                                        onChange={(e) => updateRequest({
                                            authorization: { ...request.authorization, username: e.target.value }
                                        })}
                                        placeholder="Username"
                                        className={styles.input}
                                        disabled={isLoading}
                                    />
                                </div>
                                <div className={styles.fieldGroup}>
                                    <label>Password:</label>
                                    <input
                                        type="password"
                                        value={request.authorization.password}
                                        onChange={(e) => updateRequest({
                                            authorization: { ...request.authorization, password: e.target.value }
                                        })}
                                        placeholder="Password"
                                        className={styles.input}
                                        disabled={isLoading}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}



                {activeTab === 'headers' && (
                    <HeadersTab
                        headers={request.headers}
                        onAdd={() => addKeyValuePair('headers')}
                        onUpdate={(id, field, value) => updateKeyValuePair('headers', id, field, value)}
                        onRemove={(id) => removeKeyValuePair('headers', id)}
                        disabled={isLoading}
                    />
                )}
                {activeTab === 'body' && (
                    <BodyTab
                        body={request.body}
                        onUpdate={(body) => updateRequest({ body })}
                        onAddFormData={addFormDataItem}
                        onUpdateFormData={updateFormDataItem}
                        onRemoveFormData={removeFormDataItem}
                        onFileUpload={handleFileUpload}
                        disabled={isLoading}
                    />
                )}
            </div>

            {/* Response Section */}
            {(response || error) && (
                <div className={styles.responseSection}>
                    <div className={styles.responseContainer}>
                        {/* <h3 className={styles.responseTitle}>
        {error ? '❌ Response (Error)' : (apiResponse?.ok ? '✅ Response (Success)' : '⚠️ Response')}
      </h3> */}

                        {error ? (
                            <div className={styles.errorContainer}>
                                <div className={styles.errorHeader}><strong>⚠️ Error Details:</strong></div>
                                <div className={styles.errorMessage}>{error}</div>
                                <div className={styles.errorActions}>
                                    <button onClick={() => setError(null)} className={styles.clearErrorButton}>Clear Error</button>
                                </div>
                            </div>
                        ) : (
                            apiResponse ? (
                                <ApiResponseViewer
                                    packet={apiResponse}
                                    onCopy={(pkt) => navigator.clipboard.writeText(JSON.stringify(pkt, null, 2))}
                                    onClear={() => { setResponse(null); setApiResponse(null); }}
                                />
                            ) : (
                                <div className={styles.noResponseSection}>
                                    <p>No response captured during performance test.</p>
                                </div>
                            )
                        )}
                    </div>
                </div>
            )}



        </div>
    );
};

// Enhanced Tab Components with disabled states

const ParamsTab = ({ params, onAdd, onUpdate, onRemove, disabled = false }) => (
    <div>
        <h3 className={styles.tabTitle}>Query Parameters</h3>
        <KeyValueTable
            items={params}
            onAdd={onAdd}
            onUpdate={onUpdate}
            onRemove={onRemove}
            addButtonText="Add Query Parameter"
            disabled={disabled}
        />
    </div>
);

const HeadersTab = ({ headers, onAdd, onUpdate, onRemove, disabled = false }) => (
    <div>
        <h3 className={styles.tabTitle}>Request Headers</h3>
        <KeyValueTable
            items={headers}
            onAdd={onAdd}
            onUpdate={onUpdate}
            onRemove={onRemove}
            addButtonText="Add Header"
            disabled={disabled}
        />
    </div>
);

const AuthorizationTab = ({ auth, onUpdate, disabled = false }) => (
    <div>
        <h3 className={styles.tabTitle}>Authorization</h3>
        <div className={styles.authContainer}>
            <div className={styles.formGroup}>
                <label className={styles.label}>Authentication Type</label>
                <select
                    value={auth.type}
                    onChange={(e) => onUpdate({ ...auth, type: e.target.value })}
                    className={styles.select}
                    disabled={disabled}
                >
                    <option value="none">No Authentication</option>
                    <option value="bearer">Bearer Token</option>
                    <option value="basic">Basic Authentication</option>
                    <option value="api-key">API Key</option>
                </select>
            </div>

            {auth.type === 'bearer' && (
                <div className={styles.formGroup}>
                    <label className={styles.label}>Bearer Token</label>
                    <input
                        type="text"
                        value={auth.token || ''}
                        onChange={(e) => onUpdate({ ...auth, token: e.target.value })}
                        placeholder="Enter bearer token"
                        className={styles.input}
                        disabled={disabled}
                    />
                </div>
            )}

            {auth.type === 'basic' && (
                <div className={styles.gridCols2}>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Username</label>
                        <input
                            type="text"
                            value={auth.username || ''}
                            onChange={(e) => onUpdate({ ...auth, username: e.target.value })}
                            placeholder="Enter username"
                            className={styles.input}
                            disabled={disabled}
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Password</label>
                        <input
                            type="password"
                            value={auth.password || ''}
                            onChange={(e) => onUpdate({ ...auth, password: e.target.value })}
                            placeholder="Enter password"
                            className={styles.input}
                            disabled={disabled}
                        />
                    </div>
                </div>
            )}

            {auth.type === 'api-key' && (
                <div className={styles.authContainer}>
                    <div className={styles.gridCols2}>
                        <div className={styles.formGroup}>
                            <label className={styles.label}>Key Name</label>
                            <input
                                type="text"
                                value={auth.apiKeyName || ''}
                                onChange={(e) => onUpdate({ ...auth, apiKeyName: e.target.value })}
                                placeholder="API Key Name (e.g., X-API-Key)"
                                className={styles.input}
                                disabled={disabled}
                            />
                        </div>
                        <div className={styles.formGroup}>
                            <label className={styles.label}>Key Value</label>
                            <input
                                type="text"
                                value={auth.apiKey || ''}
                                onChange={(e) => onUpdate({ ...auth, apiKey })}
                                placeholder="API Key Value"
                                className={styles.input}
                            // disabled={disabled}
                            />
                        </div>
                    </div>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Add Key To</label>
                        <select
                            value={auth.apiKeyLocation || 'header'}
                            onChange={(e) => onUpdate({ ...auth, apiKeyLocation: e.target.value })}
                            className={styles.select}
                            disabled={disabled}
                        >
                            <option value="header">Request Headers</option>
                            <option value="query">Query Parameters</option>
                        </select>
                    </div>
                </div>
            )}
        </div>
    </div>
);

const BodyTab = ({ body, onUpdate, onAddFormData, onUpdateFormData, onRemoveFormData, onFileUpload, disabled = false }) => (
    <div>
        <h3 className={styles.tabTitle}>Request Body</h3>
        <div className={styles.bodyContainer}>
            <div className={styles.formGroup}>
                <label className={styles.label}>Body Content Type</label>
                <select
                    value={body.type}
                    onChange={(e) => onUpdate({ ...body, type: e.target.value })}
                    className={styles.select}
                    disabled={disabled}
                >
                    <option value="none">No Body</option>
                    <option value="form-data">Form Data (multipart/form-data)</option>
                    <option value="json">JSON (application/json)</option>
                    <option value="text">Plain Text (text/plain)</option>
                </select>
            </div>

            {body.type === 'form-data' && (
                <FormDataTable
                    items={body.formData}
                    onAdd={onAddFormData}
                    onUpdate={onUpdateFormData}
                    onRemove={onRemoveFormData}
                    onFileUpload={onFileUpload}
                    disabled={disabled}
                />
            )}

            {body.type === 'json' && (
                <div className={styles.formGroup}>
                    <label className={styles.label}>JSON Content</label>
                    <textarea
                        value={body.jsonData}
                        onChange={(e) => onUpdate({ ...body, jsonData: e.target.value })}
                        placeholder="Enter JSON data..."
                        className={`${styles.textarea} ${styles.jsonTextarea}`}
                        disabled={disabled}
                        rows={10}
                    />
                </div>
            )}

            {body.type === 'text' && (
                <div className={styles.formGroup}>
                    <label className={styles.label}>Text Content</label>
                    <textarea
                        value={body.textData}
                        onChange={(e) => onUpdate({ ...body, textData: e.target.value })}
                        placeholder="Enter text data..."
                        className={styles.textarea}
                        disabled={disabled}
                        rows={6}
                    />
                </div>
            )}
        </div>
    </div>
);

const KeyValueTable = ({ items, onAdd, onUpdate, onRemove, addButtonText, disabled = false }) => (
    <div className={styles.tableContainer}>
        <div className={styles.tableHeader}>
            <div className={styles.checkboxColumn}></div>
            <div className={styles.keyColumn}>Key</div>
            <div className={styles.valueColumn}>Value</div>
            <div className={styles.descriptionColumn}>Description</div>
            <div className={styles.actionColumn}></div>
        </div>

        <div>
            {items.map((item) => (
                <div key={item.id} className={styles.tableRow}>
                    <div>
                        <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={(e) => onUpdate(item.id, 'checked', e.target.checked)}
                            className={styles.checkbox}
                            disabled={disabled}
                        />
                    </div>
                    <div>
                        <input
                            type="text"
                            value={item.key}
                            onChange={(e) => onUpdate(item.id, 'key', e.target.value)}
                            placeholder="Key"
                            className={styles.inputField}
                            disabled={disabled}
                        />
                    </div>
                    <div>
                        <input
                            type="text"
                            value={item.value}
                            onChange={(e) => onUpdate(item.id, 'value', e.target.value)}
                            placeholder="Value"
                            className={styles.inputField}
                            disabled={disabled}
                        />
                    </div>
                    <div>
                        <input
                            type="text"
                            value={item.description}
                            onChange={(e) => onUpdate(item.id, 'description', e.target.value)}
                            placeholder="Description"
                            className={styles.inputField}
                            disabled={disabled}
                        />
                    </div>
                    <div>
                        <button
                            onClick={() => onRemove(item.id)}
                            className={styles.removeButton}
                            disabled={disabled}
                        >
                            <XMarkIcon style={{ width: '16px', height: '16px', color: '#888' }} />
                        </button>
                    </div>
                </div>
            ))}
        </div>

        <div>
            <button onClick={onAdd} className={styles.addButton} disabled={disabled}>
                <PlusIcon style={{ width: '16px', height: '16px', color: '#888' }} />
                {addButtonText}
            </button>
        </div>
    </div>
);

const FormDataTable = ({ items, onAdd, onUpdate, onRemove, onFileUpload, disabled = false }) => (
    <div className={styles.tableContainer}>
        <div className={styles.formDataHeader}>
            <div className={styles.checkboxColumn}></div>
            <div className={styles.keyColumn}>Key</div>
            <div className={styles.valueColumn}>Value</div>
            <div className={styles.descriptionColumn}>Description</div>
            <div className={styles.actionColumn}></div>
        </div>

        <div>
            {items.map((item) => (
                <div key={item.id} className={styles.formDataRow}>
                    <div>
                        <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={(e) => onUpdate(item.id, 'checked', e.target.checked)}
                            className={styles.checkbox}
                            disabled={disabled}
                        />
                    </div>
                    <div>
                        <input
                            type="text"
                            value={item.key}
                            onChange={(e) => onUpdate(item.id, 'key', e.target.value)}
                            placeholder="Key"
                            className={styles.inputField}
                            disabled={disabled}
                        />
                    </div>
                    <div className={styles.valueContainer}>
                        {item.type === 'file' ? (
                            <div className={styles.valueContainer}>
                                {item.value === '' || item.value === 'No file selected' ? (
                                    <label className={styles.fileUploadLabel}>
                                        <span className={styles.fileUploadButton}>Choose File</span>
                                        <input
                                            type="file"
                                            className={styles.hiddenFileInput}
                                            onChange={(e) => onFileUpload(item.id, e.target.files?.[0] || null)}
                                            disabled={disabled}
                                        />
                                    </label>
                                ) : (
                                    <div className={styles.valueContainer}>
                                        <span className={styles.fileName} title={item.value}>
                                            {item?.value?.length > 30 ? `${item?.value?.substring(0, 30)}...` : item.value}
                                        </span>
                                        <button
                                            onClick={() => onUpdate(item.id, 'value', '')}
                                            className={styles.changeButton}
                                            disabled={disabled}
                                        >
                                            Change
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <input
                                type="text"
                                value={item.value}
                                onChange={(e) => onUpdate(item.id, 'value', e.target.value)}
                                placeholder="Value"
                                className={styles.inputField}
                                style={{ flex: 1 }}
                                disabled={disabled}
                            />
                        )}
                        <select
                            value={item.type}
                            onChange={(e) => onUpdate(item.id, 'type', e.target.value)}
                            className={styles.typeSelect}
                            disabled={disabled}
                        >
                            <option value="text">Text</option>
                            <option value="file">File</option>
                        </select>
                    </div>
                    <div>
                        <input
                            type="text"
                            value={item.description}
                            onChange={(e) => onUpdate(item.id, 'description', e.target.value)}
                            placeholder="Description"
                            className={styles.inputField}
                            disabled={disabled}
                        />
                    </div>
                    <div>
                        <button
                            onClick={() => onRemove(item.id)}
                            className={styles.removeButton}
                            disabled={disabled}
                        >
                            <XMarkIcon style={{ width: '16px', height: '16px', color: '#888' }} />
                        </button>
                    </div>
                </div>
            ))}
        </div>

        <div>
            <button onClick={onAdd} className={styles.addButton} disabled={disabled}>
                <PlusIcon style={{ width: '16px', height: '16px', color: '#888' }} />
                Add Form Data
            </button>
        </div>
    </div>
);

// --- Helpers ---
const toHumanBytes = (n) => {
    if (n == null || isNaN(n)) return '—';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0, v = Number(n);
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
};

const statusPillColor = (code) => {
    if (!code) return styles.pillDefault;
    if (code >= 200 && code < 300) return styles.pillSuccess;
    if (code >= 300 && code < 400) return styles.pillRedirect;
    if (code >= 400 && code < 500) return styles.pillClientErr;
    return styles.pillServerErr;
};

// Returns HTML with spans for keys/values; safe because we escape first.
const highlightJSON = (data) => {
    let json = typeof data === 'string' ? data : JSON.stringify(data, null, 2);

    // Escape HTML
    json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    // Keys  -> "key":
    json = json.replace(
        /("(?:\\u[\da-fA-F]{4}|\\[^u]|[^\\"])*")(\s*:)/g,
        '<span class="jsonKey">$1</span>$2'
    );

    // String values -> : "value"
    json = json.replace(
        /(:\s*)"(?:\\u[\da-fA-F]{4}|\\[^u]|[^\\"])*"/g,
        (m) => m.replace(/"((?:\\u[\da-fA-F]{4}|\\[^\\"])*)"/, ': <span class="jsonString">"$1"</span>')
    );

    // Numbers
    json = json.replace(/(:\s*)(-?\d+(?:\.\d+)?(?:e[+\-]?\d+)?)/gi, '$1<span class="jsonNumber">$2</span>');

    // Booleans
    json = json.replace(/(:\s*)(true|false)/gi, '$1<span class="jsonBoolean">$2</span>');

    // null
    json = json.replace(/(:\s*)(null)/gi, '$1<span class="jsonNull">$2</span>');

    return json;
};


// --- Postman-like Response Viewer ---
const ApiResponseViewer = ({ packet, onCopy, onClear }) => {
    const [tab, setTab] = React.useState(packet?.json != null ? 'json' : 'raw');

    const [isCopied, setIsCopied] = useState(false);

    useEffect(() => {
        if (isCopied) {
            const timer = setTimeout(() => {
                setIsCopied(false);
            }, 3000);

            return () => clearTimeout(timer);
        }
    }, [isCopied]);

    const handleCopy = () => {
        onCopy?.(packet.json);
        setIsCopied(true);
    };


    const lengthHeader = packet?.responseHeaders?.['content-length'];
    const byteSize = lengthHeader
        ? parseInt(lengthHeader, 10)
        : (typeof packet?.rawText === 'string' ? new TextEncoder().encode(packet.rawText).length : undefined);



    return (
        <div className={styles.respCard}>
            {/* Header */}
            <div className={styles.respHeader}>
                <div className={styles.left}>
                    <span className={`${styles.statusPill} ${statusPillColor(packet?.status)}`}>
                        {packet?.status ?? '—'} {packet?.statusText || ''}
                    </span>
                    <span className={styles.metaChip}><strong>Time:</strong> {Math.round(packet?.responseTime ?? 0)} ms</span>
                    <span className={styles.metaChip}><strong>Size:</strong> {toHumanBytes(byteSize)}</span>
                </div>
                <div className={styles.right}>
                    <button
            className={`${styles.ghostBtn} ${isCopied ? styles.copied : ''}`}
            onClick={handleCopy}
            title={isCopied ? "Copied!" : "Copy full response JSON"}
            style={{
                transition: 'all 0.2s ease-in-out'
            }}
        >
            <div style={{
                transition: 'transform 0.2s ease-in-out',
                transform: isCopied ? 'scale(1.1)' : 'scale(1)'
            }}>
                {isCopied ? (
                    <CheckIcon style={{ width: '16px', height: '16px', color: '#4ade80' }} />
                ) : (
                    <DocumentDuplicateIcon style={{ width: '16px', height: '16px', color: '#ffff' }} />
                )}
            </div>
            {isCopied ? 'Copied' : 'Copy'}
        </button>

                </div>
            </div>

            {/* URL + Method
            <div className={styles.reqLine}>
                <span className={styles.methodBadge}>{packet?.method || '—'}</span>
                <span className={styles.urlText} title={packet?.url}>{packet?.url}</span>
            </div> */}

            {packet?.error && (
                <div className={styles.errorStrip}>
                    <strong>Error:</strong> {packet.error}
                </div>
            )}

            {/* Tabs */}
            <div className={styles.tabBar}>
                <button
                    className={`${styles.tabBtn} ${tab === 'json' ? styles.tabActive : ''}`}
                    onClick={() => setTab('json')}
                    disabled={packet?.json == null}
                    title={packet?.json == null ? 'No JSON body' : 'Parsed JSON'}
                >
                    JSON
                </button>
                <button
                    className={`${styles.tabBtn} ${tab === 'raw' ? styles.tabActive : ''}`}
                    onClick={() => setTab('raw')}
                >
                    Raw
                </button>
                <button
                    className={`${styles.tabBtn} ${tab === 'headers' ? styles.tabActive : ''}`}
                    onClick={() => setTab('headers')}
                >
                    Headers
                </button>
                <button
                    className={`${styles.tabBtn} ${tab === 'request' ? styles.tabActive : ''}`}
                    onClick={() => setTab('request')}
                >
                    Request
                </button>
            </div>

            {/* Panels */}
            <div className={styles.panel}>
                {/* {tab === 'json' && (
                    <pre className={styles.codeBlock} data-json="true">
                        {JSON.stringify(packet?.json, null, 2)}
                    </pre>
                )} */}
                {tab === 'json' && (
                    <pre className={styles.codeBlock}>
                        <code
                            dangerouslySetInnerHTML={{
                                __html: highlightJSON(packet?.json ?? packet?.rawText ?? '')
                            }}
                        />
                    </pre>
                )}

                {tab === 'raw' && (
                    <pre className={styles.codeBlock}>
                        {typeof packet?.rawText === 'string' ? packet.rawText : JSON.stringify(packet?.rawText, null, 2)}
                    </pre>
                )}
                {tab === 'headers' && (
                    <div className={styles.kvGrid}>
                        {Object.entries(packet?.responseHeaders || {}).map(([k, v]) => (
                            <React.Fragment key={k}>
                                <div className={styles.k}>{k}</div>
                                <div className={styles.v}>{v}</div>
                            </React.Fragment>
                        ))}
                        {Object.keys(packet?.responseHeaders || {}).length === 0 && (
                            <div className={styles.emptyNote}>No response headers</div>
                        )}
                    </div>
                )}
                {tab === 'request' && (
                    <div className={styles.reqPanel}>
                        <div className={styles.reqGroup}>
                            <div className={styles.reqTitle}>Request Headers</div>
                            <div className={styles.kvGrid}>
                                {Object.entries(packet?.requestHeaders || {}).map(([k, v]) => (
                                    <React.Fragment key={k}>
                                        <div className={styles.k}>{k}</div>
                                        <div className={styles.v}>{String(v)}</div>
                                    </React.Fragment>
                                ))}
                                {Object.keys(packet?.requestHeaders || {}).length === 0 && (
                                    <div className={styles.emptyNote}>No request headers</div>
                                )}
                            </div>
                        </div>
                        <div className={styles.reqGroup}>
                            <div className={styles.reqTitle}>Request Body</div>
                            <pre className={styles.codeBlock}>
                                {typeof packet?.requestBodyPreview === 'string'
                                    ? packet.requestBodyPreview
                                    : JSON.stringify(packet?.requestBodyPreview, null, 2)}
                            </pre>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};


export default ApiRequestBuilder;






{/* {(isLoading || performanceMetrics.totalRequests > 0) && (
                <div className={styles.metricsSection}>
                    <h3>📊 Live Performance Metrics</h3>

                    <div className={styles.metricsGrid}>
                        <div className={`${styles.metric} ${styles.primaryMetric}`}>
                            <span className={styles.metricLabel}>Progress</span>
                            <span className={styles.metricValue}>
                                {performanceMetrics.successful + performanceMetrics.failed} / {performanceMetrics.totalRequests}
                            </span>
                            <div className={styles.progressBar}>
                                <div
                                    className={styles.progressFill}
                                    style={{
                                        width: `${((performanceMetrics.successful + performanceMetrics.failed) / Math.max(performanceMetrics.totalRequests,1)) * 100}%`
                                    }}
                                />
                            </div>
                        </div>

                        <div className={`${styles.metric} ${performanceMetrics.successRate >= 95 ? styles.successMetric : performanceMetrics.successRate >= 80 ? styles.warningMetric : styles.errorMetric}`}>
                            <span className={styles.metricLabel}>Success Rate</span>
                            <span className={styles.metricValue}>{performanceMetrics.successRate}%</span>
                        </div>

                        <div className={styles.metric}>
                            <span className={styles.metricLabel}>RPS (Requests/sec)</span>
                            <span className={styles.metricValue}>{performanceMetrics.rps}</span>
                        </div>

                        <div className={styles.metric}>
                            <span className={styles.metricLabel}>Current Batch</span>
                            <span className={styles.metricValue}>
                                {performanceMetrics.currentBatch} / {Math.ceil(batchCount / Math.max(concurrency,1))}
                            </span>
                        </div>
                    </div>

                    <div className={styles.responseTimeGrid}>
                        <div className={styles.metric}>
                            <span className={styles.metricLabel}>Avg Response Time</span>
                            <span className={styles.metricValue}>{performanceMetrics.responseTime.avg}ms</span>
                        </div>
                        <div className={styles.metric}>
                            <span className={styles.metricLabel}>Min Response Time</span>
                            <span className={styles.metricValue}>{performanceMetrics.responseTime.min}ms</span>
                        </div>
                        <div className={styles.metric}>
                            <span className={styles.metricLabel}>Max Response Time</span>
                            <span className={styles.metricValue}>{performanceMetrics.responseTime.max}ms</span>
                        </div>
                        <div className={styles.metric}>
                            <span className={styles.metricLabel}>Current Delay</span>
                            <span className={`${styles.metricValue} ${adaptiveDelay ? styles.adaptiveDelay : ''}`}>
                                {performanceMetrics.currentDelayMs}ms
                                {adaptiveDelay && <span className={styles.adaptiveIndicator}>📈</span>}
                            </span>
                        </div>
                    </div>

                    <div className={styles.statusBreakdown}>
                        <div className={styles.statusGrid}>
                            <div className={styles.statusItem}>
                                <span className={styles.statusLabel}>✅ Successful</span>
                                <span className={styles.statusValue}>{performanceMetrics.successful}</span>
                            </div>
                            <div className={styles.statusItem}>
                                <span className={styles.statusLabel}>❌ Failed</span>
                                <span className={styles.statusValue}>{performanceMetrics.failed}</span>
                            </div>
                            <div className={styles.statusItem}>
                                <span className={styles.statusLabel}>🔄 Retried</span>
                                <span className={styles.statusValue}>{performanceMetrics.retried}</span>
                            </div>
                        </div>
                    </div>

                    <div className={styles.percentilesSection}>
                        <h4>Response Time Percentiles</h4>
                        <div className={styles.percentilesGrid}>
                            {performanceMetrics.latencyPercentiles.map((p) => (
                                <div key={p.percentile} className={styles.percentileItem}>
                                    <span className={styles.percentileLabel}>{p.percentile}</span>
                                    <span className={styles.percentileValue}>{p.value}ms</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {performanceMetrics.statusCodes.length > 0 && (
                        <div className={styles.statusCodesSection}>
                            <h4>Status Codes Distribution</h4>
                            <div className={styles.statusCodesList}>
                                {performanceMetrics.statusCodes.map((status, index) => (
                                    <div key={index} className={styles.statusCodeItem}>
                                        <span
                                            className={styles.statusCodeDot}
                                            style={{ backgroundColor: status.color }}
                                        />
                                        <span className={styles.statusCodeText}>{status.code}</span>
                                        <span className={styles.statusCodeCount}>{status.count}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {isLoading && (
                        <div className={styles.testStatus}>
                            <div className={styles.statusIndicator}>
                                {isPaused ? (
                                    <span className={styles.pausedStatus}>⏸️ Test Paused</span>
                                ) : (
                                    <span className={styles.runningStatus}>▶️ Test Running...</span>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )} */}
