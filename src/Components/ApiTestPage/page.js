'use client';

import React, { useState } from 'react';


import LoadConfigurationPanel from '../LoadConfigurationPanel/page';
import ApiRequestBuilder from '../ApiRequestBuilder/page';

export default function ApiTestPage() {
    const [currentRequest, setCurrentRequest] = useState(null);

    const handleRequestChange = (request) => {
        setCurrentRequest(request);
        //console.log('Request updated:', request);
    };

    const handleSendRequest = async (request) => {
        //console.log('Sending request:', request);

        try {
            const response = await fetch('/api/proxy', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(request)
            });

            const data = await response.json();
            return data;
        } catch (error) {
            throw new Error(`API call failed: ${error.message}`);
        }
    };

    return (
        <div style={{ backgroundColor: '#1f2937', padding: '32px',height:'calc(100svh - 136px)',overflowX:'auto !important',scrollbarWidth:'none', width:'100%'  }}>
            <div >
                

                <ApiRequestBuilder
                    onRequestChange={handleRequestChange}
                    onSendRequest={handleSendRequest}
                />
                <LoadConfigurationPanel />

                {currentRequest && (
                    <div></div>
                    // <div style={{
                    //     marginTop: '32px',
                    //     padding: '16px',
                    //     backgroundColor: '#374151',
                    //     borderRadius: '8px'
                    // }}>
                    //     <h2 style={{
                    //         color: 'white',
                    //         fontSize: '18px',
                    //         fontWeight: '600',
                    //         marginBottom: '16px'
                    //     }}>
                    //         Current Request Configuration:
                    //     </h2>
                    //     <pre style={{
                    //         color: '#d1d5db',
                    //         fontSize: '14px',
                    //         overflow: 'auto',
                    //         maxHeight: '400px',
                    //         whiteSpace: 'pre-wrap'
                    //     }}>
                    //         {JSON.stringify(currentRequest, null, 2)}
                    //     </pre>
                    // </div>
                )}
            </div>
        </div>
    );
}
