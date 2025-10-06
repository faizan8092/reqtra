import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
// Async Thunk to fetch collections from API
export const fetchCollections = createAsyncThunk('collections/fetch', async () => {
    const res = await fetch('/api/collections');
    if (!res.ok) throw new Error('Failed to fetch collections');
    return await res.json();
});

const collectionSlice = createSlice({
    name: 'collections',
    initialState: {
        data: {},
        loading: false,
        error: null,
        activeRequest: null,
        
    },
    reducers: {
        setActiveRequest: (state, action) => {
            state.activeRequest = action.payload;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchCollections.pending, (state) => {
                state.loading = true;
                state.error = null;
            })
            .addCase(fetchCollections.fulfilled, (state, action) => {
                state.data = action.payload;
                state.loading = false;
            })
            .addCase(fetchCollections.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            });
    },
});


export const { setActiveRequest } = collectionSlice.actions;
export default collectionSlice.reducer;
