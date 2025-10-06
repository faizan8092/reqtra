
import { createSlice } from '@reduxjs/toolkit';

const apiSlice = createSlice({
  name: 'api',
  initialState: {
    requests: [],
    loading: false,
    error: null,
  },
  reducers: {
    addRequest: (state, action) => {
      state.requests.push(action.payload);
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    clearRequests: (state) => {
      state.requests = [];
    }
  },
});

export const { addRequest, setLoading, setError, clearRequests } = apiSlice.actions;
export default apiSlice.reducer;
