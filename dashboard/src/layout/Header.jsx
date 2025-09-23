import React from 'react'
import { FaList } from 'react-icons/fa'
import { useSelector } from 'react-redux'
import sellerImage from '../assets/seller.png'
import adminImage from '../assets/admin.jpg'

const Header = ({ showSidebar, setShowSidebar }) => {

    const { userInfo } = useSelector(state => state.auth)

    return (
        <div className='fixed top-0 left-0 w-full py-5 px-2 lg:px-7 z-40'>
  <div className='ml-0 lg:ml-[260px] rounded-xl h-[65px] flex justify-between items-center bg-gradient-to-r from-cyan-50 to-teal-100 text-[#1f2937] px-5 transition-all shadow-md'>
    
    {/* Sidebar Toggle for Mobile */}
    <div onClick={() => setShowSidebar(!showSidebar)} className='w-[35px] flex lg:hidden h-[35px] rounded-lg bg-indigo-500 hover:bg-indigo-600 shadow-lg hover:shadow-indigo-300/50 justify-center items-center cursor-pointer transition-colors'>
      <FaList className='text-white' />
    </div>

    {/* Search Input */}
    <div className='hidden md:block'>
      <input
        className='px-3 py-2 outline-none border border-slate-300 rounded-lg bg-white/10 text-[#1f2937] placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-400 transition-all'
        type="text"
        name='search'
        placeholder='Search...'
      />
    </div>

    {/* User Info */}
    <div className='flex justify-center items-center gap-6 relative'>
      <div className='flex justify-center items-center gap-3'>
        <div className='flex flex-col text-end'>
          <h2 className='text-sm font-bold'>{userInfo.name}</h2>
          <span className='text-[14px] font-normal text-gray-600'>{userInfo.role}</span>
        </div>
        <img
          className='w-[45px] h-[45px] rounded-full border-2 border-white shadow-sm object-cover'
          src={userInfo.image ? userInfo.image : (userInfo.role === 'admin' ? adminImage : sellerImage)}
          alt={userInfo.name}
        />
      </div>
    </div>
  </div>
</div>

    )
}

export default Header