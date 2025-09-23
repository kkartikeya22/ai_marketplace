import React, { useEffect, useState } from 'react'
import { PropagateLoader } from 'react-spinners'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { admin_login, messageClear } from '../../store/Reducers/authReducer'
const AdminLogin = () => {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const { loader, errorMessage, successMessage } = useSelector(state => state.auth)
    const [state, setSatate] = useState({
        email: '',
        password: ''
    })
    const inputHandle = (e) => {
        setSatate({
            ...state,
            [e.target.name]: e.target.value
        })
    }
    const submit = (e) => {
        e.preventDefault()
        dispatch(admin_login(state))
    }
    const overrideStyle = {
        display: 'flex',
        margin: '0 auto',
        height: '24px',
        justifyContent: 'center',
        alignItems: "center"
    }
    useEffect(() => {
        if (errorMessage) {
            toast.error(errorMessage)
            dispatch(messageClear())
        }
        if (successMessage) {
            toast.success(successMessage)
            dispatch(messageClear())
            navigate('/')
        }
    }, [errorMessage, successMessage])
    return (
        <div className="min-w-screen min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-cyan-100 flex justify-center items-center">
            <div className="w-[350px] text-gray-700 p-4">
                <div className="bg-white shadow-lg rounded-2xl p-6 border border-purple-100">
                    {/* Logo */}
                    <div className="h-[70px] flex justify-center items-center">
                        <div className="w-[180px] h-[50px]">
                            <img className="w-full h-full object-contain" src="/images/logo.png" alt="image" />
                        </div>
                    </div>

                    {/* Form */}
                    <form onSubmit={submit} className="mt-4">
                        {/* Email */}
                        <div className="flex flex-col w-full gap-1 mb-3">
                            <label htmlFor="email" className="text-sm font-medium text-gray-600">Email</label>
                            <input
                                onChange={inputHandle}
                                value={state.email}
                                type="text"
                                name="email"
                                id="email"
                                placeholder="you@example.com"
                                required
                                className="px-3 py-2 rounded-xl border border-purple-200 bg-gradient-to-r from-pink-50 to-purple-100 text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition"
                            />
                        </div>

                        {/* Password */}
                        <div className="flex flex-col w-full gap-1 mb-5">
                            <label htmlFor="password" className="text-sm font-medium text-gray-600">Password</label>
                            <input
                                onChange={inputHandle}
                                value={state.password}
                                type="password"
                                name="password"
                                id="password"
                                placeholder="••••••••"
                                required
                                className="px-3 py-2 rounded-xl border border-cyan-200 bg-gradient-to-r from-blue-50 to-cyan-100 text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition"
                            />
                        </div>

                        {/* Button */}
                        <button
                            disabled={loader ? true : false}
                            className="w-full bg-gradient-to-r from-purple-400 to-blue-400 hover:shadow-lg hover:shadow-blue-200 text-white font-semibold rounded-xl px-7 py-2 mb-3 transition"
                        >
                            {loader ? <PropagateLoader color="#fff" cssOverride={overrideStyle} /> : 'Login'}
                        </button>
                    </form>
                </div>
            </div>
        </div>

    )
}

export default AdminLogin