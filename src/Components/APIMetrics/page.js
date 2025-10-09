'use client'
import React from 'react';
import styles from './APIMetrics.module.css';
import { useSelector, shallowEqual } from 'react-redux';
import {
    ChartBarIcon,
    CheckCircleIcon,
    BoltIcon,
    XCircleIcon,
    ClockIcon,
    ArrowPathIcon
} from '@heroicons/react/24/outline';

const APIMetrics = () => {
    // Helper function to calculate completion percentage
const metrics = useSelector((s) => s.perfMetrics, shallowEqual);

//   if (!metrics || metrics.totalRequests === 0) return <div>No metrics yet.</div>;

 // const done = metrics.successful + metrics.failed;
//   console.log(metrics)
    

    // Example usage with sample data
    // const data = {
    //     totalRequests: 100,
    //     successful: 50,
    //     failed: 50,
    //     rps: 6.4,
    //     responseTime: {
    //         avg: 132,
    //         min: 98,
    //         max: 821
    //     },
    //     successRate: 91.6,
    //     latencyPercentiles: [
    //         { percentile: 'P50', value: 120 },
    //         { percentile: 'P90', value: 320 },
    //         { percentile: 'P95', value: 460 },
    //         { percentile: 'P99', value: 700 }
    //     ],
    //     responseTimeHistory: [50, 45, 38, 52, 46, 51, 49, 55, 48, 58],
    //     rpsHistory: [6.2, 6.5, 6.1, 6.8, 6.4],
    //     statusCodes: [
    //         { code: '200 OK', count: 90, color: '#06be00ff' },
    //         { code: '201 Created', count: 15, color: '#8b5cf6' },
    //         { code: '404 Not Found', count: 10, color: '#ef4444' },
    //         { code: '304 Not Modified', count: 5, color: '#f59e0b' },
    //         { code: '500 Server Error', count: 0, color: '#6b7280' }

    //     ]
    // };
    var data = metrics;

    const getCompletionPercentage = () => {
        return ((data.successful / data.totalRequests) * 100).toFixed(0);
    };

    // Helper function to calculate individual metric progress
    const getMetricProgress = (current, max) => {
        return Math.min((current / max) * 100, 100);
    };

    // Helper function to format numbers
    const formatNumber = (num) => {
        if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'k';
        }
        return num.toString();
    };

    // Helper function to create SVG path for line chart
    const createPath = (points, width, height) => {
        const maxValue = Math.max(...points);
        const minValue = Math.min(...points);
        const range = maxValue - minValue || 1;

        const pathData = points.map((point, index) => {
            const x = (index / (points.length - 1)) * width;
            const y = height - ((point - minValue) / range) * height;
            return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
        }).join(' ');

        return pathData;
    };

    // Helper function to create circular progress
    const createCircularProgress = (percentage, radius = 45) => {
        const circumference = 2 * Math.PI * radius;
        const strokeDashoffset = circumference - (percentage / 100) * circumference;
        //console.log(typeof strokeDashoffset)

        return {
            circumference,
            strokeDashoffset
        };
    };

    const completionPercentage = getCompletionPercentage();
    const circularProgress = createCircularProgress(completionPercentage);

    // Calculate max values for progress bars
    const maxRequests = Math.max(data.totalRequests, 200); // or set a fixed max
    const maxRps = Math.max(data.rps, 10); // or set a fixed max
    const maxResponseTime = Math.max(data.responseTime.avg, 500); // or set a fixed max

    return (
        <div className={styles.dashboard}>
            <div className={styles.header}>
                
                <span className={`${styles.status} ${styles.ready}`}>● Ready</span>
            </div>

            {/* Completion Status */}
            <div className={styles.completionSection}>
                <div className={styles.completionHeader}>
                    <span>Completion Status</span>
                    <span>{data.successful} of {data.totalRequests} Requests Completed ({completionPercentage}%)</span>
                </div>
                <div className={styles.progressBar}>
                    <div
                        className={styles.progressFill}
                        style={{ width: `${completionPercentage}%` }}
                    ></div>
                </div>
            </div>

            {/* Metrics Cards */}
            <div className={styles.metricsGrid}>
                <div className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span>Total Requests</span>
                        <ChartBarIcon className={styles.heroIcon} />
                    </div>
                    <div className={styles.metricValue}>{data.totalRequests}</div>
                    <div className={styles.metricProgressBar}>
                        <div
                            className={styles.metricProgressFill}
                            style={{
                                width: `${getMetricProgress(data.totalRequests, maxRequests)}%`,
                                backgroundColor: '#8b5cf6'
                            }}
                        ></div>
                    </div>
                </div>

                <div className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span>Successful</span>
                        <CheckCircleIcon className={`${styles.heroIcon} ${styles.iconSuccess}`} />
                    </div>
                    <div className={styles.metricValue}>{data.successful}</div>
                    <div className={styles.metricProgressBar}>
                        <div
                            className={styles.metricProgressFill}
                            style={{
                                width: `${getMetricProgress(data.successful, data.totalRequests)}%`,
                                backgroundColor: '#10b981'
                            }}
                        ></div>
                    </div>
                </div>

                <div className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span>RPS</span>
                        <BoltIcon className={`${styles.heroIcon} ${styles.iconWarning}`} />
                    </div>
                    <div className={styles.metricValue}>{data.rps} req/s</div>
                    {/* <div className={styles.metricProgressBar}>
                        <div
                            className={styles.metricProgressFill}
                            style={{
                                width: `${getMetricProgress(data.rps, maxRps)}%`,
                                backgroundColor: '#f59e0b'
                            }}
                        ></div>
                    </div> */}
                    <div className={styles.miniChart}>
                        <svg width="100%" height="30" viewBox="0 0 100 30">
                            <path
                                d={createPath(data.rpsHistory || [6.2, 6.5, 6.1, 6.8, 6.4], 100, 30)}
                                stroke="#8b5cf6"
                                strokeWidth="2"
                                fill="none"
                            />
                        </svg>
                    </div>
                </div>

                <div className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span>Failed</span>
                        <XCircleIcon className={`${styles.heroIcon} ${styles.iconError}`} />
                    </div>
                    <div className={styles.metricValue}>{data.failed}</div>
                    <div className={styles.metricProgressBar}>
                        <div
                            className={styles.metricProgressFill}
                            style={{
                                width: `${getMetricProgress(data.failed, data.totalRequests)}%`,
                                backgroundColor: '#ef4444'
                            }}
                        ></div>
                    </div>
                </div>

                <div className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span>Response Time</span>
                        <ClockIcon className={`${styles.heroIcon} ${styles.iconWarning}`} />
                    </div>
                    <div className={styles.metricValue}>{data.responseTime.avg}ms</div>
                    <div className={styles.metricProgressBar}>
                        <div
                            className={styles.metricProgressFill}
                            style={{
                                width: `${getMetricProgress(data.responseTime.avg, maxResponseTime)}%`,
                                backgroundColor: '#06b6d4'
                            }}
                        ></div>
                    </div>
                    <div className={styles.responseTimeRange}>
                        <span className={styles.minTime}>Min: {data.responseTime.min}ms</span>
                        <span className={styles.maxTime}>Max: {data.responseTime.max}ms</span>
                    </div>
                </div>

                <div className={styles.metricCard}>
                    <div className={styles.metricHeader}>
                        <span>Success Rate</span>
                    </div>
                    <div className={styles.circularProgress}>
                        <svg width="100" height="100" viewBox="0 0 100 100">
                            <circle
                                cx="50"
                                cy="50"
                                r="45"
                                stroke="#2a2d3a"
                                strokeWidth="8"
                                fill="transparent"
                            />
                            <circle
                                cx="50"
                                cy="50"
                                r="45"
                                stroke="#10b981"
                                strokeWidth="8"
                                fill="transparent"
                                strokeLinecap="round"
                                strokeDasharray={circularProgress.circumference}
                                strokeDashoffset={circularProgress.strokeDashoffset}
                                transform="rotate(-90 50 50)"
                            />
                            <text
                                x="50"
                                y="55"
                                textAnchor="middle"
                                className={styles.progressText}
                            >
                                {((data.successful / data.totalRequests) * 100) % 1 === 0 
    ? (data.successful / data.totalRequests * 100).toFixed(0) 
    : (data.successful / data.totalRequests * 100).toFixed(2)
}%
                            </text>
                        </svg>
                    </div>
                </div>
            </div>

            {/* Latency Percentiles */}
            <div className={styles.latencySection}>
                <h3>Latency Percentiles</h3>
                <div className={styles.latencyBars}>
                    {data.latencyPercentiles.map((item, index) => (
                        <div key={index} className={styles.latencyBar}>
                            <div className={styles.latencyLabel}>
                                <span>{item.percentile}</span>
                                <span>{item.value}ms</span>
                            </div>
                            <div className={styles.latencyProgress}>
                                <div
                                    className={`${styles.latencyFill} ${styles[`latency${item.percentile.replace('P', '')}`]}`}
                                    style={{ width: `${(item.value / Math.max(...data.latencyPercentiles.map(p => p.value))) * 100}%` }}
                                ></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Response Time Chart */}
            <div className={styles.chartSection}>
                <div className={styles.chartHeader}>
                    <h3>Response Time Over Time</h3>
                    <div className={styles.chartControls}>
                        <button className={styles.chartBtn}>Last 10 Requests</button>
                        <button className={styles.chartBtn}>Full Test</button>
                    </div>
                </div>
                <div className={styles.chart}>
                    <svg width="100%" height="200" viewBox="0 0 400 200">
                        <defs>
                            <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                                <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                            </linearGradient>
                        </defs>

                        {/* Grid lines */}
                        {[0, 1, 2, 3, 4].map(i => (
                            <line
                                key={i}
                                x1="0"
                                y1={i * 40}
                                x2="400"
                                y2={i * 40}
                                stroke="#2a2d3a"
                                strokeWidth="1"
                                opacity="0.3"
                            />
                        ))}

                        {/* Chart line */}
                        <path
                            d={createPath(data.responseTimeHistory, 400, 160)}
                            stroke="#10b981"
                            strokeWidth="3"
                            fill="none"
                        />

                        {/* Area fill */}
                        <path
                            d={`${createPath(data.responseTimeHistory, 400, 160)} L 400 160 L 0 160 Z`}
                            fill="url(#gradient)"
                        />

                        {/* Y-axis labels */}
                        <text x="10" y="20" fill="#6b7280" fontSize="12">80ms</text>
                        <text x="10" y="60" fill="#6b7280" fontSize="12">60ms</text>
                        <text x="10" y="100" fill="#6b7280" fontSize="12">40ms</text>
                        <text x="10" y="140" fill="#6b7280" fontSize="12">20ms</text>

                        {/* X-axis labels */}
                        <text x="50" y="185" fill="#6b7280" fontSize="12">0s</text>
                        <text x="150" y="185" fill="#6b7280" fontSize="12">5s</text>
                        <text x="250" y="185" fill="#6b7280" fontSize="12">10s</text>
                        <text x="350" y="185" fill="#6b7280" fontSize="12">15s</text>
                    </svg>
                </div>
            </div>

            {/* Status Codes */}
            <div className={styles.statusSection}>
                <div className={styles.statusHeader}>
                    <h3>Status Codes</h3>
                    <span>Total: {data.totalRequests}</span>
                </div>
                <div className={styles.statusChart}>
                    <div className={styles.donutChart}>
                        <svg width="120" height="120" viewBox="0 0 120 120">
                            {data.statusCodes.map((status, index) => {
                                const percentage = (status.count / data.totalRequests) * 100;
                                const angle = (percentage / 100) * 360;
                                const prevAngles = data.statusCodes.slice(0, index).reduce((sum, s) => sum + ((s.count / data.totalRequests) * 360), 0);

                                return (
                                    <g key={status.code}>
                                        <path
                                            d={`M 60 60 L 60 15 A 45 45 0 ${angle > 180 ? 1 : 0} 1 ${60 + 45 * Math.sin((prevAngles + angle) * Math.PI / 180)
                                                } ${60 - 45 * Math.cos((prevAngles + angle) * Math.PI / 180)
                                                } Z`}
                                            fill={status.color}
                                            transform={`rotate(${prevAngles} 60 60)`}
                                        />
                                    </g>
                                );
                            })}
                            <circle cx="60" cy="60" r="25" fill="#1a1d29" />
                            <text x="60" y="55" textAnchor="middle" fill="white" fontSize="12" fontWeight="bold">Total</text>
                            <text x="60" y="70" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">{data.totalRequests}</text>
                        </svg>
                    </div>
                    <div className={styles.statusLegend}>
                        {data.statusCodes.map((status, index) => (
                            <div key={status.code} className={styles.statusItem}>
                                <div
                                    className={styles.statusColor}
                                    style={{ backgroundColor: status.color }}
                                ></div>
                                <span className={styles.statusCode}>{status.code}</span>
                                <span className={styles.statusCount}>({status.count})</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Run Again Button */}
            <button className={styles.runButton}>
                <ArrowPathIcon className={styles.buttonIcon} />
                Run Again
            </button>
        </div>
    );
};

export default APIMetrics;
