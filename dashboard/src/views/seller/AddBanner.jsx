import React, { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { FaCloudUploadAlt } from 'react-icons/fa'
import { overrideStyle } from '../../utils/utils'
import { PropagateLoader } from 'react-spinners'
import { add_banner, messageClear, get_banner, update_banner } from '../../store/Reducers/bannerReducer'
import { useSelector, useDispatch } from 'react-redux'
import toast from 'react-hot-toast'

const AddBanner = () => {

    const dispatch = useDispatch()
    const [show, setShow] = useState(false)
    const { productId } = useParams()
    const [imageShow, setImageShow] = useState('')
    const [image, setImage] = useState('')

    const { loader, successMessage, errorMessage, banner } = useSelector(state => state.banner)

    const imageHandle = (e) => {
        const files = e.target.files
        const length = files.length;

        if (length > 0) {
            setImage(files[0])
            setImageShow(URL.createObjectURL(files[0]))
        }
    }

    const add = (e) => {
        e.preventDefault()
        const formData = new FormData()
        formData.append('productId', productId)
        formData.append('image', image)
        dispatch(add_banner(formData))
    }

    const update = (e) => {
        e.preventDefault()
        const formData = new FormData()
        formData.append('image', image)
        dispatch(update_banner({ info: formData, bannerId: banner._id }))
    }

    useEffect(() => {
        if (errorMessage) {
            toast.error(errorMessage)
            dispatch(messageClear())
        }
        if (successMessage) {
            toast.success(successMessage)
            dispatch(messageClear())
            setImageShow("")
            setImage('')

        }
    }, [successMessage, errorMessage])


    useEffect(() => {
        dispatch(get_banner(productId))
    }, [productId])

    return (
        <div className='px-2 lg:px-7 pt-5'>
  <div className='w-full p-6 bg-gradient-to-br from-pink-50 via-purple-50 to-cyan-50 rounded-2xl shadow-lg'>
    <div className='flex justify-between items-center pb-4 border-b border-purple-200'>
      <h1 className='text-gray-800 text-2xl font-semibold'>🌟 Add Banner</h1>
      <Link
        className='bg-gradient-to-r from-indigo-500 to-blue-500 hover:shadow-indigo-500/40 hover:shadow-lg text-white rounded-lg px-6 py-2 transition-all duration-300'
        to='/seller/dashboard/banners'
      >
        View Banners
      </Link>
    </div>

    {!banner && (
      <div>
        <form onSubmit={add} className="mt-6 space-y-6">
          {/* Upload */}
          <div>
            <label
              className='flex justify-center items-center flex-col h-[200px] cursor-pointer border-2 border-dashed border-purple-300 hover:border-pink-400 w-full text-gray-700 bg-pink-50/50 backdrop-blur rounded-xl transition-all duration-300'
              htmlFor='image'
            >
              <span className='text-5xl text-indigo-500'><FaCloudUploadAlt /></span>
              <span className='mt-2 text-gray-600 font-medium'>Select banner image</span>
            </label>
            <input
              required
              onChange={imageHandle}
              className='hidden'
              type='file'
              id='image'
            />
          </div>

          {/* Preview */}
          {imageShow && (
            <div className='mb-4'>
              <img
                className='w-full h-auto rounded-lg shadow-md'
                src={imageShow}
                alt='preview'
              />
            </div>
          )}

          {/* Submit */}
          <button
            disabled={loader}
            className='bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-500 w-[200px] hover:shadow-pink-500/30 hover:shadow-lg text-white rounded-xl px-7 py-2 transition-all duration-300'
          >
            {loader ? <PropagateLoader color='#fff' cssOverride={overrideStyle} /> : 'Add Banner'}
          </button>
        </form>
      </div>
    )}

    {banner && (
      <div className="mt-6">
        {/* Existing Banner */}
        <div className='mb-6'>
          <img
            className='w-full h-auto rounded-lg shadow-md'
            src={banner.banner}
            alt='current banner'
          />
        </div>

        {/* Update Form */}
        <form onSubmit={update} className="space-y-6">
          <div>
            <label
              className='flex justify-center items-center flex-col h-[200px] cursor-pointer border-2 border-dashed border-purple-300 hover:border-pink-400 w-full text-gray-700 bg-purple-50/50 backdrop-blur rounded-xl transition-all duration-300'
              htmlFor='image'
            >
              <span className='text-5xl text-indigo-500'><FaCloudUploadAlt /></span>
              <span className='mt-2 text-gray-600 font-medium'>Select new banner image</span>
            </label>
            <input
              required
              onChange={imageHandle}
              className='hidden'
              type='file'
              id='image'
            />
          </div>

          {/* Preview */}
          {imageShow && (
            <div className='mb-4'>
              <img
                className='w-full h-auto rounded-lg shadow-md'
                src={imageShow}
                alt='preview'
              />
            </div>
          )}

          {/* Update Button */}
          <button
            disabled={loader}
            className='bg-gradient-to-r from-green-300 via-teal-300 to-cyan-300 w-[200px] hover:shadow-green-400/30 hover:shadow-lg text-white rounded-xl px-7 py-2 transition-all duration-300'
          >
            {loader ? <PropagateLoader color='#fff' cssOverride={overrideStyle} /> : 'Update Banner'}
          </button>
        </form>
      </div>
    )}
  </div>
</div>


    )
}

export default AddBanner