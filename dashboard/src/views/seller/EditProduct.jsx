import React, { useEffect, useState, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { PropagateLoader } from 'react-spinners'
import toast from 'react-hot-toast'
import { get_category } from '../../store/Reducers/categoryReducer'
import { get_product, messageClear, update_product, product_image_update } from '../../store/Reducers/productReducer'
import JoditEditor from 'jodit-react'
import { overrideStyle } from '../../utils/utils'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { GoogleGenerativeAI } from "@google/generative-ai";


const cleanGeminiResponse = (text) => {
    if (!text) return "[]";
    return text.replace(/```json|```/g, "").trim();
};

const fetchGeminiImageSuggestions = async ({ name, description, category, images }) => {
    try {
        console.log("🚀 Starting Gemini Image Suggestions Fetch...");
        console.log("📝 Input Details:", { name, description, category, imageCount: images?.length || 0 });

        const genAI = new GoogleGenerativeAI('AIzaSyDKGScBW7qx36ZqAe_QV0YAX1onycc75-Q');
        console.log("🔑 GoogleGenerativeAI client initialized");

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        console.log("🤖 Gemini model loaded: gemini-2.5-flash");

        // Convert image URLs into inlineData parts
        console.log("📸 Processing image URLs into inlineData...");
        const imageParts = await Promise.all(
            (images || []).map(async (imgUrl, index) => {
                console.log(`🌐 Fetching image #${index + 1}:`, imgUrl);
                const res = await fetch(imgUrl);
                console.log(`📦 Image #${index + 1} fetched, converting to ArrayBuffer...`);
                const buffer = await res.arrayBuffer();
                console.log(`🔄 Image #${index + 1} converted to inlineData`);
                return {
                    inlineData: {
                        data: btoa(
                            new Uint8Array(buffer).reduce(
                                (data, byte) => data + String.fromCharCode(byte),
                                ""
                            )
                        ),
                        mimeType: "image/jpeg",
                    },
                };
            })
        );

        console.log("✅ All images processed into inlineData:", imageParts.length);

        const prompt = `
You are a professional e-commerce photography consultant.
Analyze the given product images and details below:

- Product: ${name}
- Description: ${description}
- Category: ${category}

Provide 5 actionable improvements to make these product photos more appealing for online shoppers.
Suggestions should cover aspects like lighting, angles, backgrounds, missing shots, and presentation.

Output as a clear bullet list (not JSON).
        `;

        console.log("📝 Prompt prepared, sending to Gemini model...");

        // FIX: wrap prompt as { text: prompt }
        const result = await model.generateContent([
            { text: prompt },
            ...imageParts
        ]);

        console.log("📨 Gemini response received");

        const text = result.response.text();
        console.log("✅ Raw Image Suggestions:", text);

        const suggestions = text.split("\n").filter((line) => line.trim() !== "");
        console.log("🎯 Parsed Image Suggestions:", suggestions);

        return suggestions;
    } catch (error) {
        console.error("❌ Error fetching Gemini image suggestions:", error);
        return [];
    }
};



// 1️⃣ Name suggestions
const fetchGeminiNameSuggestions = async ({ name, description, category, brand, stock }) => {
    try {
        console.log("🚀 Fetching name suggestions from Gemini...");
        const genAI = new GoogleGenerativeAI('AIzaSyDKGScBW7qx36ZqAe_QV0YAX1onycc75-Q');
        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            systemInstruction: { role: "You are an e-commerce product analyst. Suggest 5 catchy and relevant product names." },
            generationConfig: { temperature: 0.7, topK: 30, topP: 0.9 }
        });

        const prompt = `
Product details:
Name: ${name}
Description: ${description}
Category: ${category}
Brand: ${brand}
Stock: ${stock}

Provide a list of 5 unique, catchy, and marketable product names.
Output only names as JSON array.
    `;
        console.log("📝 Prompt for names:", prompt);

        const result = await model.generateContent(prompt);

        const rawText = result.response.text();
        console.log("✅ Raw Name suggestions received:", rawText);

        const cleaned = cleanGeminiResponse(rawText);
        console.log("🧹 Cleaned Name suggestions:", cleaned);

        return JSON.parse(cleaned || "[]");
    } catch (error) {
        console.error("❌ Error fetching Gemini name suggestions:", error);
        return [];
    }
};

