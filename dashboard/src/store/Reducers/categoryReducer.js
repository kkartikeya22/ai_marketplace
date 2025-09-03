import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'
import { api_url } from '../../utils/utils'

export const categoryAdd = createAsyncThunk(
    'category/categoryAdd',
    async ({ name, image }, { rejectWithValue, fulfillWithValue, getState }) => {
        const token = getState().auth.token
        const config = {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        }
        try {
            const formData = new FormData()
            formData.append('name', name)
            formData.append('image', image)
            const { data } = await axios.post(`${api_url}/api/category-add`, formData, config)
            return fulfillWithValue(data)
        } catch (error) {
            return rejectWithValue(error.response.data)
        }
    }
)

export const get_category = createAsyncThunk(
    'category/get_category',
    async ({ parPage, page, searchValue }, { rejectWithValue, fulfillWithValue, getState }) => {
        const token = getState().auth.token
        const config = {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        }
        try {
            const { data } = await axios.get(`${api_url}/api/category-get?page=${page}&&searchValue=${searchValue}&&parPage=${parPage}`, config)
            return fulfillWithValue(data)
        } catch (error) {
            return rejectWithValue(error.response.data)
        }
    }
)

export const categoryUpdate = createAsyncThunk(
    'category/categoryUpdate',
    async ({ id, name, image }, { rejectWithValue, fulfillWithValue, getState }) => {
        const token = getState().auth.token
        const config = { headers: { Authorization: `Bearer ${token}` } }
        try {
            const formData = new FormData()
            formData.append('id', id)
            formData.append('name', name)
            if (image) formData.append('image', image)
            const { data } = await axios.put(`${api_url}/api/category-update`, formData, config)
            return fulfillWithValue(data)
        } catch (error) {
            return rejectWithValue(error.response.data)
        }
    }
)

export const categoryDelete = createAsyncThunk(
    'category/categoryDelete',
    async (id, { rejectWithValue, fulfillWithValue, getState }) => {
        const token = getState().auth.token
        const config = { headers: { Authorization: `Bearer ${token}` } }
        try {
            const { data } = await axios.delete(`${api_url}/api/category-delete/${id}`, config)
            return fulfillWithValue({ data, id })
        } catch (error) {
            return rejectWithValue(error.response.data)
        }
    }
)

export const categoryReducer = createSlice({
    name: 'category',
    initialState: {
        successMessage: '',
        errorMessage: '',
        loader: false,
        categorys: [],
        totalCategory: 0
    },
    reducers: {
        messageClear: (state, _) => {
            state.errorMessage = ''
            state.successMessage = ''
        }
    },
    extraReducers: {
        // Add Category
        [categoryAdd.pending]: (state) => { state.loader = true },
        [categoryAdd.rejected]: (state, { payload }) => { state.loader = false; state.errorMessage = payload.error },
        [categoryAdd.fulfilled]: (state, { payload }) => {
            state.loader = false
            state.successMessage = payload.message
            state.categorys.push(payload.category)
        },

        // Get Categories
        [get_category.fulfilled]: (state, { payload }) => {
            state.totalCategory = payload.totalCategory
            state.categorys = payload.categorys
        },

        // Update Category
        [categoryUpdate.pending]: (state) => { state.loader = true },
        [categoryUpdate.rejected]: (state, { payload }) => { state.loader = false; state.errorMessage = payload.error },
        [categoryUpdate.fulfilled]: (state, { payload }) => {
            state.loader = false
            state.successMessage = payload.message
            state.categorys = state.categorys.map(cat => cat._id === payload.category._id ? payload.category : cat)
        },

        // Delete Category
        [categoryDelete.pending]: (state) => { state.loader = true },
        [categoryDelete.rejected]: (state, { payload }) => { state.loader = false; state.errorMessage = payload.error },
        [categoryDelete.fulfilled]: (state, { payload }) => {
            state.loader = false
            state.successMessage = 'Category deleted successfully'
            state.categorys = state.categorys.filter(cat => cat._id !== payload.id)
        }
    }
})

export const { messageClear } = categoryReducer.actions
export default categoryReducer.reducer