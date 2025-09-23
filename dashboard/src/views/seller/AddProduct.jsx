import React, { useEffect, useState, useRef, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { BsImages } from 'react-icons/bs'
import { IoCloseSharp } from 'react-icons/io5'
import { useSelector, useDispatch } from 'react-redux'
import toast from 'react-hot-toast'
import { PropagateLoader } from 'react-spinners'
import JoditEditor from 'jodit-react';
import { overrideStyle } from '../../utils/utils'
import { get_category } from '../../store/Reducers/categoryReducer'
import { add_product, messageClear } from '../../store/Reducers/productReducer'
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';


import { GoogleGenerativeAI } from "@google/generative-ai";

// --- AI UTILITIES ---

// IMPORTANT: Storing API keys in the frontend is a major security risk.
// For a production app, this key should be on a backend server and called via a proxy API.
const GEMINI_API_KEY = 'AIzaSyBmuUL-u3mPBppRdKZz3rS_RGceIuQ6pw0';

const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

// --- Helper: Convert File, Blob, or URL to Gemini inlineData ---
const toBase64 = async (input) => {
  if (!input) return null;

  // Case 1: File or Blob
  if (input instanceof File || input instanceof Blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(input);
      reader.onload = () => resolve(reader.result.split(",")[1]); // strip prefix
      reader.onerror = (error) => reject(error);
    });
  }

  // Case 2: URL string
  if (typeof input === "string" && input.startsWith("http")) {
    const response = await fetch(input);
    const blob = await response.blob();
    return await toBase64(blob); // recurse safely with Blob
  }

  console.warn("⚠️ Unsupported input type for toBase64:", input);
  return null; // return null instead of throwing
};

// --- Helper: Convert File/Blob to Gemini generative part ---
const fileToGenerativePart = async (file) => {
  const base64EncodedData = await toBase64(file);
  if (!base64EncodedData) return null;

  return {
    inlineData: { data: base64EncodedData, mimeType: file.type || "image/png" },
  };
};

// --- Clean Gemini text responses ---
const cleanGeminiResponse = (text) => {
  if (!text) return "[]";
  return text.replace(/```json|```/g, "").trim();
};

// --- AI Functions ---

export const fetchNameSuggestions = async ({ name, category, brand }) => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = `Based on the product idea "${name}" in the "${category}" category by "${brand}", suggest 5 catchy, SEO-friendly names. Output ONLY a valid JSON array of strings.`;
    const result = await model.generateContent(prompt);
    return JSON.parse(cleanGeminiResponse(result.response.text()) || "[]");
  } catch (e) {
    console.error("Name Suggestion Error:", e);
    return [];
  }
};

export const fetchPriceSuggestions = async ({ name, category, brand }) => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = `For a product named "${name}" in the "${category}" category by "${brand}", suggest 5 competitive price points. Output ONLY a valid JSON array of numbers.`;
    const result = await model.generateContent(prompt);
    return JSON.parse(cleanGeminiResponse(result.response.text()) || "[]");
  } catch (e) {
    console.error("Price Suggestion Error:", e);
    return [];
  }
};

export const fetchDiscountSuggestions = async ({ price }) => {
  if (!price || price <= 0) return [];
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = `For a product priced at $${price}, suggest 5 effective introductory discount percentages. Output ONLY a valid JSON array of numbers.`;
    const result = await model.generateContent(prompt);
    return JSON.parse(cleanGeminiResponse(result.response.text()) || "[]");
  } catch (e) {
    console.error("Discount Suggestion Error:", e);
    return [];
  }
};

export const fetchDescriptionSuggestion = async ({ name, category, brand, description }) => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = `Write a compelling, SEO-optimized e-commerce product description for "${name}" by "${brand}". The description should be engaging, highlight key features and benefits, and use HTML for paragraphs and bullet points.`;
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (e) {
    console.error("Description Suggestion Error:", e);
    return "Error generating description.";
  }
};

export const fetchImageSuggestions = async ({ images, name }) => {
  if (!images || images.length === 0) return [];

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const imageParts = (await Promise.all(images.map(fileToGenerativePart))).filter(Boolean);

    const prompt = `You are an e-commerce photography consultant. 
Analyze these images for a product named "${name}". 
Provide a **bulleted list** of actionable tips to improve them for an online store. 
Focus on lighting, background, angles, and composition. 
Keep suggestions short and practical.`;

    const result = await model.generateContent([prompt, ...imageParts]);
    const text = await result.response.text();

    return text
      .split(/\n|\*/g)
      .map((s) => s.trim())
      .filter(Boolean);
  } catch (e) {
    console.error("Image Suggestion Error:", e);
    return ["Error analyzing images."];
  }
};

