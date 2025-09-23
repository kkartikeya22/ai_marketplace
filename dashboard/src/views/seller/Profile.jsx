import React, { useEffect, useState } from 'react'
import { BsImages } from 'react-icons/bs'
import { FaEdit } from 'react-icons/fa'
import { PropagateLoader, FadeLoader } from 'react-spinners'
import toast from 'react-hot-toast'
import { useSelector, useDispatch } from 'react-redux'
import { overrideStyle } from '../../utils/utils'
import { 
    profile_image_upload, 
    messageClear, 
    profile_info_add, 
    update_seller_profile
} from '../../store/Reducers/authReducer'
import { create_stripe_connect_account } from '../../store/Reducers/sellerReducer'

const Profile = () => {
    const [state, setState] = useState({
        shopName: '',
        division: '',
        district: '',
        sub_district: '',
        phone: '',
        address: ''
    })

    const [isEditing, setIsEditing] = useState(false) // 🔑 edit toggle

    const dispatch = useDispatch()
    const { userInfo, loader, successMessage } = useSelector(state => state.auth)

    // Pre-fill form when seller has existing shopInfo
    useEffect(() => {
        if (userInfo?.shopInfo) {
            setState({
                shopName: userInfo.shopInfo.shopName || '',
                division: userInfo.shopInfo.division || '',
                district: userInfo.shopInfo.district || '',
                sub_district: userInfo.shopInfo.sub_district || '',
                phone: userInfo.shopInfo.phone || '',
                address: userInfo.shopInfo.address || ''
            })
        }
    }, [userInfo])

    const add_image = (e) => {
        if (e.target.files.length > 0) {
            const formData = new FormData()
            formData.append('image', e.target.files[0])
            dispatch(profile_image_upload(formData))
        }
    }

    useEffect(() => {
        if (successMessage) {
            toast.success(successMessage)
            dispatch(messageClear())
            setIsEditing(false) // ✅ go back to readonly after update
        }
    }, [successMessage, dispatch])

    // handle submit (new or update)
    const handleSubmit = (e) => {
        e.preventDefault()
        if (userInfo?.shopInfo) {
            dispatch(update_seller_profile({
                sellerId: userInfo._id,
                info: state
            }))
        } else {
            dispatch(profile_info_add(state))
        }
    }

    const inputHandle = (e) => {
        setState({
            ...state,
            [e.target.name]: e.target.value
        })
    }

    return (
        <div className="px-2 lg:px-7 py-5">
  <div className="w-full flex flex-wrap">
    <div className="w-full md:w-6/12">
      <div className="w-full p-6 bg-gradient-to-br from-cyan-50 via-teal-50 to-emerald-100 rounded-2xl shadow-md text-gray-800">

        {/* IMAGE */}
        <div className="flex justify-center items-center py-3">
          {userInfo?.image ? (
            <label
              htmlFor="img"
              className="h-[210px] w-[300px] relative p-3 cursor-pointer overflow-hidden rounded-xl shadow-md border border-gray-300 bg-white"
            >
              <img className="w-full h-full object-cover rounded-lg" src={userInfo.image} alt="" />
              {loader && (
                <div className="bg-slate-600 absolute inset-0 opacity-70 flex justify-center items-center z-20">
                  <FadeLoader />
                </div>
              )}
            </label>
          ) : (
            <label
              className="flex justify-center items-center flex-col h-[210px] w-[300px] cursor-pointer border-2 border-dashed border-gray-400 hover:border-indigo-400 bg-white rounded-xl shadow-inner transition"
              htmlFor="img"
            >
              <span className="text-3xl text-gray-500"><BsImages /></span>
              <span className="mt-2 text-gray-600">Select Image</span>
              {loader && (
                <div className="bg-slate-600 absolute inset-0 opacity-70 flex justify-center items-center z-20">
                  <FadeLoader />
                </div>
              )}
            </label>
          )}
          <input onChange={add_image} type="file" className="hidden" id="img" />
        </div>

        {/* USER INFO */}
        <div className="px-0 md:px-5 py-2">
          <div className="flex justify-between text-sm flex-col gap-3 p-4 bg-gradient-to-r from-indigo-100 via-purple-100 to-pink-100 rounded-xl shadow relative">
            <span
              onClick={() => setIsEditing(true)}
              className="p-[6px] bg-yellow-400 text-white rounded-full absolute right-2 top-2 cursor-pointer hover:shadow-lg hover:scale-105 transition"
            >
              <FaEdit />
            </span>
            <div className="flex gap-2"><span className="font-semibold">Name:</span><span>{userInfo.name}</span></div>
            <div className="flex gap-2"><span className="font-semibold">Email:</span><span>{userInfo.email}</span></div>
            <div className="flex gap-2"><span className="font-semibold">Role:</span><span>{userInfo.role}</span></div>
            <div className="flex gap-2"><span className="font-semibold">Status:</span><span>{userInfo.status}</span></div>
            <div className="flex gap-2">
              <span className="font-semibold">Payment Account:</span>
              {userInfo.payment === "active" ? (
                <span className="bg-green-400 text-white text-xs px-2 py-0.5 rounded-full shadow">
                  {userInfo.payment}
                </span>
              ) : (
                <span
                  onClick={() => dispatch(create_stripe_connect_account())}
                  className="bg-blue-500 text-white text-xs cursor-pointer px-2 py-0.5 rounded-full shadow hover:bg-blue-600 transition"
                >
                  click active
                </span>
              )}
            </div>
          </div>
        </div>

        {/* SHOP INFO */}
        <div className="px-0 md:px-5 py-2">
          <form onSubmit={handleSubmit}>
            {["shopName", "division", "district", "sub_district", "phone", "address"].map((field, i) => (
              <div key={i} className="flex flex-col w-full gap-1 mb-3">
                <label htmlFor={field} className="font-medium text-gray-700">
                  {field.replace("_", " ").toUpperCase()}
                </label>
                <input
                  value={state[field]}
                  onChange={inputHandle}
                  className={`px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 text-gray-800 placeholder-gray-400 ${
                    !isEditing && "opacity-60 cursor-not-allowed"
                  }`}
                  type="text"
                  name={field}
                  id={field}
                  required
                  disabled={!isEditing}
                />
              </div>
            ))}

            {isEditing && (
              <button
                disabled={loader}
                className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 w-[190px] text-white rounded-xl px-7 py-2 mb-3 font-semibold shadow hover:shadow-lg hover:scale-105 transition"
              >
                {loader ? <PropagateLoader color="#fff" cssOverride={overrideStyle} /> : "Update Info"}
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  </div>
</div>

    )
}

export default Profile
