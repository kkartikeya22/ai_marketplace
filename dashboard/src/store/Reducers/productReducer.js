import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'
import { api_url } from '../../utils/utils'

export const add_product = createAsyncThunk(
    'product/add_product',
    async (product, { rejectWithValue, fulfillWithValue, getState }) => {
        const token = getState().auth.token
        const config = {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        }
        try {
            const { data } = await axios.post(`${api_url}/api/product-add`, product, config)
            return fulfillWithValue(data)
        } catch (error) {
            return rejectWithValue(error.response.data)
        }
    }
)

export const delete_product = createAsyncThunk(
    'product/delete_product',
    async (productId, { rejectWithValue, fulfillWithValue, getState }) => {
        const token = getState().auth.token
        const config = {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        }
        try {
            const { data } = await axios.delete(`${api_url}/api/product-delete/${productId}`, config)
            return fulfillWithValue({ ...data, productId })
        } catch (error) {
            return rejectWithValue(error.response.data)
        }
    }
)


export const update_product = createAsyncThunk(
    'product/updateProduct',
    async (product, { rejectWithValue, fulfillWithValue, getState }) => {
        const token = getState().auth.token
        const config = {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        }
        try {
            const { data } = await axios.post(`${api_url}/api/product-update`, product, config)
            return fulfillWithValue(data)
        } catch (error) {
            return rejectWithValue(error.response.data)
        }
    }
)

export const product_image_update = createAsyncThunk(
    'product/product_image_update',
    async ({ oldImage, newImage, productId }, { rejectWithValue, fulfillWithValue, getState }) => {
        const token = getState().auth.token
        const config = {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        }
        try {
            const formData = new FormData()
            formData.append('oldImage', oldImage)
            formData.append('newImage', newImage)
            formData.append('productId', productId)
            const { data } = await axios.post(`${api_url}/api/product-image-update`, formData, config)
            return fulfillWithValue(data)
        } catch (error) {
            return rejectWithValue(error.response.data)
        }
    }
)

export const get_products = createAsyncThunk(
    'product/get_products',
    async ({ parPage, page, searchValue }, { rejectWithValue, fulfillWithValue, getState }) => {
        const token = getState().auth.token
        const config = {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        }
        try {
            const { data } = await axios.get(
                `${api_url}/api/products-get?page=${page}&&searchValue=${searchValue}&&parPage=${parPage}`,
                config
            )

            // 👀 Debugging log to see full backend response
            console.log("Fetched Products Response:", data)

            // ✅ data has { totalProduct, products, insights }
            return fulfillWithValue({
                totalProduct: data.totalProduct,
                products: data.products,
                insights: data.insights
            })
        } catch (error) {
            console.error("Error fetching products:", error.response?.data || error.message)
            return rejectWithValue(error.response?.data || error.message)
        }
    }
)


export const get_product = createAsyncThunk(
    'product/get_product',
    async (productId, { rejectWithValue, fulfillWithValue, getState }) => {
        const token = getState().auth.token;
        const config = {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        };

        try {
            const { data } = await axios.get(`${api_url}/api/product-get/${productId}`, config);

            // Return all relevant data
            return fulfillWithValue({
                product: data.product,
                reviews: data.reviews,
                orders: data.orderSummary,
                insights: data.insights,
            });
        } catch (error) {
            console.error('❌ Error fetching product:', error.response?.data || error.message);
            return rejectWithValue(error.response?.data || { message: error.message });
        }
    }
);



export const productReducer = createSlice({
    name: 'product',
    initialState: {
        successMessage: '',
        errorMessage: '',
        loader: false,
        products: [],
        product: '',
        totalProduct: 0,
        insights: '',
        product: {},           // single product object
        productReviews: [],    // reviews for selected product
        productOrders: [],     // orders for selected product
        productInsights: '',  
    },
    reducers: {
        messageClear: (state, _) => {
            state.errorMessage = ""
            state.successMessage = ""
        }
    },
    extraReducers: {
        // ✅ Add Product
        [add_product.pending]: (state, _) => {
            state.loader = true
        },
        [add_product.rejected]: (state, { payload }) => {
            state.loader = false
            state.errorMessage = payload.error
        },
        [add_product.fulfilled]: (state, { payload }) => {
            state.loader = false
            state.successMessage = payload.message
        },

        // ✅ Get Products
        [get_products.pending]: (state) => {
            state.loader = true
        },
        [get_products.rejected]: (state, { payload }) => {
            state.loader = false
            state.errorMessage = payload?.error
        },
        [get_products.fulfilled]: (state, { payload }) => {
            state.loader = false
            state.totalProduct = payload.totalProduct
            state.products = payload.products
            state.insights = payload.insights   
            console.log("Reducer get_products.fulfilled payload:", payload)
        },

        // ✅ Get Single Product
        [get_product.pending]: (state) => {
            state.loader = true
        },
        [get_product.rejected]: (state, { payload }) => {
            state.loader = false
            state.errorMessage = payload?.error
        },
        [get_product.fulfilled]: (state, { payload }) => {
            state.loader = false
            state.product = payload.product;
            state.productReviews = payload.reviews;
            state.productInsights = payload.insights;

            console.log('✅ Product loaded in reducer:', payload.product);
            console.log('🔹 Reviews:', payload.reviews.length);
            console.log('🔹 Insights preview:', payload.insights?.slice(0, 200));
        },

        // ✅ Update Product
        [update_product.pending]: (state, _) => {
            state.loader = true
        },
        [update_product.rejected]: (state, { payload }) => {
            state.loader = false
            state.errorMessage = payload.error
        },
        [update_product.fulfilled]: (state, { payload }) => {
            state.loader = false
            state.product = payload.product
            state.successMessage = payload.message
        },

        // ✅ Product Image Update
        [product_image_update.pending]: (state) => {
            state.loader = true
        },
        [product_image_update.rejected]: (state, { payload }) => {
            state.loader = false
            state.errorMessage = payload.error
        },
        [product_image_update.fulfilled]: (state, { payload }) => {
            state.loader = false
            state.product = payload.product
            state.successMessage = payload.message
        },

        // ✅ Delete Product
        [delete_product.pending]: (state) => {
            state.loader = true
        },
        [delete_product.rejected]: (state, { payload }) => {
            state.loader = false
            state.errorMessage = payload.error
        },
        [delete_product.fulfilled]: (state, { payload }) => {
            state.loader = false
            state.successMessage = payload.message
            state.products = state.products.filter(p => p._id !== payload.productId)
        },
    }
})


export const { messageClear } = productReducer.actions
export default productReducer.reducer