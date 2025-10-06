import { configureStore } from '@reduxjs/toolkit';
import apiReducer from './slices/apiSlices';
import collectionsReducer from './slices/collectionSlice';
import perfMetrics from './slices/perfMetricsSlice';
import loadConfigReducer from './slices/loadConfigSlice'




const store = configureStore({
  reducer: {
    api: apiReducer,
    collections: collectionsReducer,
    perfMetrics,
    loadConfig: loadConfigReducer,
  },
});

export default store;