// --- Gemini image generation ---
export const generateBestProductImage = async ({ name, description, category, images }) => {
  console.log("🚀 Starting image generation...");

  if (!images || images.length === 0) {
    console.warn("⚠️ No images provided.");
    return null;
  }

  try {
    const photo = images[0];
    console.log("📸 Using first image:", photo.name);

    const form = new FormData();
    form.append('image_file', photo);

    const prompt = `
Enhance this product image for a premium e-commerce listing.
Product Name: ${name}
Category: ${category}
Description: ${description}
Ensure it is bright, sharp, high-res, on a clean background, and optimized for online store listings.
    `;
    form.append('prompt', prompt);
    console.log("✏️ Prompt prepared:", prompt);

    // Define your APIs with keys
    const apis = [
      {
        url: 'https://clipdrop-api.co/replace-background/v1',
        key: '9e01b8be60831ad04a2060f7510c710c180646efab547f0216cdbbd2658379a7936d8461dd97a659ae99001e36e87dd0'
      },
      {
        url: 'https://clipdrop-api.co/replace-background/v1',
        key: 'c76296e97d48fc30e3d573de74a64799b1c6bb2cf7d082f51fba21ed0c8a9432f6804abd8fdee6a454432369606768cf'
      }
    ];

    // Pick a random API
    const api = apis[Math.floor(Math.random() * apis.length)];
    console.log("🌐 Using API:", api.url);

    const response = await fetch(api.url, {
      method: 'POST',
      headers: {
        'x-api-key': api.key,
      },
      body: form,
    });

    console.log("⏳ Response received, status:", response.status);

    if (!response.ok) {
      console.error("❌ API Error:", response.statusText);
      return null;
    }

    const buffer = await response.arrayBuffer();
    console.log("📝 Response converted to array buffer, size:", buffer.byteLength);

    // Browser-compatible arrayBuffer to base64
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode(...chunk);
    }
    const base64 = btoa(binary);
    console.log("🔗 Base64 string created, length:", base64.length);

    const dataUrl = `data:image/png;base64,${base64}`;
    console.log("✅ Image generation complete.");
    return dataUrl;

  } catch (e) {
    console.error("❌ Image generation error:", e);
    return null;
  }
};





// --- Final summary ---
export const fetchFinalSummary = async (productState) => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = `You are a meticulous e-commerce manager. Review this product listing and provide a final summary and a checklist of its strengths and weaknesses.
- Name: ${productState.name}
- Brand: ${productState.brand}
- Price: $${productState.price}
- Discount: ${productState.discount}%
- Stock: ${productState.stock}
- Description: ${productState.description.replace(/<[^>]*>?/gm, '')}

Provide your feedback in Markdown format.`;

    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (e) {
    console.error("Summary Suggestion Error:", e);
    return "Error generating summary.";
  }
};


