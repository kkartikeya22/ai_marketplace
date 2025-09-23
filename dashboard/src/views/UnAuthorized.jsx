import React from 'react'
import { Link } from 'react-router-dom'

const UnAuthorized = () => {
    return (
        <div className="flex w-screen h-screen bg-gradient-to-br from-purple-50 to-pink-50 flex-col text-center justify-center items-center gap-6">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-800">
                🚫 You can't access this page
            </h2>
            <button
                className="px-7 py-2 rounded-full 
               bg-gradient-to-r from-blue-200 to-blue-400 
               text-blue-900 font-medium 
               shadow-md hover:shadow-lg hover:scale-105 
               transition-all duration-300"
            >
                <Link to={'/'}>Back to Dashboard</Link>
            </button>
        </div>

    )
}

export default UnAuthorized