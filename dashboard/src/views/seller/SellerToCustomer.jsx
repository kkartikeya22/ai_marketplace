import React, { useEffect, useRef, useState } from 'react'
import { IoMdClose } from 'react-icons/io'
import { FaList } from 'react-icons/fa'
import { FaRobot } from 'react-icons/fa'
import toast from 'react-hot-toast'
import { useParams, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
    get_customers,
    messageClear,
    get_customer_message,
    send_message,
    updateMessage
} from '../../store/Reducers/chatReducer'
import { socket } from '../../utils/utils'
import { BsEmojiSmile } from 'react-icons/bs'

// --- Gemini 2.5 Flash frontend SDK ---
import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_API_KEY = 'AIzaSyDKGScBW7qx36ZqAe_QV0YAX1onycc75-Q';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

const cleanGeminiResponse = (text) => {
    if (!text) return "[]";
    return text.replace(/```json|```/g, "").trim();
};

const SellerToCustomer = () => {

    const scrollRef = useRef()
    const { userInfo } = useSelector(state => state.auth)
    const { customers, currentCustomer, messages, successMessage, activeCustomer } = useSelector(state => state.chat)
    const [receverMessage, setReceverMessage] = useState('')
    const dispatch = useDispatch()
    const [text, setText] = useState('')
    const { customerId } = useParams()
    const [show, setShow] = useState(false)

    // --- AI Chatbot State ---
    const [showAiChat, setShowAiChat] = useState(false)
    const [aiMessages, setAiMessages] = useState([])
    const [aiInput, setAiInput] = useState('')
    const [loadingAiResponse, setLoadingAiResponse] = useState(false)

    useEffect(() => {
        dispatch(get_customers(userInfo._id))
    }, [])

    useEffect(() => {
        if (customerId) {
            dispatch(get_customer_message(customerId))
        }
    }, [customerId])

    const send = (e) => {
        e.preventDefault()
        dispatch(send_message({
            senderId: userInfo._id,
            receverId: customerId,
            text,
            name: userInfo?.shopInfo?.shopName
        }))
        setText('')
    }

    useEffect(() => {
        if (successMessage) {
            socket.emit('send_seller_message', messages[messages.length - 1])
            dispatch(messageClear())
        }
    }, [successMessage])

    useEffect(() => {
        socket.on('customer_message', msg => {
            setReceverMessage(msg)
        })
    }, [])

    useEffect(() => {
        if (receverMessage) {
            if (customerId === receverMessage.senderId && userInfo._id === receverMessage.receverId) {
                dispatch(updateMessage(receverMessage))
            } else {
                toast.success(receverMessage.senderName + " sent a message")
                dispatch(messageClear())
            }
        }
    }, [receverMessage])

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    // --- AI Chatbot send function ---
    // --- AI Chatbot send function ---
    const sendAiMessage = async (e) => {
        e.preventDefault()
        if (!aiInput.trim()) return

        const newMsg = { sender: 'user', text: aiInput }
        setAiMessages(prev => [...prev, newMsg])
        setAiInput('')
        setLoadingAiResponse(true)

        try {
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" })

            // --- Build context from seller ↔ customer chat ---
            const chatContext = messages.map(m => ({
                sender: m.senderId === customerId ? "Customer" : "Seller",
                message: m.message,
                time: m.createdAt
            }))

            const selectedCustomer = customers.find(c => c._id === customerId || c.fdId === customerId)
                || { name: 'Customer' }

            const prompt = `
        You are an AI support assistant for an e-commerce platform.

        Customer: ${selectedCustomer.name}
        Seller: ${userInfo?.shopInfo?.shopName || "Seller"}

        Recent conversation history:
        ${JSON.stringify(chatContext, null, 2)}

        The seller asked you: "${newMsg.text}"

        Guidelines:
        - If the seller asks about past conversations, use the chat history above.
        - Summarize conversations clearly, with a focus on customer concerns and seller responses.
        - Highlight important issues or resolutions with emojis (⚠️ issues, ✅ resolved, 📩 message).
        - If the information isn’t available in context, say so politely.
        `

            const result = await model.generateContent(prompt)
            const responseText = cleanGeminiResponse(result.response.text())

            setAiMessages(prev => [...prev, { sender: 'ai', text: responseText }])
        } catch (err) {
            console.error("AI Chat Error:", err)
            setAiMessages(prev => [...prev, { sender: 'ai', text: '🤖 Something went wrong. Try again.' }])
        } finally {
            setLoadingAiResponse(false)
        }
    }


    return (
        <div className="px-2 lg:px-7 py-5">
  <div className="w-full bg-gradient-to-r from-pink-50 to-indigo-100 px-4 py-4 rounded-2xl shadow-md h-[calc(100vh-140px)]">
    <div className="flex w-full h-full relative">

      {/* Customer Sidebar */}
      <div
        className={`w-[280px] h-full absolute z-10 ${
          show ? "-left-[16px]" : "-left-[336px]"
        } md:left-0 md:relative transition-all`}
      >
        <div className="w-full h-[calc(100vh-177px)] bg-gradient-to-b from-indigo-50 to-purple-100 rounded-xl shadow-inner md:bg-transparent overflow-y-auto">
          <div className="flex text-lg font-semibold justify-between items-center p-4 md:p-0 md:px-3 md:pb-3 text-gray-800">
            <h2>Customers</h2>
            <span
              onClick={() => setShow(!show)}
              className="block cursor-pointer md:hidden text-red-500 hover:text-red-600"
            >
              <IoMdClose />
            </span>
          </div>

          {customers.map((c, i) => (
            <Link
              key={i}
              to={`/seller/dashboard/chat-customer/${c.fdId}`}
              className="h-[60px] flex justify-start gap-2 items-center text-gray-700 px-2 py-2 mb-2 rounded-xl cursor-pointer bg-white hover:bg-indigo-100 shadow-sm transition"
            >
              <div className="relative">
                <img
                  className="w-[38px] h-[38px] border-2 border-indigo-300 rounded-full max-w-[38px] p-[2px]"
                  src={c.image || "/images/admin.jpg"}
                  alt={c.name}
                />
                {activeCustomer.some((a) => a.customerId === c.fdId) && (
                  <div className="w-[10px] h-[10px] bg-green-500 rounded-full absolute right-0 bottom-0"></div>
                )}
              </div>
              <div className="flex justify-center items-start flex-col w-full">
                <h2 className="text-sm font-semibold">{c.name}</h2>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="w-full md:w-[calc(100%-200px)] md:pl-4 flex flex-col justify-between">

        {/* Chat Header */}
        <div className="flex justify-between items-center mb-2">
          {customerId &&
            (() => {
              const selectedCustomer =
                customers.find(
                  (c) => c._id === customerId || c.fdId === customerId
                ) || { name: "Customer", image: "/images/admin.jpg" };

              return (
                <div className="flex justify-start items-center gap-3">
                  <div className="relative">
                    <img
                      className="w-[42px] h-[42px] border-2 border-green-400 rounded-full max-w-[42px] p-[2px]"
                      src={selectedCustomer.image}
                      alt={selectedCustomer.name}
                    />
                    {activeCustomer.some(
                      (a) => a.customerId === selectedCustomer._id
                    ) && (
                      <div className="w-[10px] h-[10px] bg-green-500 rounded-full absolute right-0 bottom-0"></div>
                    )}
                  </div>
                  <h2 className="text-base text-gray-800 font-semibold">
                    {selectedCustomer.name}
                  </h2>
                </div>
              );
            })()}

          <div
            onClick={() => setShow(!show)}
            className="w-[35px] flex md:hidden h-[35px] rounded-md bg-gradient-to-r from-indigo-400 to-purple-400 shadow-md hover:shadow-lg hover:scale-105 transition justify-center cursor-pointer items-center text-white"
          >
            <FaList />
          </div>
        </div>

        {/* Messages */}
        <div className="bg-white flex-1 rounded-xl p-3 overflow-y-auto shadow-inner">
          {customerId ? (
            messages.map((m, i) => {
              const isCustomer = m.senderId === customerId;
              const selectedCustomer =
                customers.find(
                  (c) => c._id === customerId || c.fdId === customerId
                ) || { name: "Customer", image: "/images/admin.jpg" };
              const sender = isCustomer ? selectedCustomer : userInfo;

              return (
                <div
                  ref={scrollRef}
                  key={i}
                  className={`w-full flex ${
                    isCustomer ? "justify-start" : "justify-end"
                  } items-center mb-3`}
                >
                  <div className="flex justify-start items-start gap-2 md:px-3 py-2 max-w-full lg:max-w-[80%]">
                    {isCustomer && (
                      <img
                        className="w-[38px] h-[38px] border-2 border-indigo-300 rounded-full max-w-[38px] p-[3px]"
                        src={sender.image || "/images/admin.jpg"}
                        alt={sender.name}
                      />
                    )}
                    <div
                      className={`px-3 py-2 rounded-2xl shadow-md text-sm text-white ${
                        isCustomer
                          ? "bg-gradient-to-r from-orange-400 to-pink-400 shadow-orange-200"
                          : "bg-gradient-to-r from-blue-400 to-indigo-400 shadow-indigo-200"
                      }`}
                    >
                      <span>{m.message}</span>
                    </div>
                    {!isCustomer && (
                      <img
                        className="w-[38px] h-[38px] border-2 border-indigo-300 rounded-full max-w-[38px] p-[3px]"
                        src={sender.image || "/images/admin.jpg"}
                        alt={sender.name}
                      />
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="w-full h-full flex justify-center items-center flex-col gap-2 text-gray-500">
              <BsEmojiSmile className="text-3xl" />
              <span>Select Customer</span>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={send} className="flex gap-3 mt-3">
          <input
            readOnly={!customerId}
            onChange={(e) => setText(e.target.value)}
            value={text}
            className="flex-1 px-3 py-2 rounded-xl border border-indigo-200 focus:border-indigo-400 focus:ring focus:ring-indigo-200 outline-none bg-white text-gray-800 shadow-sm"
            type="text"
            placeholder="Type your message..."
          />
          <button
            disabled={!customerId}
            className="shadow-md bg-gradient-to-r from-cyan-400 to-teal-400 hover:scale-105 transition text-sm font-semibold px-5 rounded-xl text-white flex justify-center items-center"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  </div>

  {/* --- AI Chat Floating Button --- */}
  <div className="fixed bottom-6 right-6 z-50">
    <button
      onClick={() => setShowAiChat(!showAiChat)}
      className="bg-gradient-to-r from-indigo-400 to-purple-500 hover:scale-110 transition text-white p-4 rounded-full shadow-lg flex items-center justify-center"
      title="AI Assistant"
    >
      <FaRobot size={24} />
    </button>
  </div>

  {/* --- AI Chat Window --- */}
  {showAiChat && (
    <div className="fixed bottom-20 right-6 w-80 h-[400px] bg-gradient-to-b from-indigo-50 to-purple-100 rounded-2xl shadow-lg flex flex-col overflow-hidden z-50">
      <div className="bg-gradient-to-r from-indigo-400 to-purple-500 px-4 py-2 text-white flex justify-between items-center">
        <h2 className="font-semibold text-sm">AI Assistant</h2>
        <button onClick={() => setShowAiChat(false)}>
          <IoMdClose />
        </button>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 p-3 overflow-y-auto">
        {aiMessages.map((m, i) => (
          <div
            key={i}
            className={`mb-2 flex ${
              m.sender === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`px-3 py-2 rounded-xl shadow-md text-sm text-white ${
                m.sender === "user"
                  ? "bg-gradient-to-r from-blue-400 to-indigo-400"
                  : "bg-gradient-to-r from-gray-400 to-gray-600"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loadingAiResponse && (
          <p className="text-gray-500 text-sm italic">AI is typing...</p>
        )}
      </div>

      {/* Input */}
      <form className="flex p-2 gap-2" onSubmit={sendAiMessage}>
        <input
          className="flex-1 px-3 py-2 rounded-xl outline-none border border-indigo-200 focus:border-indigo-400 bg-white text-gray-800 shadow-sm"
          value={aiInput}
          onChange={(e) => setAiInput(e.target.value)}
          placeholder="Ask AI..."
        />
        <button
          type="submit"
          className="bg-gradient-to-r from-indigo-400 to-purple-500 px-3 rounded-xl text-white shadow-md hover:scale-105 transition"
        >
          Send
        </button>
      </form>
    </div>
  )}
</div>

    )
}

export default SellerToCustomer
