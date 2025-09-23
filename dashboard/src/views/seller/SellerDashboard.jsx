import React, { useEffect, useState } from 'react'
import { BsCurrencyDollar } from 'react-icons/bs'
import { RiProductHuntLine } from 'react-icons/ri'
import { Link } from 'react-router-dom'
import { AiOutlineShoppingCart } from 'react-icons/ai'
import { FaRobot } from 'react-icons/fa'
import { IoMdClose } from 'react-icons/io'
import customer from '../../assets/seller.png'
import { useSelector, useDispatch } from 'react-redux'
import { get_seller_dashboard_index_data } from '../../store/Reducers/dashboardIndexReducer'
import moment from 'moment'
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { GoogleGenerativeAI } from "@google/generative-ai"

const GEMINI_API_KEY = "AIzaSyDKGScBW7qx36ZqAe_QV0YAX1onycc75-Q";
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

const cleanGeminiResponse = (text) => text?.replace(/```json|```/g, "").trim() || "[]";

const SellerDashboard = () => {
    const { userInfo } = useSelector(state => state.auth)
    const { totalSale, totalOrder, totalProduct, totalPendingOrder, recentOrders, recentMessage } = useSelector(state => state.dashboardIndex)

    const [insights, setInsights] = useState([])
    const [showAiChat, setShowAiChat] = useState(false)
    const [aiMessages, setAiMessages] = useState([])
    const [aiInput, setAiInput] = useState('')
    const [loadingAiResponse, setLoadingAiResponse] = useState(false)

    // resizing states
    const [chatWidth, setChatWidth] = useState(320)
    const [chatHeight, setChatHeight] = useState(420)
    const [resizeDir, setResizeDir] = useState(null)
    const [isResizing, setIsResizing] = useState(false)

    const startResizing = (e, dir) => {
        e.preventDefault()
        setIsResizing(true)
        setResizeDir(dir)
    }

    const dispatch = useDispatch()
    useEffect(() => { dispatch(get_seller_dashboard_index_data()) }, [])

    // AI Insights
    const fetchDashboardInsights = async () => {
        if (!totalSale && !totalOrder && !totalProduct) return
        try {
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" })
            const prompt = `
        Generate 5 concise, actionable insights for this e-commerce seller. 
        Use emojis. Output JSON array of strings.
        Data:
        Sales:${totalSale}, Orders:${totalOrder}, Products:${totalProduct}, Pending:${totalPendingOrder}
        Orders: ${recentOrders.map(o => `#${o._id}:${o.price}`).join(",")}
        Messages: ${recentMessage.map(m => m.message).join(";")}
      `
            const result = await model.generateContent(prompt)
            const json = cleanGeminiResponse(result.response.text())
            setInsights(JSON.parse(json || "[]"))
        } catch {
            setInsights(["🤖 Could not generate insights."])
        }
    }
    useEffect(() => { fetchDashboardInsights() }, [totalSale, totalOrder, totalProduct])

    // AI Chat
    const sendAiMessage = async (e) => {
        e.preventDefault()
        if (!aiInput) return
        const msg = { sender: "user", text: aiInput }
        setAiMessages(prev => [...prev, msg])
        setAiInput("")
        setLoadingAiResponse(true)
        try {
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" })
            const prompt = `
        Dashboard Data: ${JSON.stringify({ totalSale, totalOrder, totalProduct, totalPendingOrder, recentOrders, recentMessage })}
        Question: ${msg.text}`
            const result = await model.generateContent(prompt)
            setAiMessages(prev => [...prev, { sender: "ai", text: cleanGeminiResponse(result.response.text()) }])
        } catch {
            setAiMessages(prev => [...prev, { sender: "ai", text: "⚠️ Something went wrong." }])
        } finally {
            setLoadingAiResponse(false)
        }
    }

    useEffect(() => {
        const handleMouseMove = (e) => {
            if (!isResizing || resizeDir !== "top-left") return

            const newWidth = Math.min(Math.max(280, chatWidth - e.movementX), 600)
            const newHeight = Math.min(Math.max(320, chatHeight - e.movementY), 700)

            setChatWidth(newWidth)
            setChatHeight(newHeight)
        }

        const handleMouseUp = () => {
            setIsResizing(false)
            setResizeDir(null)
        }

        window.addEventListener("mousemove", handleMouseMove)
        window.addEventListener("mouseup", handleMouseUp)
        return () => {
            window.removeEventListener("mousemove", handleMouseMove)
            window.removeEventListener("mouseup", handleMouseUp)
        }
    }, [isResizing, resizeDir, chatWidth, chatHeight])

    // Card styles
    const cardClass = "flex justify-between items-center p-5 rounded-2xl shadow-md shadow-gray-200/50 border border-gray-100 transition hover:shadow-lg hover:scale-[1.01] bg-white"

    return (
       <div className="px-4 md:px-8 py-6 space-y-8">

  {/* Summary Cards */}
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
    <div className={`${cardClass} bg-gradient-to-tr from-pink-100 via-rose-50 to-emerald-100 rounded-2xl shadow-md shadow-pink-100/50 hover:scale-105 transition duration-300`}>
      <div>
        <h2 className="text-3xl font-bold text-rose-600">${totalSale}</h2>
        <span className="text-sm text-rose-500">💰 Total Sales</span>
      </div>
      <div className="w-12 h-12 flex items-center justify-center rounded-full bg-rose-200 text-rose-700 text-xl shadow-inner"><BsCurrencyDollar /></div>
    </div>

    <div className={`${cardClass} bg-gradient-to-tr from-violet-100 via-indigo-50 to-pink-100 rounded-2xl shadow-md shadow-violet-100/50 hover:scale-105 transition duration-300`}>
      <div>
        <h2 className="text-3xl font-bold text-violet-600">{totalProduct}</h2>
        <span className="text-sm text-violet-500">🛍 Products</span>
      </div>
      <div className="w-12 h-12 flex items-center justify-center rounded-full bg-violet-200 text-violet-700 text-xl shadow-inner"><RiProductHuntLine /></div>
    </div>

    <div className={`${cardClass} bg-gradient-to-tr from-sky-100 via-cyan-50 to-purple-100 rounded-2xl shadow-md shadow-sky-100/50 hover:scale-105 transition duration-300`}>
      <div>
        <h2 className="text-3xl font-bold text-sky-600">{totalOrder}</h2>
        <span className="text-sm text-sky-500">📦 Orders</span>
      </div>
      <div className="w-12 h-12 flex items-center justify-center rounded-full bg-sky-200 text-sky-700 text-xl shadow-inner"><AiOutlineShoppingCart /></div>
    </div>

    <div className={`${cardClass} bg-gradient-to-tr from-mint-100 via-emerald-50 to-teal-100 rounded-2xl shadow-md shadow-emerald-100/50 hover:scale-105 transition duration-300`}>
      <div>
        <h2 className="text-3xl font-bold text-emerald-600">{totalPendingOrder}</h2>
        <span className="text-sm text-emerald-500">⏳ Pending</span>
      </div>
      <div className="w-12 h-12 flex items-center justify-center rounded-full bg-emerald-200 text-emerald-700 text-xl shadow-inner"><AiOutlineShoppingCart /></div>
    </div>
  </div>

  {/* AI Insights */}
  {insights.length > 0 && (
    <div className="p-6 rounded-2xl bg-gradient-to-r from-pink-50 via-violet-50 to-sky-50 shadow-md shadow-pink-100/50 border border-pink-100 animate-fadeIn">
      <h2 className="text-lg font-semibold text-violet-600 mb-3">✨ AI Insights</h2>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {insights.map(i => `- ${i}`).join("\n")}
      </ReactMarkdown>
    </div>
  )}

  {/* Recent Messages */}
  <div className="bg-white/80 backdrop-blur rounded-2xl shadow-md shadow-rose-100/50 border border-gray-100 p-5 animate-fadeIn">
    <div className="flex justify-between items-center mb-3">
      <h2 className="font-semibold text-rose-600">💌 Recent Customer Messages</h2>
      <Link to="/seller/dashboard/chat-customer" className="text-sm text-violet-500 hover:underline">View All</Link>
    </div>
    <ol className="ml-4 space-y-4">
      {recentMessage.map((m, i) => (
        <li key={i} className="flex items-start gap-3 animate-slideUp">
          <img className="w-10 h-10 rounded-full border shadow-sm" src={m.senderId === userInfo._id ? userInfo.image : customer} alt="" />
          <div className="flex-1 bg-pink-50 p-3 rounded-lg border border-pink-100 shadow-sm">
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm font-medium text-pink-600">{m.senderName}</span>
              <span className="text-xs text-gray-400">{moment(m.createdAt).fromNow()}</span>
            </div>
            <p className="text-sm text-gray-600">{m.message}</p>
          </div>
        </li>
      ))}
    </ol>
  </div>

  {/* Orders */}
  <div className="bg-white/80 backdrop-blur rounded-2xl shadow-md shadow-violet-100/50 border border-gray-100 p-5 animate-fadeIn">
    <div className="flex justify-between items-center mb-3">
      <h2 className="font-semibold text-violet-600">📦 Recent Orders</h2>
      <Link to="/seller/dashboard/orders" className="text-sm text-pink-500 hover:underline">View All</Link>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-violet-50 text-gray-500 uppercase">
          <tr>
            <th className="py-2 px-3">Order Id</th>
            <th className="py-2 px-3">Price</th>
            <th className="py-2 px-3">Payment</th>
            <th className="py-2 px-3">Status</th>
            <th className="py-2 px-3">Action</th>
          </tr>
        </thead>
        <tbody>
          {recentOrders.map((o, i) => (
            <tr key={i} className="border-b hover:bg-pink-50 transition">
              <td className="py-2 px-3 font-medium">#{o._id}</td>
              <td className="py-2 px-3">${o.price}</td>
              <td className="py-2 px-3">{o.payment_status}</td>
              <td className="py-2 px-3">{o.delivery_status}</td>
              <td className="py-2 px-3"><Link to={`/seller/dashboard/order/details/${o._id}`} className="text-violet-500 hover:underline">view</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>

  {/* Floating AI Chat Button */}
  <div className="fixed bottom-6 right-6 z-50">
    <button onClick={() => setShowAiChat(!showAiChat)} className="bg-gradient-to-r from-pink-400 to-violet-500 hover:scale-110 transition transform text-white p-4 rounded-full shadow-lg shadow-pink-200/70">
      <FaRobot size={22} />
    </button>
  </div>

  {showAiChat && (
    <div
      className="fixed flex flex-col animate-fadeIn"
      style={{
        bottom: 90,
        right: 24,
        width: chatWidth,
        height: chatHeight,
        background: "rgba(255,255,255,0.85)",
        backdropFilter: "blur(14px)",
        borderRadius: "1rem",
        boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
        overflow: "hidden"
      }}
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-pink-400 to-violet-500 px-3 py-2 text-white flex justify-between items-center">
        <span className="font-medium text-sm">🌸 AI Assistant</span>
        <button onClick={() => setShowAiChat(false)}>
          <IoMdClose />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
        {aiMessages.map((m, i) => (
          <div key={i} className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"} animate-slideUp`}>
            <div
              className={`px-3 py-2 rounded-lg text-sm shadow-sm animate-fadeIn prose prose-sm max-w-xs break-words ${m.sender === "user"
                ? "bg-gradient-to-r from-pink-500 to-violet-500 text-white rounded-br-none"
                : "bg-white/70 text-gray-800 border border-gray-200 rounded-bl-none"
              }`}
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {m.text}
              </ReactMarkdown>
            </div>
          </div>
        ))}
        {loadingAiResponse && <p className="text-gray-400 text-xs animate-pulse">AI is typing...</p>}
      </div>

      {/* Input */}
      <form onSubmit={sendAiMessage} className="flex p-2 gap-2 border-t bg-white/60 backdrop-blur">
        <input
          className="flex-1 px-2 py-1 rounded-md border border-gray-300 text-sm focus:ring-2 focus:ring-pink-400 outline-none"
          value={aiInput}
          onChange={(e) => setAiInput(e.target.value)}
          placeholder="Ask AI..."
        />
        <button className="bg-gradient-to-r from-pink-400 to-violet-500 px-3 rounded-md text-white text-sm hover:scale-105 transition">
          Send
        </button>
      </form>

      {/* Resize Handle */}
      <div
        className="absolute top-1 left-1 w-4 h-4 cursor-nw-resize bg-gradient-to-br from-pink-400 to-violet-500 rounded-sm opacity-70 hover:opacity-100"
        onMouseDown={(e) => startResizing(e, "top-left")}
      ></div>
    </div>
  )}

</div>

    )
}

export default SellerDashboard