const AddProduct = () => {

    const editor = useRef(null);
    const dispatch = useDispatch();

    const [content, setContent] = useState("");
    const [category, setCategory] = useState("");
    const [images, setImages] = useState([]);
    const [imageShow, setImageShow] = useState([]);
    const [enhancedImages, setEnhancedImages] = useState([]);

    // Granular AI state
    const [aiLoading, setAiLoading] = useState({
        name: false,
        price: false,
        discount: false,
        description: false,
        image: false,
        summary: false,
        betterImage: false,
    });
    const [aiSuggestions, setAiSuggestions] = useState({
        names: [],
        prices: [],
        discounts: [],
        imageTips: [],
        summary: "",
    });

    const [aiMenuOpen, setAiMenuOpen] = useState(false);

    const { categorys } = useSelector((state) => state.category);
    const { successMessage, errorMessage, loader } = useSelector(
        (state) => state.product
    );
    const { userInfo } = useSelector((state) => state.auth);

    useEffect(() => {
        dispatch(
            get_category({
                searchValue: "",
                parPage: "",
                page: "",
            })
        );
    }, [dispatch]);

    const [state, setState] = useState({
        name: "",
        description: "",
        discount: "",
        price: "",
        brand: "",
        stock: "",
    });

    const inputHandle = (e) => {
        setState({
            ...state,
            [e.target.name]: e.target.value,
        });
    };

    const [cateShow, setCateShow] = useState(false);
    const [allCategory, setAllCategory] = useState([]);
    const [searchValue, setSearchValue] = useState("");

    const categorySearch = (e) => {
        const value = e.target.value;
        setSearchValue(value);
        if (value) {
            let srcValue = allCategory.filter(
                (c) => c.name.toLowerCase().indexOf(value.toLowerCase()) > -1
            );
            setAllCategory(srcValue);
        } else {
            setAllCategory(categorys);
        }
    };

    const handleAISuggestion = async (type) => {
        setAiLoading((prev) => ({ ...prev, [type]: true }));
        try {
            switch (type) {
                case "name": {
                    if (!state.name || !category || !state.brand) {
                        toast.error("Enter a Name, Category, and Brand first.");
                        return;
                    }
                    const names = await fetchNameSuggestions({
                        name: state.name,
                        category,
                        brand: state.brand,
                    });
                    setAiSuggestions((prev) => ({ ...prev, names }));
                    break;
                }
                case "price": {
                    if (!state.name || !category || !state.brand) {
                        toast.error("Enter a Name, Category, and Brand first.");
                        return;
                    }
                    const prices = await fetchPriceSuggestions({
                        name: state.name,
                        category,
                        brand: state.brand,
                    });
                    setAiSuggestions((prev) => ({ ...prev, prices }));
                    break;
                }
                case "discount": {
                    if (!state.price) {
                        toast.error("Enter a Price first.");
                        return;
                    }
                    const discounts = await fetchDiscountSuggestions({
                        price: state.price,
                    });
                    setAiSuggestions((prev) => ({ ...prev, discounts }));
                    break;
                }
                case "description": {
                    if (!state.name || !category || !state.brand || !content) {
                        toast.error(
                            "Enter a Name, Category, Brand and a crude description first."
                        );
                        return;
                    }
                    const description = await fetchDescriptionSuggestion({
                        name: state.name,
                        category,
                        brand: state.brand,
                        description: content,
                    });
                    setContent(description);
                    break;
                }
                case "image": {
                    if (images.length === 0) {
                        toast.error("Upload at least one image first.");
                        return;
                    }
                    const imageTips = await fetchImageSuggestions({
                        images: images.slice(0, 4),
                        name: state.name,
                    });
                    setAiSuggestions((prev) => ({ ...prev, imageTips }));
                    break;
                }
                case "betterImage": {
                    if (images.length === 0) {
                        toast.error("Upload at least one image first.");
                        return;
                    }

                    // Generate all enhanced images in parallel
                    const results = await Promise.all(
                        images.map((img) =>
                            generateBestProductImage({
                                name: state.name,
                                description: content,
                                category,
                                images: [img],
                            })
                        )
                    );

                    const mapped = results
                        .map((url, i) => (url ? { url, index: i } : null))
                        .filter(Boolean);

                    setEnhancedImages(mapped);
                    break;
                }
                case "summary": {
                    if (!state.name || !category || !state.brand || !content) {
                        toast.error(
                            "Enter a Name, Category, Brand and a crude description first."
                        );
                        return;
                    }
                    const summary = await fetchFinalSummary({
                        ...state,
                        description: content,
                        category,
                    });
                    setAiSuggestions((prev) => ({ ...prev, summary }));
                    break;
                }
                default:
                    break;
            }
        } finally {
            setAiLoading((prev) => ({ ...prev, [type]: false }));
            setAiMenuOpen(false); // auto-close dropdown after action
        }
    };

    const inmageHandle = (e) => {
        const files = e.target.files;
        const length = files.length;

        if (length > 0) {
            setImages([...images, ...files]);
            let imageUrl = [];

            for (let i = 0; i < length; i++) {
                imageUrl.push({ url: URL.createObjectURL(files[i]) });
            }
            setImageShow([...imageShow, ...imageUrl]);
        }
    };

    const changeImage = (img, index) => {
        if (img) {
            let tempUrl = imageShow;
            let tempImages = images;

            tempImages[index] = img;
            tempUrl[index] = { url: URL.createObjectURL(img) };
            setImageShow([...tempUrl]);
            setImages([...tempImages]);
        }
    };

    const removeImage = (i) => {
        const filterImage = images.filter((img, index) => index !== i);
        const filterImageUrl = imageShow.filter((img, index) => index !== i);
        setImages(filterImage);
        setImageShow(filterImageUrl);
    };

    useEffect(() => {
        setAllCategory(categorys);
    }, [categorys]);

    const add = (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append("name", state.name);
        formData.append("description", content);
        formData.append("price", state.price);
        formData.append("stock", state.stock);
        formData.append("category", category);
        formData.append("discount", state.discount);
        formData.append("shopName", userInfo?.shopInfo?.shopName);
        formData.append("brand", state.brand);

        for (let i = 0; i < images.length; i++) {
            formData.append("images", images[i]);
        }
        dispatch(add_product(formData));
    };

    useEffect(() => {
        if (errorMessage) {
            toast.error(errorMessage);
            dispatch(messageClear());
        }
        if (successMessage) {
            toast.success(successMessage);
            dispatch(messageClear());
            setState({
                name: "",
                description: "",
                discount: "",
                price: "",
                brand: "",
                stock: "",
            });
            setImageShow([]);
            setImages([]);
            setCategory("");
            setEnhancedImages([]);
        }
    }, [successMessage, errorMessage, dispatch]);

    return (
        <div className="px-2 lg:px-7 pt-5">
            <div className="w-full p-6 rounded-2xl bg-gradient-to-r from-pink-50 via-violet-50 to-sky-50 shadow-md shadow-pink-100/50 border border-pink-100">
                {/* --- Header --- */}
                <div className="flex justify-between items-center pb-4">
                    <h1 className="text-violet-600 text-xl font-semibold">🌸 Add Product (AI Enhanced)</h1>
                    <Link to="/seller/dashboard/products" className="text-pink-500 hover:underline">
                        Products
                    </Link>
                </div>

                <form onSubmit={add}>
                    {/* --- Name & Brand --- */}
                    <div className="flex flex-col md:flex-row gap-4 w-full text-gray-700">
                        <div className="flex flex-col w-full gap-1">
                            <label htmlFor="name">Product Name</label>
                            <input
                                id="name"
                                type="text"
                                name="name"
                                onChange={inputHandle}
                                value={state.name}
                                className="px-3 py-2 rounded-md border border-pink-200 bg-white/70 backdrop-blur text-gray-800 focus:ring-2 focus:ring-pink-300 outline-none"
                                placeholder="Enter product name"
                            />
                            <div className="flex gap-2 mt-2 flex-wrap">
                                {aiSuggestions.names.map((n, i) => (
                                    <span
                                        key={i}
                                        onClick={() => setState(p => ({ ...p, name: n }))}
                                        className="bg-gradient-to-r from-pink-400 to-violet-500 text-white px-2 py-1 rounded-md cursor-pointer text-xs shadow hover:scale-105 transition"
                                    >
                                        {n}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-col w-full gap-1">
                            <label htmlFor="brand">Brand</label>
                            <input
                                id="brand"
                                type="text"
                                name="brand"
                                onChange={inputHandle}
                                value={state.brand}
                                className="px-3 py-2 rounded-md border border-violet-200 bg-white/70 backdrop-blur text-gray-800 focus:ring-2 focus:ring-violet-300 outline-none"
                                placeholder="Enter brand"
                            />
                        </div>
                    </div>

                    {/* --- Category & Stock --- */}
                    <div className="flex flex-col mb-3 md:flex-row gap-4 w-full text-gray-700 mt-4">
                        <div className="flex flex-col w-full gap-1 relative">
                            <label htmlFor="category">Category</label>
                            <input
                                readOnly
                                onClick={() => setCateShow(!cateShow)}
                                className="px-4 py-2 focus:ring-2 focus:ring-sky-300 outline-none bg-white/70 border border-sky-200 rounded-md text-gray-800 cursor-pointer"
                                value={category}
                                type="text"
                                placeholder="--select category--"
                                id="category"
                            />
                            {cateShow && (
                                <div className="absolute top-[105%] bg-white w-full border border-sky-200 rounded-md shadow-md z-50">
                                    <div className="w-full p-2">
                                        <input
                                            value={searchValue}
                                            onChange={categorySearch}
                                            className="px-3 py-2 w-full border border-gray-200 rounded-md text-gray-700 focus:ring-2 focus:ring-sky-300 outline-none"
                                            type="text"
                                            placeholder="Search category..."
                                        />
                                    </div>
                                    <div className="max-h-[200px] overflow-y-auto">
                                        {allCategory.map((c, i) => (
                                            <span
                                                key={i}
                                                className={`px-4 py-2 hover:bg-sky-100 w-full cursor-pointer transition ${category === c.name ? "bg-sky-200 font-medium" : ""}`}
                                                onClick={() => {
                                                    setCateShow(false);
                                                    setCategory(c.name);
                                                    setSearchValue("");
                                                    setAllCategory(categorys);
                                                }}
                                            >
                                                {c.name}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col w-full gap-1">
                            <label htmlFor="stock">Stock</label>
                            <input
                                className="px-4 py-2 focus:ring-2 focus:ring-emerald-300 outline-none bg-white/70 border border-emerald-200 rounded-md text-gray-800"
                                onChange={inputHandle}
                                value={state.stock}
                                type="number"
                                min="0"
                                placeholder="Product stock"
                                name="stock"
                                id="stock"
                            />
                        </div>
                    </div>

                    {/* --- Price & Discount --- */}
                    <div className="flex flex-col mb-3 md:flex-row gap-4 w-full text-gray-700 mt-4">
                        <div className="flex flex-col w-full gap-1">
                            <label htmlFor="price">Price</label>
                            <input
                                id="price"
                                type="number"
                                name="price"
                                onChange={inputHandle}
                                value={state.price}
                                className="px-3 py-2 rounded-md border border-pink-200 bg-white/70 backdrop-blur text-gray-800 focus:ring-2 focus:ring-pink-300 outline-none"
                                placeholder="Enter price"
                            />
                            <div className="flex gap-2 mt-2 flex-wrap">
                                {aiSuggestions.prices.map((p, i) => (
                                    <span
                                        key={i}
                                        onClick={() => setState(prev => ({ ...prev, price: p }))}
                                        className="bg-gradient-to-r from-emerald-400 to-teal-500 text-white px-2 py-1 rounded-md cursor-pointer text-xs shadow hover:scale-105 transition"
                                    >
                                        ${p}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-col w-full gap-1">
                            <label htmlFor="discount">Discount (%)</label>
                            <input
                                id="discount"
                                type="number"
                                name="discount"
                                onChange={inputHandle}
                                value={state.discount}
                                className="px-3 py-2 rounded-md border border-yellow-200 bg-white/70 backdrop-blur text-gray-800 focus:ring-2 focus:ring-yellow-300 outline-none"
                                placeholder="Enter discount %"
                            />
                            <div className="flex gap-2 mt-2 flex-wrap">
                                {aiSuggestions.discounts.map((d, i) => (
                                    <span
                                        key={i}
                                        onClick={() => setState(prev => ({ ...prev, discount: d }))}
                                        className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white px-2 py-1 rounded-md cursor-pointer text-xs shadow hover:scale-105 transition"
                                    >
                                        {d}%
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* --- Description --- */}
                    <div className="flex flex-col w-full gap-1 text-gray-700 mb-5">
                        <label htmlFor="description">Description</label>
                        <div className="rounded-lg border border-violet-200 overflow-hidden">
                            <JoditEditor
                                id="description"
                                ref={editor}
                                value={content}
                                onBlur={newContent => setContent(newContent)}
                            />
                        </div>
                    </div>

                    {/* Images */}
                    <div className="grid lg:grid-cols-4 grid-cols-1 md:grid-cols-3 sm:grid-cols-2 gap-4 w-full text-gray-700 mb-4">
                        {imageShow.map((img, i) => (
                            <div key={i} className="h-[180px] relative rounded-lg overflow-hidden shadow-md border border-gray-200">
                                <label htmlFor={`image-${i}`}>
                                    <img className="w-full h-full object-cover" src={img.url} alt={`product-${i}`} />
                                </label>
                                <input
                                    onChange={(e) => changeImage(e.target.files[0], i)}
                                    type="file"
                                    id={`image-${i}`}
                                    className="hidden"
                                />
                                <span
                                    onClick={() => removeImage(i)}
                                    className="p-2 z-10 cursor-pointer bg-rose-500 text-white absolute top-1 right-1 rounded-full shadow hover:scale-110 transition"
                                >
                                    <IoCloseSharp />
                                </span>
                            </div>
                        ))}
                        <label
                            className="flex justify-center items-center flex-col h-[180px] cursor-pointer border-2 border-dashed border-gray-300 hover:border-pink-400 hover:bg-pink-50 w-full text-gray-500 rounded-lg transition"
                            htmlFor="image"
                        >
                            <span>
                                <BsImages />
                            </span>
                            <span>Select Image</span>
                        </label>
                        <input multiple onChange={inmageHandle} className="hidden" type="file" id="image" />
                    </div>

                    {/* AI Image Tools */}
                    {images.length > 0 && (
                        <div className="mt-4 p-6 bg-gradient-to-r from-violet-50 via-pink-50 to-sky-50 rounded-2xl shadow-md border border-violet-100 space-y-4">
                            {aiSuggestions.imageTips.length > 0 && (
                                <ul className="list-disc pl-5 text-violet-600">
                                    {aiSuggestions.imageTips.map((tip, i) => (
                                        <li key={i}>{tip}</li>
                                    ))}
                                </ul>
                            )}

                            {/* Enhanced Images */}
                            {enhancedImages.length > 0 && (
                                <div className="mt-3">
                                    <h3 className="text-violet-600 mb-2 font-medium">AI Enhanced Images</h3>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                        {enhancedImages.map((img, i) => (
                                            <div key={i} className="relative group">
                                                <img
                                                    src={img.url}
                                                    alt={`AI Enhanced ${i}`}
                                                    className="rounded-md border border-gray-200 shadow-md cursor-pointer hover:opacity-80"
                                                    onClick={() => {
                                                        const tempImages = [...images];
                                                        const tempImageShow = [...imageShow];

                                                        fetch(img.url)
                                                            .then((res) => res.blob())
                                                            .then((blob) => {
                                                                const file = new File([blob], `enhanced-${i}.png`, { type: "image/png" });
                                                                tempImages[img.index] = file;
                                                                tempImageShow[img.index] = { url: img.url };
                                                                setImages(tempImages);
                                                                setImageShow(tempImageShow);
                                                                toast.success(`Replaced image ${img.index + 1} with AI enhanced version!`);
                                                            });
                                                    }}
                                                />
                                                <span className="absolute bottom-1 left-1 bg-pink-500 text-xs text-white px-2 py-1 rounded opacity-0 group-hover:opacity-100 shadow">
                                                    Click to Replace
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* --- AI Final Summary --- */}
                    {aiSuggestions.summary && (
                        <div className="mt-6 p-6 rounded-2xl bg-gradient-to-r from-sky-50 via-violet-50 to-pink-50 shadow-md border border-sky-100">
                            <h2 className="text-lg font-semibold text-violet-600 mb-2">📊 AI Final Review</h2>
                            <div className="prose prose-sm text-gray-700">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>{aiSuggestions.summary}</ReactMarkdown>
                            </div>
                        </div>
                    )}

                    {/* --- Submit Button --- */}
                    <div className="flex mt-6">
                        <button
                            disabled={loader}
                            className="bg-gradient-to-r from-pink-400 to-violet-500 hover:scale-105 transition text-white px-6 py-2 rounded-md shadow-md"
                        >
                            {loader ? <PropagateLoader color="#fff" /> : "Add Product"}
                        </button>
                    </div>
                </form>
            </div>

            {/* --- Floating AI Button with Dropdown --- */}
            <div className="fixed bottom-6 right-6 z-50">
                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setAiMenuOpen(!aiMenuOpen)}
                        className="w-14 h-14 rounded-full bg-gradient-to-r from-pink-400 to-violet-500 text-white shadow-lg flex items-center justify-center text-2xl hover:scale-110 transition"
                    >
                        🤖
                    </button>

                    {aiMenuOpen && (
                        <div className="absolute bottom-16 right-0 bg-white/80 backdrop-blur rounded-2xl shadow-lg border border-gray-100 w-56 py-2 animate-fadeIn">
                            {[
                                { type: "name", label: "✨ Suggest Name" },
                                { type: "price", label: "💲 Suggest Price" },
                                { type: "discount", label: "🏷️ Suggest Discount" },
                                { type: "description", label: "📝 Improve Description" },
                                { type: "image", label: "🖼️ Analyze Images" },
                                { type: "betterImage", label: "🌟 Generate Best Images" },
                                { type: "summary", label: "📊 Final Review" },
                            ].map((item) => (
                                <button
                                    key={item.type}
                                    onClick={() => handleAISuggestion(item.type)}
                                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-pink-100 transition"
                                >
                                    {aiLoading[item.type] ? "⏳ Working..." : item.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>

    );
}

export default AddProduct

// 9e01b8be60831ad04a2060f7510c710c180646efab547f0216cdbbd2658379a7936d8461dd97a659ae99001e36e87dd0