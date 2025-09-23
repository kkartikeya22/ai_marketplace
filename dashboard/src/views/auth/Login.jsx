import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AiOutlineGooglePlus, AiOutlineGithub } from 'react-icons/ai'
import { FiFacebook } from 'react-icons/fi'
import { CiTwitter } from 'react-icons/ci'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import { PropagateLoader } from 'react-spinners'
import { overrideStyle } from '../../utils/utils'
import { messageClear, seller_login } from '../../store/Reducers/authReducer'
const Login = () => {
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
        dispatch(seller_login(state))
    }
    useEffect(() => {
        if (successMessage) {
            toast.success(successMessage)
            dispatch(messageClear())
            navigate('/')
        }
        if (errorMessage) {
            toast.error(errorMessage)
            dispatch(messageClear())
        }
    }, [successMessage, errorMessage])
    return (
        <div className="min-w-screen min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-cyan-100 flex justify-center items-center">
            <div className="w-[360px] text-gray-700 p-4">
                <div className="bg-white shadow-lg rounded-2xl p-6 border border-purple-100">

                    {/* Header */}
                    <h2 className="text-2xl font-semibold mb-2 text-gray-800">Welcome to e-commerce</h2>
                    <p className="text-sm text-gray-600 mb-4">Please signin to your account and start your business</p>

                    {/* Form */}
                    <form onSubmit={submit}>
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

                        {/* Login Button */}
                        <button
                            disabled={loader}
                            className="w-full bg-gradient-to-r from-purple-400 to-blue-400 hover:shadow-lg hover:shadow-blue-200 text-white font-semibold rounded-xl px-7 py-2 mb-3 transition"
                        >
                            {loader ? <PropagateLoader color="#fff" cssOverride={overrideStyle} /> : 'Login'}
                        </button>

                        {/* Signup link */}
                        <div className="flex items-center justify-center mb-3 gap-2 text-sm text-gray-600">
                            <p>Don't have an account? <Link to='/register' className="text-purple-500 hover:underline">Signup here</Link></p>
                        </div>

                        {/* Divider */}
                        <div className="w-full flex justify-center items-center mb-3 gap-2 text-gray-400">
                            <div className="w-[45%] h-[1px] bg-gray-300"></div>
                            <span className="text-sm">Or</span>
                            <div className="w-[45%] h-[1px] bg-gray-300"></div>
                        </div>

                        {/* Social Login */}
                        <div className="flex justify-center items-center gap-3">
                            <div className="w-[40px] h-[40px] flex rounded-full bg-orange-400 hover:shadow-lg hover:shadow-orange-300 justify-center cursor-pointer items-center transition">
                                <AiOutlineGooglePlus className="text-white" />
                            </div>
                            <div className="w-[40px] h-[40px] flex rounded-full bg-indigo-500 hover:shadow-lg hover:shadow-indigo-300 justify-center cursor-pointer items-center transition">
                                <FiFacebook className="text-white" />
                            </div>
                            <div className="w-[40px] h-[40px] flex rounded-full bg-cyan-500 hover:shadow-lg hover:shadow-cyan-300 justify-center cursor-pointer items-center transition">
                                <CiTwitter className="text-white" />
                            </div>
                            <div className="w-[40px] h-[40px] flex rounded-full bg-purple-500 hover:shadow-lg hover:shadow-purple-300 justify-center cursor-pointer items-center transition">
                                <AiOutlineGithub className="text-white" />
                            </div>
                        </div>

                    </form>
                </div>
            </div>
        </div>

    )
}

export default Login