// 2️⃣ Price suggestions
const fetchGeminiPriceSuggestions = async ({ name, description, category, brand, stock, currentPrice }) => {
    try {
        console.log("🚀 Fetching price suggestions from Gemini...");
        const genAI = new GoogleGenerativeAI('AIzaSyDKGScBW7qx36ZqAe_QV0YAX1onycc75-Q');
        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            systemInstruction: { role: "You are an e-commerce pricing analyst. Suggest optimal price ranges." },
            generationConfig: { temperature: 0.7, topK: 30, topP: 0.9 }
        });

        const prompt = `
Product details:
Name: ${name}
Description: ${description}
Category: ${category}
Brand: ${brand}
Stock: ${stock}
Current price: ${currentPrice}

Suggest 5 reasonable price points based on market trends and customer behavior.
Output only prices as JSON array of numbers.
    `;
        console.log("📝 Prompt for prices:", prompt);

        const result = await model.generateContent(prompt);

        const rawText = result.response.text();
        console.log("✅ Raw Price suggestions received:", rawText);

        const cleaned = cleanGeminiResponse(rawText);
        console.log("🧹 Cleaned Price suggestions:", cleaned);

        return JSON.parse(cleaned || "[]");
    } catch (error) {
        console.error("❌ Error fetching Gemini price suggestions:", error);
        return [];
    }
};

// 3️⃣ Discount suggestions
const fetchGeminiDiscountSuggestions = async ({ name, description, category, brand, stock, price }) => {
    try {
        console.log("🚀 Fetching discount suggestions from Gemini...");
        const genAI = new GoogleGenerativeAI('AIzaSyDKGScBW7qx36ZqAe_QV0YAX1onycc75-Q');
        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            systemInstruction: { role: "You are an e-commerce sales analyst. Suggest optimal discount percentages." },
            generationConfig: { temperature: 0.7, topK: 30, topP: 0.9 }
        });

        const prompt = `
Product details:
Name: ${name}
Description: ${description}
Category: ${category}
Brand: ${brand}
Stock: ${stock}
Price: ${price}

Suggest 5 optimal discount percentages that maximize sales without hurting margin.
Output only numbers as JSON array.
    `;
        console.log("📝 Prompt for discounts:", prompt);

        const result = await model.generateContent(prompt);

        const rawText = result.response.text();
        console.log("✅ Raw Discount suggestions received:", rawText);

        const cleaned = cleanGeminiResponse(rawText);
        console.log("🧹 Cleaned Discount suggestions:", cleaned);

        return JSON.parse(cleaned || "[]");
    } catch (error) {
        console.error("❌ Error fetching Gemini discount suggestions:", error);
        return [];
    }
};

// ✅ Combined function
export const fetchGeminiSuggestions = async ({
    name, description, category, brand, stock, price, images = []
}) => {
    try {
        console.log("🌟 Starting combined Gemini suggestions fetch...");
        console.log("📦 Input Data:", { name, description, category, brand, stock, price, imagesCount: images.length });

        const [names, prices, discounts, imageSuggestions] = await Promise.all([
            (async () => {
                console.log("🔍 Fetching Gemini Name Suggestions...");
                const result = await fetchGeminiNameSuggestions({ name, description, category, brand, stock });
                console.log("✅ Name Suggestions fetched:", result);
                return result;
            })(),
            (async () => {
                console.log("💰 Fetching Gemini Price Suggestions...");
                const result = await fetchGeminiPriceSuggestions({ name, description, category, brand, stock, currentPrice: price });
                console.log("✅ Price Suggestions fetched:", result);
                return result;
            })(),
            (async () => {
                console.log("🏷️ Fetching Gemini Discount Suggestions...");
                const result = await fetchGeminiDiscountSuggestions({ name, description, category, brand, stock, price });
                console.log("✅ Discount Suggestions fetched:", result);
                return result;
            })(),
            (async () => {
                if (images.length > 0) {
                    console.log(`🖼️ Fetching Gemini Image Suggestions... (${images.length} images provided)`);
                    const result = await fetchGeminiImageSuggestions({ images, name, description, category, brand });
                    console.log("✅ Image Suggestions fetched:", result);
                    return result;
                } else {
                    console.log("⚠️ No images provided, skipping image suggestions.");
                    return "No images provided, skipping image suggestions.";
                }
            })()
        ]);

        console.log("🎯 All Gemini suggestions fetched successfully!");
        console.log("📝 Final Suggestions ->", {
            names,
            prices,
            discounts,
            imageSuggestions
        });

        return {
            names,
            price: prices,
            discount: discounts,
            imageSuggestions
        };
    } catch (error) {
        console.error("❌ Error fetching Gemini suggestions:", error);
        return { names: [], price: [], discount: [], imageSuggestions: "Error" };
    }
};



