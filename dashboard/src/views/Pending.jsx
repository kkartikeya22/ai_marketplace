import React from 'react'
import { Link } from 'react-router-dom'
const Pending = () => {
  return (
    <div className="px-7 py-4">
  <div className="bg-gradient-to-r from-pink-50 to-pink-100 p-6 rounded-2xl text-gray-700 shadow-md">
    <p className="text-sm md:text-base leading-relaxed">
      Please submit your other information and activate your Stripe Connect account. 
      Once done, the admin will review your account and activate it.
    </p>
    <button
      className="mt-4 px-6 py-2 rounded-full 
                 bg-gradient-to-r from-blue-200 to-blue-400 
                 text-blue-900 font-medium 
                 shadow-md hover:shadow-lg hover:scale-105 
                 transition-all duration-300"
    >
      <Link to={'/seller/dashboard/profile'}>Update Information</Link>
    </button>
  </div>
</div>

  )
}

export default Pending