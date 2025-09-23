import React, { useState, useEffect, useRef } from 'react';
import { FaEdit, FaTrash, FaRobot } from 'react-icons/fa';
import { IoMdClose } from 'react-icons/io';
import { Link } from 'react-router-dom';
import { GiKnightBanner } from 'react-icons/gi';
import { useSelector, useDispatch } from 'react-redux';
import Pagination from '../Pagination';
import Search from '../components/Search';
import { get_products, delete_product } from '../../store/Reducers/productReducer';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { PropagateLoader } from 'react-spinners';
import { overrideStyle } from '../../utils/utils';
import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_API_KEY = 'AIzaSyDKGScBW7qx36ZqAe_QV0YAX1onycc75-Q';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

const cleanGeminiResponse = (text) => {
    if (!text) return "[]";
    return text.replace(/```json|```/g, "").trim();
};

const Products = () => {
    const dispatch = useDispatch();
    const { products, totalProduct, insights, loader } = useSelector(state => state.product);
    const [currentPage, setCurrentPage] = useState(1);
    const [searchValue, setSearchValue] = useState('');
    const [parPage, setParPage] = useState(5);

    // AI Chat State
    const [showAiChat, setShowAiChat] = useState(false);
    const [aiMessages, setAiMessages] = useState([]);
    const [aiInput, setAiInput] = useState('');
    const [loadingAiResponse, setLoadingAiResponse] = useState(false);
    const aiScrollRef = useRef();

    useEffect(() => {
        dispatch(get_products({ parPage: parseInt(parPage), page: parseInt(currentPage), searchValue }));
    }, [searchValue, currentPage, parPage, dispatch]);

    const handleDelete = (productId) => {
        dispatch(delete_product(productId)).then(() => {
            dispatch(get_products({ parPage: parseInt(parPage), page: parseInt(currentPage), searchValue }));
        });
    };

    const sendAiMessage = async (e) => {
        e.preventDefault();
        if (!aiInput.trim()) return;

        const newMsg = { sender: 'user', text: aiInput };
        setAiMessages(prev => [...prev, newMsg]);
        setAiInput('');
        setLoadingAiResponse(true);

        try {
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

            // --- Add Context Here ---
            const context = `
        You are an AI assistant for an e-commerce admin dashboard.
        Current context:
        - Total Products: ${totalProduct}
        - Products on this page: ${products.map(p => p.name).join(", ") || "No products"}
        - Insights: ${insights || "No insights available"}

        Conversation so far:
        ${aiMessages.slice(-5).map(m => `${m.sender}: ${m.text}`).join("\n")}

        User query: ${newMsg.text}
        Please give a concise, helpful response.
        `;
            // ------------------------

            const result = await model.generateContent(context);
            const responseText = cleanGeminiResponse(result.response.text());
            setAiMessages(prev => [...prev, { sender: 'ai', text: responseText }]);
        } catch (err) {
            setAiMessages(prev => [...prev, { sender: 'ai', text: '🤖 Something went wrong. Try again.' }]);
        } finally {
            setLoadingAiResponse(false);
        }
    };

    useEffect(() => {
        aiScrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [aiMessages]);


    return (
        <div className="px-2 lg:px-7 pt-5">
            <div className="w-full p-6 bg-gradient-to-r from-pink-50 via-purple-50 to-indigo-50 rounded-xl shadow-lg">
                {/* Search */}
                <Search
                    setParPage={setParPage}
                    setSearchValue={setSearchValue}
                    searchValue={searchValue}
                />

                {/* Loader */}
                {loader ? (
                    <div className="flex justify-center items-center py-20">
                        <PropagateLoader color="#6366f1" cssOverride={overrideStyle} />
                    </div>
                ) : (
                    <>
                        {/* Products Table */}
                        <div className="relative overflow-x-auto mt-5">
                            <table className="w-full text-sm text-left text-gray-700">
                                <thead className="text-sm uppercase bg-gradient-to-r from-indigo-100 via-purple-100 to-pink-100 text-gray-800 rounded-lg">
                                    <tr>
                                        <th className="py-3 px-4">No</th>
                                        <th className="py-3 px-4">Image</th>
                                        <th className="py-3 px-4">Name</th>
                                        <th className="py-3 px-4">Category</th>
                                        <th className="py-3 px-4">Brand</th>
                                        <th className="py-3 px-4">Price</th>
                                        <th className="py-3 px-4">Discount</th>
                                        <th className="py-3 px-4">Stock</th>
                                        <th className="py-3 px-4">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products.map((d, i) => (
                                        <tr
                                            key={d._id || i}
                                            className="hover:bg-gradient-to-r hover:from-indigo-50 hover:to-purple-50 transition"
                                        >
                                            <td className="py-2 px-4">{i + 1}</td>
                                            <td className="py-2 px-4">
                                                <img
                                                    className="w-[45px] h-[45px] rounded-lg shadow-md"
                                                    src={d.images[0]}
                                                    alt={d.name}
                                                />
                                            </td>
                                            <td className="py-2 px-4">{d?.name?.slice(0, 16)}...</td>
                                            <td className="py-2 px-4">{d.category}</td>
                                            <td className="py-2 px-4">{d.brand}</td>
                                            <td className="py-2 px-4">${d.price}</td>
                                            <td className="py-2 px-4">
                                                {d.discount === 0 ? "no discount" : `${d.discount}%`}
                                            </td>
                                            <td className="py-2 px-4">{d.stock}</td>
                                            <td className="py-2 px-4">
                                                <div className="flex gap-3">
                                                    <Link
                                                        to={`/seller/dashboard/edit-product/${d._id}`}
                                                        className="p-2 bg-yellow-400 rounded-lg hover:shadow-lg hover:shadow-yellow-400/50 transition"
                                                    >
                                                        <FaEdit />
                                                    </Link>
                                                    <button
                                                        onClick={() => handleDelete(d._id)}
                                                        className="p-2 bg-red-400 rounded-lg hover:shadow-lg hover:shadow-red-400/50 transition"
                                                    >
                                                        <FaTrash />
                                                    </button>
                                                    <Link
                                                        to={`/seller/dashboard/add-banner/${d._id}`}
                                                        className="p-2 bg-cyan-400 rounded-lg hover:shadow-lg hover:shadow-cyan-400/50 transition"
                                                    >
                                                        <GiKnightBanner />
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {totalProduct > parPage && (
                            <div className="w-full flex justify-end mt-4">
                                <Pagination
                                    pageNumber={currentPage}
                                    setPageNumber={setCurrentPage}
                                    totalItem={totalProduct}
                                    parPage={parPage}
                                    showItem={4}
                                />
                            </div>
                        )}

                        {/* Insights */}
                        {insights ? (
                            <div className="mt-6 p-6 bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 rounded-xl shadow-md border border-indigo-100">
                                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                                    📊 AI Insights
                                    <span className="px-2 py-1 text-xs rounded-full bg-indigo-500 text-white">
                                        Analyzed
                                    </span>
                                </h2>

                                <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                        li: ({ node, children, ...props }) => {
                                            let badge = "ℹ️";
                                            let textColor = "text-gray-600";
                                            const text = String(children).toLowerCase();

                                            if (text.includes("critical")) {
                                                badge = "🚨";
                                                textColor = "text-red-500";
                                            } else if (text.includes("warning")) {
                                                badge = "⚠️";
                                                textColor = "text-yellow-500";
                                            } else if (text.includes("good") || text.includes("success")) {
                                                badge = "✅";
                                                textColor = "text-green-600";
                                            }

                                            return (
                                                <li
                                                    {...props}
                                                    className={`flex items-start gap-2 p-1 rounded-md ${textColor}`}
                                                >
                                                    <span className="text-sm">{badge}</span>
                                                    <span>{children}</span>
                                                </li>
                                            );
                                        },
                                        p: ({ node, ...props }) => (
                                            <p
                                                {...props}
                                                className="text-gray-700 leading-relaxed"
                                            />
                                        ),
                                    }}
                                >
                                    {insights}
                                </ReactMarkdown>
                            </div>
                        ) : (
                            <p className="mt-4 text-gray-500">
                                ⚠️ Insights not available or No data available
                            </p>
                        )}
                    </>
                )}

                {/* --- AI Chat Floating Button --- */}
                <div className="fixed bottom-6 right-6 z-50">
                    <button
                        onClick={() => setShowAiChat(!showAiChat)}
                        className="bg-gradient-to-r from-indigo-400 to-purple-500 hover:from-indigo-500 hover:to-purple-600 text-white p-4 rounded-full shadow-lg flex items-center justify-center transition"
                        title="AI Assistant"
                    >
                        <FaRobot size={24} />
                    </button>
                </div>

                {/* --- AI Chat Window --- */}
                {showAiChat && (
                    <div className="fixed bottom-20 right-6 w-80 h-[400px] bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 rounded-xl shadow-xl flex flex-col overflow-hidden z-50 border border-indigo-100">
                        <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2 text-white flex justify-between items-center">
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
                                    className={`mb-2 flex ${m.sender === "user" ? "justify-end" : "justify-start"
                                        }`}
                                >
                                    <div
                                        className={`px-3 py-2 rounded-lg text-white shadow-md ${m.sender === "user"
                                                ? "bg-indigo-400"
                                                : "bg-purple-400"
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
                        <form className="flex p-2 gap-2" onSubmit={sendAiMessage}>
                            <input
                                className="flex-1 px-3 py-2 rounded-lg outline-none bg-white border border-indigo-200 text-gray-700 focus:ring-2 focus:ring-indigo-400"
                                value={aiInput}
                                onChange={(e) => setAiInput(e.target.value)}
                                placeholder="Ask AI..."
                            />
                            <button
                                type="submit"
                                className="bg-gradient-to-r from-indigo-400 to-purple-500 px-4 rounded-lg text-white shadow-md hover:from-indigo-500 hover:to-purple-600 transition"
                            >
                                Send
                            </button>
                        </form>
                    </div>
                )}
            </div>
        </div>

    );
};

export default Products;