const EditProduct = () => {
    const editor = useRef(null)
    const { productId } = useParams()
    const dispatch = useDispatch()

    const { categorys, loader: categoryLoader } = useSelector(state => state.category)
    const { product, loader, errorMessage, successMessage, productInsights } = useSelector(state => state.product)

    const [state, setState] = useState({
        name: '',
        description: '',
        discount: '',
        price: '',
        brand: '',
        stock: ''
    })

    const [suggestions, setSuggestions] = useState({ names: [], price: [], discount: [] })
    const [loadingSuggestions, setLoadingSuggestions] = useState(false)
    const [cateShow, setCateShow] = useState(false)
    const [category, setCategory] = useState('')
    const [allCategory, setAllCategory] = useState([])
    const [searchValue, setSearchValue] = useState('')
    const [imageShow, setImageShow] = useState([])
    const [content, setContent] = useState('')

    // Fetch categories
    useEffect(() => {
        dispatch(get_category({ searchValue: '', parPage: '', page: '' }))
    }, [dispatch])

    // Fetch product
    useEffect(() => {
        console.log("🔄 Fetching product with ID:", productId)
        dispatch(get_product(productId))
    }, [dispatch, productId])

    // Prefill data and fetch suggestions
    useEffect(() => {
        if (product) {
            console.log("📦 Full product object received:", product)
            console.log("🖼️ Product images received:", product.images)

            setState({
                name: product.name || '',
                description: product.description || '',
                discount: product.discount || '',
                price: product.price || '',
                brand: product.brand || '',
                stock: product.stock || ''
            })
            setContent(product.description || '')
            setCategory(product.category || '')

            if (product.images && product.images.length > 0) {
                console.log("✅ Setting images into state:", product.images)
                setImageShow(product.images)
            } else {
                console.warn("⚠️ No images found for this product")
            }

            fetchSuggestions({
                name: product.name,
                description: product.description,
                category: product.category,
                brand: product.brand,
                stock: product.stock,
                price: product.price,
                images: product.images || []   // ✅ send images for Gemini image analysis
            })
        }
    }, [product])

    // Update categories list
    useEffect(() => {
        if (categorys.length > 0) setAllCategory(categorys)
    }, [categorys])

    // Handle notifications
    useEffect(() => {
        if (errorMessage) {
            console.error("❌ Error:", errorMessage)
            toast.error(errorMessage)
            dispatch(messageClear())
        }
        if (successMessage) {
            console.log("✅ Success:", successMessage)
            toast.success(successMessage)
            dispatch(messageClear())
        }
    }, [successMessage, errorMessage, dispatch])

    const inputHandle = e => {
        const { name, value } = e.target
        console.log(`⌨️ Input change -> ${name}:`, value)
        setState(prev => ({ ...prev, [name]: value }))
    }

    const categorySearch = e => {
        const value = e.target.value
        setSearchValue(value)
        console.log("🔎 Searching category:", value)
        if (value) {
            const srcValue = allCategory.filter(c => c.name.toLowerCase().includes(value.toLowerCase()))
            setAllCategory(srcValue)
        } else {
            setAllCategory(categorys)
        }
    }

    const changeImage = (img, files) => {
        console.log("🖼️ Attempting to change image:", img)
        if (files.length > 0) {
            console.log("📤 New image file selected:", files[0])
            dispatch(product_image_update({ oldImage: img, newImage: files[0], productId }))
        } else {
            console.warn("⚠️ No new file selected for image replacement")
        }
    }

    const fetchSuggestions = async details => {
        console.log("🤖 Fetching AI suggestions with details:", details)
        setLoadingSuggestions(true)
        try {
            const result = await fetchGeminiSuggestions(details)
            console.log("✅ Suggestions received:", result)
            setSuggestions(result)
        } catch (err) {
            console.error('❌ Failed to fetch suggestions', err)
        } finally {
            setLoadingSuggestions(false)
        }
    }

    const update = e => {
        e.preventDefault()
        console.log("📝 Submitting update with state:", state)
        dispatch(update_product({ ...state, productId }))
    }

    if ((!product.name && loader) || categoryLoader) {
        console.log("⏳ Loading product/category data...")
        return (
            <div className="flex justify-center items-center h-screen">
                <PropagateLoader color="#36d7b7" size={15} />
            </div>
        )
    }

    return (
        <div className="px-2 lg:px-7 pt-5">
            <div className="w-full p-4 bg-[#283046] rounded-md">
                <div className="flex justify-between items-center pb-4">
                    <h1 className="text-[#d0d2d6] text-xl font-semibold">Edit Product</h1>
                    <Link
                        className="bg-blue-500 hover:shadow-blue-500/50 hover:shadow-lg text-white rounded-sm px-7 py-2 my-2"
                        to="/seller/dashboard/products"
                    >
                        Products
                    </Link>
                </div>

                <form onSubmit={update}>
                    {/* Product Name */}
                    <div className="flex flex-col mb-3 gap-2 w-full relative">
                        <label htmlFor="name">Product Name</label>
                        <input
                            id="name"
                            name="name"
                            value={state.name}
                            onChange={inputHandle}
                            type="text"
                            placeholder="product name"
                            className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#283046] border border-slate-700 rounded-md text-[#d0d2d6]"
                        />
                        {loadingSuggestions ? (
                            <PropagateLoader color="#36d7b7" size={10} className="mt-2" />
                        ) : (
                            <div className="flex gap-2 mt-2 flex-wrap">
                                {suggestions.names.map((n, i) => (
                                    <span
                                        key={i}
                                        onClick={() => setState(prev => ({ ...prev, name: n }))}
                                        className="bg-indigo-600 px-3 py-1 rounded cursor-pointer hover:bg-indigo-500 text-white"
                                    >
                                        {n}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Brand */}
                    <div className="flex flex-col mb-3 w-full gap-1">
                        <label htmlFor="brand">Product Brand</label>
                        <input
                            id="brand"
                            name="brand"
                            value={state.brand}
                            onChange={inputHandle}
                            type="text"
                            placeholder="product brand"
                            className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#283046] border border-slate-700 rounded-md text-[#d0d2d6]"
                        />
                    </div>

                    {/* Category & Stock */}
                    <div className="flex flex-col mb-3 md:flex-row gap-4 w-full text-[#d0d2d6]">
                        <div className="flex flex-col w-full gap-1 relative">
                            <label htmlFor="category">Category</label>
                            <input
                                readOnly
                                onClick={() => setCateShow(!cateShow)}
                                className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#283046] border border-slate-700 rounded-md text-[#d0d2d6]"
                                value={category}
                                type="text"
                                placeholder="--select category--"
                                id="category"
                            />
                            <div className={`absolute top-[101%] bg-slate-800 w-full transition-all ${cateShow ? 'scale-100' : 'scale-0'}`}>
                                <div className="w-full px-4 py-2 fixed">
                                    <input
                                        value={searchValue}
                                        onChange={categorySearch}
                                        className="px-3 py-1 w-full focus:border-indigo-500 outline-none bg-transparent border border-slate-700 rounded-md text-[#d0d2d6] overflow-hidden"
                                        type="text"
                                        placeholder="search"
                                    />
                                </div>
                                <div className="pt-14"></div>
                                <div className="flex justify-start items-start flex-col h-[200px] overflow-x-scroll">
                                    {allCategory.length > 0 &&
                                        allCategory.map((c, i) => (
                                            <span
                                                key={i}
                                                className={`px-4 py-2 hover:bg-indigo-500 hover:text-white hover:shadow-lg w-full cursor-pointer ${category === c.name && 'bg-indigo-500'
                                                    }`}
                                                onClick={() => {
                                                    setCateShow(false)
                                                    setCategory(c.name)
                                                    setSearchValue('')
                                                    setAllCategory(categorys)
                                                }}
                                            >
                                                {c.name}
                                            </span>
                                        ))}
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col w-full gap-1">
                            <label htmlFor="stock">Stock</label>
                            <input
                                className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#283046] border border-slate-700 rounded-md text-[#d0d2d6]"
                                onChange={inputHandle}
                                value={state.stock}
                                type="number"
                                min="0"
                                placeholder="product stock"
                                name="stock"
                                id="stock"
                            />
                        </div>
                    </div>

                    {/* Price & Discount with suggestions */}
                    <div className="flex flex-col mb-3 md:flex-row gap-4 w-full">
                        {/* Price */}
                        <div className="flex flex-col w-full gap-1 relative">
                            <label htmlFor="price">Price</label>
                            <input
                                id="price"
                                name="price"
                                value={state.price}
                                onChange={inputHandle}
                                type="number"
                                placeholder="price"
                                className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#283046] border border-slate-700 rounded-md text-[#d0d2d6]"
                            />
                            <div className="flex gap-2 mt-2 flex-wrap">
                                {suggestions.price.map((p, i) => (
                                    <span
                                        key={i}
                                        onClick={() => setState(prev => ({ ...prev, price: p }))}
                                        className="bg-green-600 px-3 py-1 rounded cursor-pointer hover:bg-green-500 text-white"
                                    >
                                        {p}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Discount */}
                        <div className="flex flex-col w-full gap-1 relative">
                            <label htmlFor="discount">Discount</label>
                            <input
                                id="discount"
                                name="discount"
                                value={state.discount}
                                onChange={inputHandle}
                                type="number"
                                placeholder="%discount%"
                                className="px-4 py-2 focus:border-indigo-500 outline-none bg-[#283046] border border-slate-700 rounded-md text-[#d0d2d6]"
                            />
                            <div className="flex gap-2 mt-2 flex-wrap">
                                {suggestions.discount.map((d, i) => (
                                    <span
                                        key={i}
                                        onClick={() => setState(prev => ({ ...prev, discount: d }))}
                                        className="bg-yellow-600 px-3 py-1 rounded cursor-pointer hover:bg-yellow-500 text-white"
                                    >
                                        {d}%
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Description */}
                    <div className="flex flex-col w-full gap-1 text-[#d0d2d6] mb-5">
                        <label htmlFor="description">Description</label>
                        <JoditEditor ref={editor} value={content} tabIndex={1} onBlur={newContent => setContent(newContent)} />
                    </div>

                    {/* Images */}
                    <div className="grid lg:grid-cols-4 grid-cols-1 md:grid-cols-3 sm:grid-cols-2 sm:gap-4 gap-3 w-full text-[#d0d2d6] mb-4">
                        {imageShow &&
                            imageShow.length > 0 &&
                            imageShow.map((img, i) => (
                                <div key={i}>
                                    <label className="h-[180px]" htmlFor={i}>
                                        <img className="h-full" src={img} alt="" />
                                    </label>
                                    <input onChange={e => changeImage(img, e.target.files)} type="file" id={i} className="hidden" />
                                </div>
                            ))}
                    </div>
                    {/* ✅ Image Suggestions */}
                    {suggestions?.imageSuggestions && (
                        <div className="mt-6 p-6 bg-[#111827] rounded-xl shadow-lg border border-gray-700">
                            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                                🖼️ Image Suggestions
                                <span className="px-2 py-1 text-xs rounded-full bg-indigo-500 text-white">
                                    Analyzed
                                </span>
                            </h2>

                            <ReactMarkdown
                                remarkPlugins={[remarkGfm]}
                                components={{
                                    h3: ({ node, ...props }) => (
                                        <h3
                                            {...props}
                                            className="text-lg text-indigo-400 border-b border-gray-700 pb-1 mt-6"
                                        />
                                    ),
                                    h4: ({ node, ...props }) => (
                                        <h4 {...props} className="text-md text-pink-400 mt-4" />
                                    ),
                                    hr: () => <div className="my-4 border-t border-gray-700" />,
                                    li: ({ node, children, ...props }) => {
                                        const text = React.Children.toArray(children)
                                            .map((c) => (typeof c === "string" ? c : ""))
                                            .join("")
                                            .toLowerCase()

                                        let badge = "ℹ️"
                                        let textColor = "text-gray-200"

                                        if (text.includes("critical")) {
                                            badge = "🚨"
                                            textColor = "text-red-300"
                                        } else if (text.includes("warning")) {
                                            badge = "⚠️"
                                            textColor = "text-yellow-300"
                                        } else if (text.includes("good") || text.includes("success")) {
                                            badge = "✅"
                                            textColor = "text-green-300"
                                        } else if (text.includes("improve") || text.includes("optimize")) {
                                            badge = "✨"
                                            textColor = "text-blue-300"
                                        }

                                        return (
                                            <li
                                                {...props}
                                                className={`flex items-start gap-2 p-1 rounded-md ${textColor}`}
                                            >
                                                <span className="text-sm">{badge}</span>
                                                <span>{children}</span>
                                            </li>
                                        )
                                    },
                                    p: ({ node, ...props }) => (
                                        <p {...props} className="text-gray-300 leading-relaxed" />
                                    ),
                                }}
                            >
                                {Array.isArray(suggestions.imageSuggestions)
                                    ? suggestions.imageSuggestions.join("\n\n") // ✅ convert array -> markdown string
                                    : String(suggestions.imageSuggestions)}
                            </ReactMarkdown>
                        </div>
                    )}



                    {/* Update Button */}
                    <div className="flex">
                        <button
                            disabled={loader}
                            className="bg-blue-500 w-[190px] hover:shadow-blue-500/20 hover:shadow-lg text-white rounded-md px-7 py-2 mb-3 flex justify-center items-center"
                        >
                            {loader ? <PropagateLoader color="#fff" cssOverride={overrideStyle} /> : 'Update product'}
                        </button>
                    </div>
                </form>

                {/* Insights */}
                {productInsights && typeof productInsights === 'string' ? (
                    <div className="mt-6 p-6 bg-[#111827] rounded-xl shadow-lg border border-gray-700">
                        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                            📊 AI Insights
                            <span className="px-2 py-1 text-xs rounded-full bg-indigo-500 text-white">Analyzed</span>
                        </h2>
                        <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                                h3: ({ ...props }) => <h3 {...props} className="text-lg text-indigo-400 border-b border-gray-700 pb-1 mt-6" />,
                                h4: ({ ...props }) => <h4 {...props} className="text-md text-pink-400 mt-4" />,
                                hr: () => <div className="my-4 border-t border-gray-700" />,
                                li: ({ children, ...props }) => {
                                    let badge = 'ℹ️'
                                    let textColor = 'text-gray-200'
                                    const text = String(children).toLowerCase()
                                    if (text.includes('critical')) {
                                        badge = '🚨'
                                        textColor = 'text-red-300'
                                    } else if (text.includes('warning')) {
                                        badge = '⚠️'
                                        textColor = 'text-yellow-300'
                                    } else if (text.includes('good') || text.includes('success')) {
                                        badge = '✅'
                                        textColor = 'text-green-300'
                                    }
                                    return (
                                        <li {...props} className={`flex items-start gap-2 p-1 rounded-md ${textColor}`}>
                                            <span className="text-sm">{badge}</span>
                                            <span>{children}</span>
                                        </li>
                                    )
                                },
                                p: ({ ...props }) => <p {...props} className="text-gray-300 leading-relaxed" />
                            }}
                        >
                            {productInsights}
                        </ReactMarkdown>
                    </div>
                ) : (
                    <p className="mt-4 text-gray-400">⚠️ Insights not available or No data available</p>
                )}
            </div>
        </div>
    )
}

export default EditProduct