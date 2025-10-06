import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  totalRequests: 0,
  successful: 0,
  failed: 0,
  retried: 0,
  rps: 0,
  currentBatch: 0,
  responseTime: { avg: 0, min: 0, max: 0 },
  successRate: 0,
  latencyPercentiles: [
    { percentile: 'P50', value: 0 },
    { percentile: 'P90', value: 0 },
    { percentile: 'P95', value: 0 },
    { percentile: 'P99', value: 0 },
  ],
  responseTimeHistory: [],
  rpsHistory: [],
  statusCodes: [],
  currentDelayMs: 0,
};

const slice = createSlice({
  name: 'perfMetrics',
  initialState,
  reducers: {
    setMetrics: (_, action) => action.payload,
    resetMetrics: () => initialState,
  },
});

export const { setMetrics, resetMetrics } = slice.actions;
export default slice.reducer;
