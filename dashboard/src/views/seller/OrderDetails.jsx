import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useDispatch, useSelector } from 'react-redux'
import { messageClear, get_seller_order, seller_order_status_update } from '../../store/Reducers/OrderReducer'

const OrderDetails = () => {
    const { orderId } = useParams()
    const dispatch = useDispatch()
    const { order, errorMessage, successMessage } = useSelector(state => state.order)

    useEffect(() => {
        dispatch(get_seller_order(orderId))
    }, [orderId])

    const [status, setStatus] = useState('')
    useEffect(() => {
        setStatus(order?.delivery_status)
    }, [order])

    const status_update = (e) => {
        dispatch(seller_order_status_update({ orderId, info: { status: e.target.value } }))
        setStatus(e.target.value)
    }

    useEffect(() => {
        if (successMessage) {
            toast.success(successMessage)
            dispatch(messageClear())
        }
        if (errorMessage) {
            toast.error(errorMessage)
            dispatch(messageClear())
        }
    }, [successMessage, errorMessage])

    return (
        <div className='px-2 lg:px-7 pt-5'>
            <div className='w-full p-4 bg-[#283046] rounded-md'>
                <div className='flex justify-between items-center p-4'>
                    <h2 className='text-xl text-[#d0d2d6]'>Order Details</h2>
                    <select
                        onChange={status_update}
                        value={status}
                        className='px-4 py-2 focus:border-indigo-500 outline-none bg-[#283046] border border-slate-700 rounded-md text-[#d0d2d6]'
                    >
                        <option value="pending">pending</option>
                        <option value="processing">processing</option>
                        <option value="warehouse">warehouse</option>
                        <option value="cancelled">cancelled</option>
                    </select>
                </div>

                <div className='p-4'>
                    <div className='flex gap-2 text-lg text-[#d0d2d6]'>
                        <h2>#{order?._id}</h2>
                        <span>{order?.date}</span>
                    </div>

                    <div className='flex flex-wrap'>
                        <div className='w-[32%]'>
                            <div className='pr-3 text-[#d0d2d6] text-lg'>
                                {/* ✅ shippingInfo displayed nicely */}
                                <div className='flex flex-col gap-1 pb-2 font-semibold'>
                                    <h2>Deliver to:</h2>
                                    {order?.shippingInfo && (
                                        <div className="text-sm font-normal">
                                            <p><strong>Name:</strong> {order.shippingInfo.name}</p>
                                            <p><strong>Address:</strong> {order.shippingInfo.address}</p>
                                            <p><strong>City:</strong> {order.shippingInfo.city}</p>
                                            <p><strong>Province:</strong> {order.shippingInfo.province}</p>
                                            <p><strong>Area:</strong> {order.shippingInfo.area}</p>
                                            <p><strong>Post:</strong> {order.shippingInfo.post}</p>
                                            <p><strong>Phone:</strong> {order.shippingInfo.phone}</p>
                                        </div>
                                    )}
                                </div>

                                <div className='flex justify-start items-center gap-3'>
                                    <h2>Payment Status : </h2>
                                    <span className='text-base'>{order?.payment_status}</span>
                                </div>


                                <div className='mt-4 flex flex-col gap-4'>
                                    <div className='text-[#d0d2d6] flex flex-col gap-6'>
                                        {order?.products?.map((p, i) => (
                                            <div
                                                key={i}
                                                className='flex gap-3 text-md items-center justify-between border-b border-gray-700 pb-3'
                                            >
                                                {/* Product Image */}
                                                <div className="flex gap-3 items-center">
                                                    <img
                                                        className='w-[45px] h-[45px] rounded-md object-cover'
                                                        src={p.images[0]}
                                                        alt={p.name}
                                                    />
                                                    <div>
                                                        <h2 className="font-semibold">{p.name}</h2>
                                                        <p className="text-sm text-gray-400">
                                                            <span>Brand: {p.brand}</span> •{" "}
                                                            <span>Qty: {p.quantity}</span>
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Pricing */}
                                                <div className="text-right">
                                                    <p className="text-sm text-gray-300">₹{p.price}</p>
                                                    <p className="text-sm font-medium text-green-400">
                                                        Subtotal: ₹{p.price * p.quantity}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default OrderDetails
