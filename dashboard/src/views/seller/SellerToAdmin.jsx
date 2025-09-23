import React, { useEffect, useState, useRef } from 'react'
import { send_message_seller_admin, messageClear, get_seller_message, updateAdminMessage } from '../../store/Reducers/chatReducer'
import { useDispatch, useSelector } from 'react-redux'
import { socket } from '../../utils/utils'
import adminImage from '../../assets/admin.jpg'
import sellerImage from '../../assets/seller.png'
import { IoMdClose } from 'react-icons/io'
import { FaRobot } from 'react-icons/fa'
import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_API_KEY = 'AIzaSyDKGScBW7qx36ZqAe_QV0YAX1onycc75-Q';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

const cleanGeminiResponse = (text) => {
    if (!text) return "[]";
    return text.replace(/```json|```/g, "").trim();
};

const SellerToAdmin = () => {
    const scrollRef = useRef()
    const { userInfo } = useSelector(state => state.auth)
    const { seller_admin_message, successMessage, activeAdmin } = useSelector(state => state.chat)
    const dispatch = useDispatch()
    const [text, setText] = useState('')

    // --- AI Chat State ---
    const [showAiChat, setShowAiChat] = useState(false)
    const [aiMessages, setAiMessages] = useState([])
    const [aiInput, setAiInput] = useState('')
    const [loadingAiResponse, setLoadingAiResponse] = useState(false)
    const aiScrollRef = useRef()

    useEffect(() => {
        dispatch(get_seller_message())
    }, [])

    const send = (e) => {
        e.preventDefault()
        dispatch(send_message_seller_admin({
            senderId: userInfo._id,
            receverId: '',
            message: text,
            senderName: userInfo.name
        }))
        setText('')
    }

    // --- AI Chatbot send ---
    // --- AI Chatbot send ---
    const sendAiMessage = async (e) => {
        e.preventDefault()
        if (!aiInput.trim()) return

        const newMsg = { sender: 'user', text: aiInput }
        setAiMessages(prev => [...prev, newMsg])
        setAiInput('')
        setLoadingAiResponse(true)

        try {
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" })

            // --- Build context from seller ↔ admin chat ---
            const chatContext = seller_admin_message.map(m => ({
                sender: m.senderId === userInfo._id ? "Seller" : "Admin",
                message: m.message,
                time: m.createdAt
            }))

            const prompt = `
        You are an AI assistant helping a seller with their support conversations.

        Here is the recent seller ↔ admin conversation history:
        ${JSON.stringify(chatContext, null, 2)}

        The seller asked: "${newMsg.text}"

        Guidelines:
        - If the question is about past messages, use the chat history.
        - Summarize conversations if asked, highlighting important issues or resolutions.
        - Use emojis like 📩, ⚠️, ✅ to make answers clearer.
        - If the info is not in the context, politely explain that.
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


    useEffect(() => {
        socket.on('receved_admin_message', msg => {
            dispatch(updateAdminMessage(msg))
        })
    }, [])

    useEffect(() => {
        if (successMessage) {
            socket.emit('send_message_seller_to_admin', seller_admin_message[seller_admin_message.length - 1])
            dispatch(messageClear())
        }
    }, [successMessage])

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [seller_admin_message])

    useEffect(() => {
        aiScrollRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [aiMessages])

    return (
        <div className="px-2 lg:px-7 py-5">
  <div className="w-full bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-100 px-4 py-4 rounded-2xl shadow-md h-[calc(100vh-140px)]">
    <div className="flex w-full h-full relative">

      {/* Seller to Admin Chat */}
      <div className="w-full md:pl-4 flex flex-col justify-between">

        {/* Header */}
        <div className="flex justify-between items-center mb-3">
          <div className="flex justify-start items-center gap-3">
            <div className="relative">
              <img
                className="w-[42px] h-[42px] border-2 border-green-400 max-w-[42px] p-[2px] rounded-full shadow"
                src={adminImage}
                alt=""
              />
              {activeAdmin && (
                <div className="w-[10px] h-[10px] bg-green-400 rounded-full absolute right-0 bottom-0"></div>
              )}
            </div>
            <h2 className="text-base text-gray-800 font-semibold">Support</h2>
          </div>
        </div>

        {/* Messages */}
        <div className="bg-white flex-1 rounded-xl p-4 overflow-y-auto shadow-inner border border-gray-200">
          {seller_admin_message.map((m, i) => (
            <div
              ref={scrollRef}
              key={i}
              className={`w-full flex ${
                userInfo._id !== m.senderId ? "justify-start" : "justify-end"
              } items-center mb-3`}
            >
              <div className="flex justify-start items-start gap-2 md:px-3 py-1 max-w-full lg:max-w-[85%]">
                {userInfo._id !== m.senderId && (
                  <img
                    className="w-[38px] h-[38px] border-2 border-white rounded-full max-w-[38px] p-[3px] shadow"
                    src={adminImage}
                    alt="image"
                  />
                )}
                <div
                  className={`flex justify-center items-start flex-col w-fit px-3 py-2 rounded-xl text-white shadow ${
                    userInfo._id !== m.senderId
                      ? "bg-gradient-to-r from-orange-400 to-pink-500 shadow-orange-300/50"
                      : "bg-gradient-to-r from-blue-400 to-indigo-500 shadow-blue-300/50"
                  }`}
                >
                  <span>{m.message}</span>
                </div>
                {userInfo._id === m.senderId && (
                  <img
                    className="w-[38px] h-[38px] border-2 border-white rounded-full max-w-[38px] p-[3px] shadow"
                    src={userInfo.image ? userInfo.image : sellerImage}
                    alt=""
                  />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <form onSubmit={send} className="flex gap-3 mt-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 outline-none bg-white text-gray-800 placeholder-gray-400"
            type="text"
            placeholder="Input your message"
          />
          <button className="bg-gradient-to-r from-cyan-400 to-teal-500 hover:shadow-lg hover:scale-105 transition font-semibold w-[85px] h-[38px] rounded-xl text-white flex justify-center items-center shadow">
            Send
          </button>
        </form>
      </div>

      {/* --- AI Chat Floating Button --- */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setShowAiChat(!showAiChat)}
          className="bg-gradient-to-r from-indigo-500 to-purple-500 hover:shadow-lg hover:scale-105 transition text-white p-4 rounded-full shadow flex items-center justify-center"
          title="AI Assistant"
        >
          <FaRobot size={24} />
        </button>
      </div>

      {/* --- AI Chat Window --- */}
      {showAiChat && (
        <div className="fixed bottom-20 right-6 w-80 h-[420px] bg-gradient-to-br from-white via-indigo-50 to-purple-100 rounded-2xl shadow-xl flex flex-col overflow-hidden z-50 border border-gray-200">
          <div className="bg-gradient-to-r from-indigo-500 to-purple-500 px-4 py-2 text-white flex justify-between items-center">
            <h2 className="font-semibold text-sm">AI Assistant</h2>
            <button onClick={() => setShowAiChat(false)} className="hover:scale-110 transition">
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
                  className={`px-3 py-2 rounded-xl shadow text-sm ${
                    m.sender === "user"
                      ? "bg-gradient-to-r from-blue-400 to-indigo-500 text-white"
                      : "bg-gradient-to-r from-gray-200 to-gray-300 text-gray-800"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loadingAiResponse && (
              <p className="text-gray-500 text-sm">AI is typing...</p>
            )}
            <div ref={aiScrollRef}></div>
          </div>

          {/* Input */}
          <form className="flex p-2 gap-2 border-t border-gray-200" onSubmit={sendAiMessage}>
            <input
              className="flex-1 px-3 py-2 rounded-xl outline-none bg-white border border-gray-300 shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 text-gray-800 placeholder-gray-400"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder="Ask AI..."
            />
            <button
              type="submit"
              className="bg-gradient-to-r from-indigo-500 to-purple-500 px-4 rounded-xl text-white shadow hover:shadow-lg hover:scale-105 transition"
            >
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  </div>
</div>

    )
}

export default SellerToAdmin
