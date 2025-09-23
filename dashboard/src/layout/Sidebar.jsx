import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { getNavs } from '../navigation/index'
import { logout } from '../store/Reducers/authReducer'
import { BiLogInCircle } from 'react-icons/bi'
import { useDispatch } from 'react-redux'
import logo from '../assets/logo.png'

const Sidebar = ({ showSidebar, setShowSidebar }) => {

  const dispatch = useDispatch()
  const navigate = useNavigate()

  const { role } = useSelector(state => state.auth)
  const { pathname } = useLocation()
  const [allNav, setAllNav] = useState([])
  useEffect(() => {
    const navs = getNavs(role)
    setAllNav(navs)
  }, [role])

  return (
    <div>
  {/* Overlay */}
  <div 
    onClick={() => setShowSidebar(false)} 
    className={`fixed duration-200 ${!showSidebar ? 'invisible' : 'visible'} w-screen h-screen bg-[#a1a1a180] top-0 left-0 z-10`}
  ></div>

  {/* Sidebar */}
  <div className={`w-[260px] fixed bg-gradient-to-b from-[#f0f4f8] to-[#d9e2ec] z-50 top-0 h-screen shadow-lg transition-all ${showSidebar ? 'left-0' : '-left-[260px] lg:left-0'}`}>
    
    {/* Logo */}
    <div className='h-[70px] flex justify-center items-center'>
      <Link to='/' className='w-[180px] h-[50px]'>
        <img className='w-full h-full' src={logo} alt="Logo" />
      </Link>
    </div>

    {/* Navigation */}
    <div className='px-4 mt-4'>
      <ul>
        {allNav.map((n, i) => (
          <li key={i}>
            <Link 
              to={n.path} 
              className={`flex items-center gap-3 px-4 py-2 rounded-md w-full mb-2 transition-all duration-300
                ${pathname === n.path 
                  ? 'bg-[#a8dadc] text-[#1d3557] font-semibold shadow-md' 
                  : 'text-[#457b9d] hover:bg-[#f1faee] hover:text-[#1d3557] hover:pl-6'}`
              }
            >
              <span>{n.icon}</span>
              <span>{n.title}</span>
            </Link>
          </li>
        ))}
        <li>
          <button 
            onClick={() => dispatch(logout({ navigate, role }))} 
            className='flex items-center gap-3 px-4 py-2 w-full rounded-md mb-2 text-[#457b9d] hover:bg-[#f1faee] hover:text-[#1d3557] hover:pl-6 transition-all duration-300'
          >
            <span><BiLogInCircle /></span>
            <span>Logout</span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</div>


  )
}

export default Sidebar