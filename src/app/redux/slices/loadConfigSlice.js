// redux/slices/loadConfigSlice.js
import { createSlice } from '@reduxjs/toolkit';

// Initial state
const initialState = {
  totalUsers: 500,
  duration: 5,
  rampupTime: '1m',
  rampupSteps: '3',
};

const loadConfigSlice = createSlice({
  name: 'loadConfig',
  initialState,
  reducers: {
    setLoadConfig: (state, action) => {
      state.totalUsers = action.payload.totalUsers;
      state.duration = action.payload.duration;
      state.rampupTime = action.payload.rampupTime;
      state.rampupSteps = action.payload.rampupSteps;
    },
    resetLoadConfig: () => initialState,
  },
});

export const { setLoadConfig, resetLoadConfig } = loadConfigSlice.actions;

export default loadConfigSlice.reducer;
