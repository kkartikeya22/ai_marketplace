import React, { useState, useEffect, useRef } from 'react'
import { FaEdit, FaEye, FaTrash, FaRobot } from 'react-icons/fa'
import { IoMdClose } from 'react-icons/io'
import { Link } from 'react-router-dom'
import Pagination from '../Pagination'
import Search from '../components/Search'
import { useSelector, useDispatch } from 'react-redux'
import { get_seller_orders } from '../../store/Reducers/OrderReducer'

// --- Gemini 2.5 Flash frontend SDK ---
import { GoogleGenerativeAI } from "@google/generative-ai";
const GEMINI_API_KEY = 'AIzaSyDKGScBW7qx36ZqAe_QV0YAX1onycc75-Q';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

const cleanGeminiResponse = (text) => {
    if (!text) return "[]";
    return text.replace(/```json|```/g, "").trim();
};

const Orders = () => {

    const dispatch = useDispatch()
    const { totalOrder, myOrders } = useSelector(state => state.order)
    const { userInfo } = useSelector(state => state.auth)
    const [currentPage, setCurrentPage] = useState(1)
    const [searchValue, setSearchValue] = useState('')
    const [parPage, setParPage] = useState(5)

    // --- AI Chatbot State ---
    const [showAiChat, setShowAiChat] = useState(false)
    const [aiMessages, setAiMessages] = useState([])
    const [aiInput, setAiInput] = useState('')
    const [loadingAiResponse, setLoadingAiResponse] = useState(false)
    const scrollRef = useRef()

    useEffect(() => {
        dispatch(get_seller_orders({
            parPage: parseInt(parPage),
            page: parseInt(currentPage),
            searchValue,
            sellerId: userInfo._id
        }))
    }, [parPage, currentPage, searchValue])

    // --- AI Chatbot send function ---
    // --- AI Chatbot send function ---
    const sendAiMessage = async (e) => {
        e.preventDefault()
        if (!aiInput) return

        const newMsg = { sender: 'user', text: aiInput }
        setAiMessages(prev => [...prev, newMsg])
        setAiInput('')
        setLoadingAiResponse(true)

        try {
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" })

            // --- Build context from current orders ---
            const orderContext = myOrders.map(o => ({
                id: o._id,
                price: o.price,
                payment_status: o.payment_status,
                delivery_status: o.delivery_status,
                date: o.date
            }))

            const prompt = `
        You are a helpful e-commerce assistant for a seller dashboard.
        Here is the seller's order data in JSON format:
        ${JSON.stringify(orderContext, null, 2)}

        Answer the user's query about their orders concisely and clearly.
        If they ask for stats, calculate from the data.
        If they ask about specific order IDs, reference from the data.
        User's question: "${newMsg.text}"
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
    {/* Search */}
    <Search
      setParPage={setParPage}
      setSearchValue={setSearchValue}
      searchValue={searchValue}
    />

    {/* Orders Table */}
    <div className="relative overflow-x-auto mt-4">
      <table className="w-full text-sm text-left text-gray-700">
        <thead className="text-sm text-indigo-700 uppercase border-b border-indigo-200 bg-white rounded-lg shadow-sm">
          <tr>
            <th scope="col" className="py-3 px-4">Order Id</th>
            <th scope="col" className="py-3 px-4">Price</th>
            <th scope="col" className="py-3 px-4">Payment Status</th>
            <th scope="col" className="py-3 px-4">Order Status</th>
            <th scope="col" className="py-3 px-4">Date</th>
            <th scope="col" className="py-3 px-4">Action</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-indigo-100 rounded-lg shadow-inner">
          {myOrders.map((d, i) => (
            <tr
              key={i}
              className="hover:bg-indigo-50 transition rounded-lg"
            >
              <td className="py-3 px-4 font-medium text-indigo-700 whitespace-nowrap">
                #{d._id}
              </td>
              <td className="py-3 px-4 font-medium text-gray-600 whitespace-nowrap">
                ₹{d.price}
              </td>
              <td className="py-3 px-4 font-medium whitespace-nowrap">
                <span
                  className={`px-2 py-1 rounded-lg text-xs font-semibold ${
                    d.payment_status === "paid"
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-600"
                  }`}
                >
                  {d.payment_status}
                </span>
              </td>
              <td className="py-3 px-4 font-medium whitespace-nowrap">
                <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-lg text-xs font-semibold">
                  {d.delivery_status}
                </span>
              </td>
              <td className="py-3 px-4 font-medium text-gray-600 whitespace-nowrap">
                {d.date}
              </td>
              <td className="py-3 px-4">
                <Link
                  to={`/seller/dashboard/order/details/${d._id}`}
                  className="p-2 bg-gradient-to-r from-green-400 to-teal-400 rounded-lg shadow hover:shadow-green-200/70 flex justify-center items-center text-white transition"
                >
                  <FaEye />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    {/* Pagination */}
    {totalOrder > parPage && (
      <div className="w-full flex justify-end mt-4">
        <Pagination
          pageNumber={currentPage}
          setPageNumber={setCurrentPage}
          totalItem={totalOrder}
          parPage={parPage}
          showItem={3}
        />
      </div>
    )}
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
        <button onClick={() => setShowAiChat(false)} className="hover:text-gray-200">
          <IoMdClose />
        </button>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 p-3 overflow-y-auto bg-pink-50/40 space-y-2">
        {aiMessages.map((m, i) => (
          <div key={i} className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`px-3 py-2 rounded-lg max-w-[75%] text-sm shadow ${
                m.sender === "user"
                  ? "bg-indigo-100 text-indigo-800"
                  : "bg-purple-100 text-purple-800"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loadingAiResponse && <p className="text-gray-400 text-sm">AI is typing...</p>}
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

export default Orders
