import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import FadeLoader from 'react-spinners/FadeLoader'
import error from '../assets/error.png'
import success from '../assets/success.png'
import { active_stripe_connect_account, messageClear } from '../store/Reducers/sellerReducer'
const Success = () => {

    const navigate = useNavigate()
    const dispatch = useDispatch()
    const { loader, errorMessage, successMessage } = useSelector(state => state.seller)
    const queryParams = new URLSearchParams(window.location.search)
    const activeCode = queryParams.get('activeCode')

    useEffect(() => {
        dispatch(active_stripe_connect_account(activeCode))
    }, [activeCode])

    const redirect = () => {
        dispatch(messageClear())
        navigate('/')
    }
    return (
        <div className="w-screen h-screen flex justify-center items-center flex-col gap-6 bg-gradient-to-br from-blue-50 to-pink-50">
            {loader ? (
                <FadeLoader color="#60a5fa" />
            ) : errorMessage ? (
                <>
                    <img src={error} alt="Error" className="w-28 h-28" />
                    <button
                        onClick={redirect}
                        className="px-6 py-2 rounded-full 
                   bg-gradient-to-r from-red-200 to-red-400 
                   text-red-900 font-medium 
                   shadow-md hover:shadow-lg hover:scale-105 
                   transition-all duration-300"
                    >
                        Back to Dashboard
                    </button>
                </>
            ) : (
                successMessage && (
                    <>
                        <img src={success} alt="Success" className="w-28 h-28" />
                        <button
                            onClick={redirect}
                            className="px-6 py-2 rounded-full 
                     bg-gradient-to-r from-green-200 to-green-400 
                     text-green-900 font-medium 
                     shadow-md hover:shadow-lg hover:scale-105 
                     transition-all duration-300"
                        >
                            Back to Dashboard
                        </button>
                    </>
                )
            )}
        </div>

    )
}

export default Success