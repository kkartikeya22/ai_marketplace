import React, { useEffect, useState, useRef } from 'react'
import { useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useDispatch, useSelector } from 'react-redux'
import { messageClear, get_seller_order, seller_order_status_update } from '../../store/Reducers/OrderReducer'
import { FaRobot } from 'react-icons/fa'
import { IoMdClose } from 'react-icons/io'

// --- Gemini 2.5 Flash frontend SDK ---
import { GoogleGenerativeAI } from "@google/generative-ai";
const GEMINI_API_KEY = 'AIzaSyDKGScBW7qx36ZqAe_QV0YAX1onycc75-Q';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

const cleanGeminiResponse = (text) => {
    if (!text) return "[]";
    return text.replace(/```json|```/g, "").trim();
};

const OrderDetails = () => {
    const { orderId } = useParams()
    const dispatch = useDispatch()
    const { order, errorMessage, successMessage } = useSelector(state => state.order)

    const [status, setStatus] = useState('')

    useEffect(() => {
        dispatch(get_seller_order(orderId))
    }, [orderId])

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

    // --- AI Chatbot State ---
    const [showAiChat, setShowAiChat] = useState(false)
    const [aiMessages, setAiMessages] = useState([])
    const [aiInput, setAiInput] = useState('')
    const [loadingAiResponse, setLoadingAiResponse] = useState(false)
    const scrollRef = useRef()

    // --- AI Chatbot send function ---
    const sendAiMessage = async (e) => {
        e.preventDefault()
        if (!aiInput) return

        const newMsg = { sender: 'user', text: aiInput }
        setAiMessages(prev => [...prev, newMsg])
        setAiInput('')
        setLoadingAiResponse(true)

        try {
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
            const prompt = `
                You are a helpful e-commerce assistant.
                The user is asking about order ID: ${order?._id}, 
                Status: ${order?.delivery_status}, Payment: ${order?.payment_status}.
                Products: ${order?.products?.map(p => `${p.name} (qty: ${p.quantity}, price: ${p.price})`).join(", ")}.
                Question: ${newMsg.text}
            `
            const result = await model.generateContent(prompt)
            const responseText = cleanGeminiResponse(result.response.text())
            setAiMessages(prev => [...prev, { sender: 'ai', text: responseText }])
        } catch (err) {
            setAiMessages(prev => [...prev, { sender: 'ai', text: '🤖 Something went wrong. Try again.' }])
        } finally {
            setLoadingAiResponse(false)
        }
    }

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [aiMessages])

    return (
        <div className="px-2 lg:px-7 pt-5">
            <div className="w-full p-6 bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50 rounded-2xl shadow-md">
                {/* Header */}
                <div className="flex justify-between items-center pb-4 border-b border-indigo-200">
                    <h2 className="text-2xl font-semibold text-indigo-800">📦 Order Details</h2>
                    <select
                        onChange={status_update}
                        value={status}
                        className="px-4 py-2 rounded-lg bg-white border border-indigo-200 text-indigo-700 focus:border-indigo-400 focus:ring focus:ring-indigo-200 transition"
                    >
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="warehouse">Warehouse</option>
                        <option value="cancelled">Cancelled</option>
                    </select>
                </div>

                {/* Order Info */}
                <div className="p-4 space-y-4">
                    <div className="flex flex-wrap gap-4 items-center text-lg text-indigo-700">
                        <h2 className="font-bold text-indigo-600">#{order?._id}</h2>
                        <span className="text-sm text-gray-500">{order?.date}</span>
                    </div>

                    <div className="flex flex-col md:flex-row gap-6">
                        {/* Left Section */}
                        <div className="md:w-1/2 space-y-4">
                            {/* Shipping Info */}
                            <div className="bg-white rounded-xl p-4 border border-indigo-100 shadow-sm">
                                <h2 className="text-lg font-semibold text-indigo-700 mb-2">🚚 Deliver To</h2>
                                {order?.shippingInfo && (
                                    <div className="text-sm text-gray-600 space-y-1">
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

                            {/* Payment Status */}
                            <div className="flex items-center gap-3 bg-white rounded-xl p-4 border border-indigo-100 shadow-sm">
                                <h2 className="text-gray-600 font-medium">💳 Payment Status:</h2>
                                <span className="text-green-600 font-semibold">{order?.payment_status}</span>
                            </div>
                        </div>

                        {/* Products Section */}
                        <div className="md:w-1/2 space-y-4">
                            <h2 className="text-lg font-semibold text-indigo-700">🛒 Products</h2>
                            <div className="bg-white rounded-xl p-4 border border-indigo-100 shadow-inner space-y-4">
                                {order?.products?.map((p, i) => (
                                    <div
                                        key={i}
                                        className="flex gap-3 items-center justify-between border-b border-indigo-100 pb-3 hover:bg-indigo-50 rounded-lg transition"
                                    >
                                        <div className="flex gap-3 items-center">
                                            <img
                                                className="w-14 h-14 rounded-lg object-cover border border-indigo-100 shadow-sm"
                                                src={p.images[0]}
                                                alt={p.name}
                                            />
                                            <div>
                                                <h2 className="font-semibold text-indigo-700">{p.name}</h2>
                                                <p className="text-xs text-gray-500">
                                                    Brand: {p.brand} • Qty: {p.quantity}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm text-gray-600">₹{p.price}</p>
                                            <p className="text-sm font-medium text-green-600">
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

            {/* --- AI Chat Floating Button --- */}
            <div className="fixed bottom-6 right-6 z-50">
                <button
                    onClick={() => setShowAiChat(!showAiChat)}
                    className="bg-gradient-to-r from-pink-400 to-purple-400 hover:scale-110 transform transition text-white p-4 rounded-full shadow-lg flex items-center justify-center"
                    title="AI Assistant"
                >
                    <FaRobot size={24} />
                </button>
            </div>

            {/* --- AI Chat Window --- */}
            {showAiChat && (
                <div className="fixed bottom-20 right-6 w-80 h-[420px] bg-white rounded-2xl shadow-2xl border border-indigo-100 flex flex-col overflow-hidden z-50">
                    {/* Header */}
                    <div className="bg-gradient-to-r from-pink-400 to-purple-400 px-4 py-2 text-white flex justify-between items-center">
                        <h2 className="font-semibold text-sm">🤖 AI Assistant</h2>
                        <button
                            onClick={() => setShowAiChat(false)}
                            className="hover:text-gray-200"
                        >
                            <IoMdClose />
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 p-3 overflow-y-auto bg-pink-50/40 space-y-2">
                        {aiMessages.map((m, i) => (
                            <div
                                key={i}
                                className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"
                                    }`}
                            >
                                <div
                                    className={`px-3 py-2 rounded-lg max-w-[75%] text-sm shadow ${m.sender === "user"
                                            ? "bg-indigo-100 text-indigo-800"
                                            : "bg-purple-100 text-purple-800"
                                        }`}
                                >
                                    {m.text}
                                </div>
                            </div>
                        ))}
                        {loadingAiResponse && (
                            <p className="text-gray-400 text-sm">AI is typing...</p>
                        )}
                        <div ref={scrollRef}></div>
                    </div>

                    {/* Input */}
                    <form className="flex p-2 gap-2 border-t border-indigo-100" onSubmit={sendAiMessage}>
                        <input
                            className="flex-1 px-3 py-2 rounded-lg outline-none bg-white border border-indigo-200 text-gray-700 placeholder-gray-400 focus:border-pink-300 focus:ring focus:ring-pink-100 transition"
                            value={aiInput}
                            onChange={(e) => setAiInput(e.target.value)}
                            placeholder="Ask AI..."
                        />
                        <button
                            type="submit"
                            className="bg-gradient-to-r from-pink-400 to-purple-400 px-4 rounded-lg text-white hover:scale-105 transform transition"
                        >
                            Send
                        </button>
                    </form>
                </div>
            )}
        </div>


    )
}

export default OrderDetails
