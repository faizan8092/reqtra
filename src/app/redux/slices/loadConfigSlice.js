// redux/slices/loadConfigSlice.js
import { createSlice } from '@reduxjs/toolkit';

// Initial state
const initialState = {
  totalUsers: 1,
  concurrency_level: 1,
  rampupTimeOut: '1m',
  rampupSteps: '3',
};

const loadConfigSlice = createSlice({
  name: 'loadConfig',
  initialState,
  reducers: {
    setLoadConfig: (state, action) => {
      state.totalUsers = action.payload.totalUsers;
      state.concurrency_level = action.payload.concurrency_level;
      state.rampupTimeOut = action.payload.rampupTimeOut;
      state.rampupSteps = action.payload.rampupSteps;
    },
    resetLoadConfig: () => initialState,
  },
});

export const { setLoadConfig, resetLoadConfig } = loadConfigSlice.actions;

export default loadConfigSlice.reducer;
