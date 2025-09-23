import React, { useEffect, useState,useMemo, useRef } from 'react'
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




const fetchGeminiImageSuggestions = async ({ name, description, category, images }) => {
    try {

        const genAI = new GoogleGenerativeAI('AIzaSyDKGScBW7qx36ZqAe_QV0YAX1onycc75-Q');

        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        // Convert image URLs into inlineData parts
        const imageParts = await Promise.all(
            (images || []).map(async (imgUrl, index) => {
                const res = await fetch(imgUrl);
                const buffer = await res.arrayBuffer();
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


        // FIX: wrap prompt as { text: prompt }
        const result = await model.generateContent([
            { text: prompt },
            ...imageParts
        ]);


        const text = result.response.text();

        const suggestions = text.split("\n").filter((line) => line.trim() !== "");

        return suggestions;
    } catch (error) {
        console.error("❌ Error fetching Gemini image suggestions:", error);
        return [];
    }
};



// 1️⃣ Name suggestions
const fetchGeminiNameSuggestions = async ({ name, description, category, brand, stock }) => {
    try {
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

        const result = await model.generateContent(prompt);

        const rawText = result.response.text();

        const cleaned = cleanGeminiResponse(rawText);

        return JSON.parse(cleaned || "[]");
    } catch (error) {
        console.error("❌ Error fetching Gemini name suggestions:", error);
        return [];
    }
};

// 2️⃣ Price suggestions
const fetchGeminiPriceSuggestions = async ({ name, description, category, brand, stock, currentPrice }) => {
    try {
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

        const result = await model.generateContent(prompt);

        const rawText = result.response.text();

        const cleaned = cleanGeminiResponse(rawText);

        return JSON.parse(cleaned || "[]");
    } catch (error) {
        console.error("❌ Error fetching Gemini price suggestions:", error);
        return [];
    }
};

// 3️⃣ Discount suggestions
const fetchGeminiDiscountSuggestions = async ({ name, description, category, brand, stock, price }) => {
    try {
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

        const result = await model.generateContent(prompt);

        const rawText = result.response.text();

        const cleaned = cleanGeminiResponse(rawText);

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
        console.log("🟢 Fetching Gemini suggestions for product:", { name, category, brand, stock, price, images });

        const [names, prices, discounts, imageSuggestions, bestProductImage] = await Promise.all([
            // 1️⃣ Name Suggestions
            (async () => {
                console.log("💬 Fetching name suggestions...");
                const result = await fetchGeminiNameSuggestions({ name, description, category, brand, stock });
                console.log("✅ Name suggestions received:", result);
                return result;
            })(),

            // 2️⃣ Price Suggestions
            (async () => {
                console.log("💬 Fetching price suggestions...");
                const result = await fetchGeminiPriceSuggestions({ name, description, category, brand, stock, currentPrice: price });
                console.log("✅ Price suggestions received:", result);
                return result;
            })(),

            // 3️⃣ Discount Suggestions
            (async () => {
                console.log("💬 Fetching discount suggestions...");
                const result = await fetchGeminiDiscountSuggestions({ name, description, category, brand, stock, price });
                console.log("✅ Discount suggestions received:", result);
                return result;
            })(),

            // 4️⃣ Image Suggestions (textual improvements)
            (async () => {
                if (images.length > 0) {
                    console.log("💬 Fetching image suggestions...");
                    const result = await fetchGeminiImageSuggestions({ images, name, description, category, brand });
                    console.log("✅ Image suggestions received:", result);
                    return result;
                } else {
                    console.log("⚠️ No images provided, skipping image suggestions.");
                    return "No images provided, skipping image suggestions.";
                }
            })(),

            // 5️⃣ Best Product Image (AI-enhanced image generation)
            (async () => {
                if (images.length > 0) {
                    console.log("💬 Generating best product image...");
                    const result = await generateBestProductImage({ name, description, category, images });
                    console.log("✅ Best product image result:", result);
                    return result;
                } else {
                    console.log("⚠️ No images provided, skipping best product image generation.");
                    return null;
                }
            })()
        ]);

        console.log("🟢 All Gemini suggestions fetched successfully.");
        return {
            names,
            price: prices,
            discount: discounts,
            imageSuggestions,
            bestProductImage,
        };
    } catch (error) {
        console.error("❌ Error fetching Gemini suggestions:", error);
        return { names: [], price: [], discount: [], imageSuggestions: "Error", bestProductImage: null };
    }
};

const FALLBACK_AI_IMG = "https://5.imimg.com/data5/SELLER/Default/2020/8/KZ/CS/TP/64760880/adidas-sports-shoes-500x500.jpg";


const EditProduct = () => {
  const editor = useRef(null);
  const { productId } = useParams();
  const dispatch = useDispatch();

  const { categorys, loader: categoryLoader } = useSelector((state) => state.category);
  const { product, loader, errorMessage, successMessage, productInsights } = useSelector((state) => state.product);

  const [state, setState] = useState({
    name: "",
    description: "",
    discount: "",
    price: "",
    brand: "",
    stock: "",
  });

  const [category, setCategory] = useState("");
  const [allCategory, setAllCategory] = useState([]);
  const [searchValue, setSearchValue] = useState("");
  const [cateShow, setCateShow] = useState(false);

  // IMPORTANT: can contain strings (URLs) or File objects after AI replace/local upload
  const [imageShow, setImageShow] = useState([]);

  const [content, setContent] = useState("");

  // AI states
  const [aiVisible, setAiVisible] = useState(false);
  const [aiLoading, setAiLoading] = useState({
    name: false,
    price: false,
    discount: false,
    image: false,
    bestImage: false,
  });
  const [aiSuggestions, setAiSuggestions] = useState({
    names: [],
    price: [],
    discount: [],
    imageSuggestions: [],
    bestProductImage: null,
  });

  // ───────────────────────────────────────────────────────────────────────────────
  // Helpers
  // ───────────────────────────────────────────────────────────────────────────────
  const isFile = (val) => typeof File !== "undefined" && val instanceof File;

  const urlToFile = async (url, filename) => {
    console.log("🌐 urlToFile() start:", { url, filename });
    const res = await fetch(url, { mode: "cors" });
    console.log("🌐 urlToFile() response.ok:", res.ok, "status:", res.status);
    const blob = await res.blob();
    const file = new File([blob], filename, { type: blob.type || "image/jpeg" });
    console.log("📦 urlToFile() created File:", file);
    return file;
  };

  // Create preview URLs for Files; keep URLs as-is.
  // We log both the raw imageShow and the derived preview list.
  const previewList = useMemo(() => {
    const list = imageShow.map((img) => (isFile(img) ? URL.createObjectURL(img) : img));
    console.log("🖼️ useMemo(previewList) →", list);
    return list;
  }, [imageShow]);

  // Clean up object URLs when imageShow changes
  useEffect(() => {
    return () => {
      imageShow.forEach((img, idx) => {
        if (isFile(img)) {
          try {
            URL.revokeObjectURL(previewList[idx]);
          } catch (e) {
            /* ignore */
          }
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageShow]);

  // ───────────────────────────────────────────────────────────────────────────────
  // Fetch categories
  // ───────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    dispatch(get_category({ searchValue: "", parPage: "", page: "" }));
  }, [dispatch]);

  // Fetch product
  useEffect(() => {
    console.log("📥 useEffect(get_product) → productId:", productId);
    dispatch(get_product(productId));
  }, [dispatch, productId]);

  // Prefill product data
  useEffect(() => {
    console.log("📦 useEffect(product) changed →", product);
    if (product) {
      setState({
        name: product.name || "",
        description: product.description || "",
        discount: product.discount || "",
        price: product.price || "",
        brand: product.brand || "",
        stock: product.stock || "",
      });
      setContent(product.description || "");
      setCategory(product.category || "");

      if (product.images?.length > 0) {
        console.log("🖼️ setting imageShow from product.images:", product.images);
        setImageShow(product.images); // NOTE: these are URLs from backend
      }
    }
  }, [product]);

  // Update categories list
  useEffect(() => {
    if (categorys.length > 0) setAllCategory(categorys);
  }, [categorys]);

  // Notifications
  useEffect(() => {
    if (errorMessage) {
      console.log("❌ errorMessage:", errorMessage);
      toast.error(errorMessage);
      dispatch(messageClear());
    }
    if (successMessage) {
      console.log("✅ successMessage:", successMessage);
      toast.success(successMessage);
      dispatch(messageClear());
    }
  }, [successMessage, errorMessage, dispatch]);

  // Inputs
  const inputHandle = (e) => {
    const { name, value } = e.target;
    setState((prev) => ({ ...prev, [name]: value }));
  };

  const categorySearch = (e) => {
    const value = e.target.value;
    setSearchValue(value);
    if (value) {
      const srcValue = allCategory.filter((c) => c.name.toLowerCase().includes(value.toLowerCase()));
      setAllCategory(srcValue);
    } else {
      setAllCategory(categorys);
    }
  };

  // Local device image change (works already)
  const changeImage = (oldImgUrl, files) => {
    if (files.length > 0) {
      const file = files[0];
      console.log("📤 changeImage → dispatch(product_image_update) with local File:", file);
      dispatch(product_image_update({ oldImage: oldImgUrl, newImage: file, productId }))
        .unwrap?.()
        .then((res) => console.log("✅ product_image_update success:", res))
        .catch((err) => console.error("❌ product_image_update error:", err));
    }
  };

  // ───────────────────────────────────────────────────────────────────────────────
  // AI suggestion handler (unchanged except logs)
  // ───────────────────────────────────────────────────────────────────────────────
  const handleAISuggestion = async (type) => {
    if (!product) return;
    setAiLoading((prev) => ({ ...prev, [type]: true }));

    try {
      let result;
      const details = { ...product, currentPrice: product.price };
      console.log("🤖 handleAISuggestion:", type, "details:", details);

      switch (type) {
        case "name":
          result = await fetchGeminiNameSuggestions(details);
          setAiSuggestions((prev) => ({ ...prev, names: result }));
          break;
        case "price":
          result = await fetchGeminiPriceSuggestions(details);
          setAiSuggestions((prev) => ({ ...prev, price: result }));
          break;
        case "discount":
          result = await fetchGeminiDiscountSuggestions(details);
          setAiSuggestions((prev) => ({ ...prev, discount: result }));
          break;
        case "image":
          result = await fetchGeminiImageSuggestions(details);
          setAiSuggestions((prev) => ({ ...prev, imageSuggestions: result }));
          break;
        case "bestImage": {
          let generatedImages = [];
          for (let i = 0; i < imageShow.length; i++) {
            try {
              const aiImg = await generateBestProductImage({
                ...details,
                images: [typeof imageShow[i] === "string" ? imageShow[i] : FALLBACK_AI_IMG],
              });
              generatedImages.push(aiImg || FALLBACK_AI_IMG);
            } catch (e) {
              console.error("❌ Error generating AI image:", e);
              generatedImages.push(FALLBACK_AI_IMG);
            }
          }
          console.log("🧩 AI bestProductImage suggestions:", generatedImages);
          setAiSuggestions((prev) => ({ ...prev, bestProductImage: generatedImages }));
          break;
        }
        default:
          break;
      }
    } catch (err) {
      console.error(`❌ Error fetching ${type}:`, err);
    } finally {
      setAiLoading((prev) => ({ ...prev, [type]: false }));
    }
  };

  // ───────────────────────────────────────────────────────────────────────────────
  // Replace original with AI-generated (NOW calls backend immediately)
  // ───────────────────────────────────────────────────────────────────────────────
  const replaceImage = async (index, newImgUrl) => {
    console.log("🔄 replaceImage triggered with URL:", newImgUrl, "at index:", index);

    const oldImageAtIndex = imageShow[index];
    console.log("🖼️ oldImageAtIndex:", oldImageAtIndex);

    // Convert URL → File so backend handles it like a real upload
    let file;
    try {
      file = await urlToFile(newImgUrl || FALLBACK_AI_IMG, `ai_image_${Date.now()}.jpg`);
    } catch (e) {
      console.error("❌ urlToFile failed, using fallback File:", e);
      file = await urlToFile(FALLBACK_AI_IMG, `ai_image_${Date.now()}_fallback.jpg`);
    }

    // Optimistic UI update (for preview)
    const updated = [...imageShow];
    updated[index] = file;
    setImageShow(updated);
    console.log("✅ imageShow updated locally (File inserted):", updated);

    // If old was a URL (string), we must tell backend to replace that specific slot.
    // This mirrors your working local-upload path.
    const oldImageUrlForBackend = typeof oldImageAtIndex === "string" ? oldImageAtIndex : product?.images?.[index];
    console.log("📌 oldImageUrlForBackend:", oldImageUrlForBackend);

    if (!oldImageUrlForBackend) {
      console.warn("⚠️ Could not determine oldImageUrlForBackend. Skipping backend replace for this image.");
      return;
    }

    console.log("📤 Dispatching product_image_update with File…");
    dispatch(product_image_update({ oldImage: oldImageUrlForBackend, newImage: file, productId }))
      .unwrap?.()
      .then((res) => {
        console.log("✅ product_image_update success:", res);
        // Optional: refresh product to pull canonical URLs after upload
        dispatch(get_product(productId));
      })
      .catch((err) => {
        console.error("❌ product_image_update error:", err);
        // Optional: roll back UI if backend failed
        setImageShow((prev) => {
          const rollback = [...prev];
          rollback[index] = oldImageAtIndex;
          console.log("↩️ Rolling back imageShow due to backend error:", rollback);
          return rollback;
        });
      });
  };

  // ───────────────────────────────────────────────────────────────────────────────
  // Update non-image fields (images are handled by product_image_update)
  // ───────────────────────────────────────────────────────────────────────────────
  const update = (e) => {
    e.preventDefault();
    console.log("📝 update() called");
    console.log("📸 Current imageShow (for debug):", imageShow);
    console.log("🧾 Will NOT send images here. Images are updated via product_image_update.");

    const payload = {
      ...state,
      productId,
      category,
      description: content,
      // images: DO NOT send here to avoid conflicts with image-specific API
    };

    console.log("📦 update_product payload:", payload);

    dispatch(update_product(payload))
      .unwrap?.()
      .then((res) => console.log("✅ update_product success:", res))
      .catch((err) => console.error("❌ update_product error:", err));
  };

  // ───────────────────────────────────────────────────────────────────────────────
  // Loading
  // ───────────────────────────────────────────────────────────────────────────────
  if ((!product?.name && loader) || categoryLoader) {
    return (
      <div className="flex justify-center items-center h-screen">
        <PropagateLoader color="#36d7b7" size={15} />
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────────
  // Render
  // ───────────────────────────────────────────────────────────────────────────────
  return (
    <div className="px-2 lg:px-7 pt-5">
  <div className="w-full p-6 bg-gradient-to-br from-pink-50 via-violet-50 to-sky-50 rounded-2xl shadow-lg">
    <div className="flex justify-between items-center pb-4 border-b border-indigo-200">
      <h1 className="text-gray-800 text-2xl font-semibold">✏️ Edit Product</h1>
      <Link
        className="bg-gradient-to-r from-indigo-500 to-blue-500 hover:shadow-indigo-500/40 hover:shadow-lg text-white rounded-lg px-6 py-2 transition-all duration-300"
        to="/seller/dashboard/products"
      >
        Products
      </Link>
    </div>

    <form onSubmit={update} className="mt-6 space-y-6">
      {/* Product Name */}
      <div className="flex flex-col gap-2 w-full relative">
        <label htmlFor="name" className="text-gray-700 font-medium">Product Name</label>
        <input
          id="name"
          name="name"
          value={state.name}
          onChange={inputHandle}
          type="text"
          placeholder="product name"
          className="px-4 py-2 focus:border-indigo-500 outline-none bg-white border border-indigo-100 rounded-xl shadow-sm"
        />
        <div className="flex gap-2 mt-2 flex-wrap">
          {aiSuggestions.names.map((n, i) => (
            <span
              key={i}
              onClick={() => setState((prev) => ({ ...prev, name: n }))}
              className="bg-indigo-500 px-3 py-1 rounded-full cursor-pointer hover:bg-indigo-400 text-white text-sm shadow-md"
            >
              {n}
            </span>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div className="flex flex-col gap-2 w-full">
        <label htmlFor="brand" className="text-gray-700 font-medium">Product Brand</label>
        <input
          id="brand"
          name="brand"
          value={state.brand}
          onChange={inputHandle}
          type="text"
          placeholder="product brand"
          className="px-4 py-2 focus:border-indigo-500 outline-none bg-white border border-indigo-100 rounded-xl shadow-sm"
        />
      </div>

      {/* Category & Stock */}
      <div className="flex flex-col md:flex-row gap-4 w-full">
        <div className="flex flex-col w-full gap-2 relative">
          <label htmlFor="category" className="text-gray-700 font-medium">Category</label>
          <input
            readOnly
            onClick={() => setCateShow(!cateShow)}
            className="px-4 py-2 focus:border-indigo-500 outline-none bg-white border border-indigo-100 rounded-xl shadow-sm cursor-pointer"
            value={category}
            type="text"
            placeholder="--select category--"
            id="category"
          />
          <div className={`absolute top-[101%] bg-white border border-indigo-100 rounded-xl shadow-lg w-full transition-all z-50 ${cateShow ? "scale-100" : "scale-0"}`}>
            <div className="w-full px-4 py-2 fixed bg-white rounded-t-xl">
              <input
                value={searchValue}
                onChange={categorySearch}
                className="px-3 py-1 w-full focus:border-indigo-500 outline-none bg-gray-50 border border-indigo-100 rounded-lg"
                type="text"
                placeholder="search"
              />
            </div>
            <div className="pt-14"></div>
            <div className="flex flex-col h-[200px] overflow-y-scroll">
              {allCategory.map((c, i) => (
                <span
                  key={i}
                  className={`px-4 py-2 hover:bg-indigo-100 hover:text-indigo-700 w-full cursor-pointer transition ${category === c.name ? "bg-indigo-200 font-medium" : ""}`}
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
        </div>
        <div className="flex flex-col w-full gap-2">
          <label htmlFor="stock" className="text-gray-700 font-medium">Stock</label>
          <input
            className="px-4 py-2 focus:border-indigo-500 outline-none bg-white border border-indigo-100 rounded-xl shadow-sm"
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

      {/* Price & Discount */}
      <div className="flex flex-col md:flex-row gap-4 w-full">
        <div className="flex flex-col w-full gap-2 relative">
          <label htmlFor="price" className="text-gray-700 font-medium">Price</label>
          <input
            id="price"
            name="price"
            value={state.price}
            onChange={inputHandle}
            type="number"
            placeholder="price"
            className="px-4 py-2 focus:border-indigo-500 outline-none bg-white border border-indigo-100 rounded-xl shadow-sm"
          />
          <div className="flex gap-2 mt-2 flex-wrap">
            {aiSuggestions.price.map((p, i) => (
              <span
                key={i}
                onClick={() => setState((prev) => ({ ...prev, price: p }))}
                className="bg-green-500 px-3 py-1 rounded-full cursor-pointer hover:bg-green-400 text-white text-sm shadow-md"
              >
                {p}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col w-full gap-2 relative">
          <label htmlFor="discount" className="text-gray-700 font-medium">Discount</label>
          <input
            id="discount"
            name="discount"
            value={state.discount}
            onChange={inputHandle}
            type="number"
            placeholder="%discount%"
            className="px-4 py-2 focus:border-indigo-500 outline-none bg-white border border-indigo-100 rounded-xl shadow-sm"
          />
          <div className="flex gap-2 mt-2 flex-wrap">
            {aiSuggestions.discount.map((d, i) => (
              <span
                key={i}
                onClick={() => setState((prev) => ({ ...prev, discount: d }))}
                className="bg-yellow-500 px-3 py-1 rounded-full cursor-pointer hover:bg-yellow-400 text-white text-sm shadow-md"
              >
                {d}%
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="flex flex-col w-full gap-2 mb-5">
        <label htmlFor="description" className="text-gray-700 font-medium">Description</label>
        <JoditEditor ref={editor} value={content} tabIndex={1} onBlur={(newContent) => setContent(newContent)} />
      </div>

      {/* Images */}
      <div className="grid lg:grid-cols-4 grid-cols-1 md:grid-cols-3 sm:grid-cols-2 gap-4 w-full mb-4">
        {previewList.map((src, i) => (
          <div key={i} className="rounded-xl overflow-hidden border border-indigo-100 shadow-sm">
            <label className="h-[180px] block" htmlFor={`img-${i}`}>
              <img
                className="h-full w-full object-cover"
                src={src}
                alt={`preview-${i}`}
                onError={(e) => (e.currentTarget.src = FALLBACK_AI_IMG)}
              />
            </label>
            <input
              onChange={(e) => changeImage(imageShow[i], e.target.files)}
              type="file"
              id={`img-${i}`}
              className="hidden"
              accept="image/*"
            />
          </div>
        ))}
      </div>

      {/* Update Button */}
      <div className="flex">
        <button
          disabled={loader}
          className="bg-gradient-to-r from-blue-500 to-indigo-600 w-[200px] hover:shadow-blue-500/30 hover:shadow-lg text-white rounded-xl px-7 py-2 mb-3 flex justify-center items-center transition-all duration-300"
        >
          {loader ? <PropagateLoader color="#fff" size={10} /> : "Update product"}
        </button>
      </div>
    </form>

    {/* Floating AI Button */}
    <div className="fixed bottom-5 right-5 z-50">
      <button
        onClick={() => setAiVisible(!aiVisible)}
        className="bg-gradient-to-r from-indigo-500 to-violet-500 p-4 rounded-full shadow-lg text-white hover:scale-105 transition-all duration-300"
      >
        🤖
      </button>

      {aiVisible && (
        <div className="mt-2 flex flex-col gap-2 bg-white border border-indigo-100 p-4 rounded-xl shadow-lg">
          {['name', 'price', 'discount', 'image', 'bestImage'].map((type) => (
            <button
              key={type}
              onClick={() => handleAISuggestion(type)}
              className="bg-indigo-100 hover:bg-indigo-200 text-indigo-700 px-3 py-1 rounded-lg text-sm transition"
            >
              {aiLoading[type] ? "Loading..." : type}
            </button>
          ))}
        </div>
      )}
    </div>

    {/* AI Image & Text Suggestions */}
    {aiSuggestions.bestProductImage?.length > 0 && (
      <div className="mt-6 p-6 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl shadow-lg border border-indigo-100">
        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">✨ AI Enhanced Product Images</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {aiSuggestions.bestProductImage.map((img, i) =>
            img ? (
              <img
                key={i}
                src={img}
                alt={`AI Product ${i}`}
                className="rounded-lg shadow-md cursor-pointer hover:scale-105 transition"
                onClick={() => replaceImage(i, img)}
              />
            ) : (
              <div
                key={i}
                className="h-40 flex items-center justify-center text-gray-400 border border-indigo-100 rounded-md"
              >
                ❌ Failed to generate
              </div>
            )
          )}
        </div>
        <p className="text-gray-500 mt-2 text-sm">Click on an AI image to replace the original one.</p>
      </div>
    )}

    {aiSuggestions.imageSuggestions.length > 0 && (
      <div className="mt-6 p-6 bg-gradient-to-r from-pink-50 to-yellow-50 rounded-2xl shadow-lg border border-pink-100">
        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">🖼️ Image Suggestions</h2>
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{aiSuggestions.imageSuggestions.join("\n\n")}</ReactMarkdown>
      </div>
    )}

    {/* Insights */}
    {productInsights && typeof productInsights === "string" ? (
      <div className="mt-6 p-6 bg-gradient-to-r from-teal-50 to-emerald-50 rounded-2xl shadow-lg border border-teal-100">
        <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">📊 AI Insights</h2>

        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h3: ({ node, ...props }) => (
              <h3 {...props} className="text-lg text-indigo-600 border-b border-indigo-200 pb-1 mt-6" />
            ),
            h4: ({ node, ...props }) => <h4 {...props} className="text-md text-pink-500 mt-4" />,
            hr: () => <div className="my-4 border-t border-indigo-200" />,
            li: ({ node, children, ...props }) => (
              <li {...props} className="flex items-start gap-2 p-1 rounded-md text-gray-700">
                <span className="text-sm">•</span>
                <span>{children}</span>
              </li>
            ),
            p: ({ node, ...props }) => <p {...props} className="text-gray-600 leading-relaxed" />,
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
  );
};

export default EditProduct;