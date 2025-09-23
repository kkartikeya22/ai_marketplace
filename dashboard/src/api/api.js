import axios from 'axios'
const api = axios.create({
    baseURL: 'https://ai-marketplace-backend-e3en.onrender.com/api'
})
export default api