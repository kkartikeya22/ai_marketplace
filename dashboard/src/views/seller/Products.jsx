import React, { useState, useEffect } from 'react';
import { FaEdit, FaTrash } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { GiKnightBanner } from 'react-icons/gi';
import { useSelector, useDispatch } from 'react-redux';
import Pagination from '../Pagination';
import Search from '../components/Search';
import { get_products, delete_product } from '../../store/Reducers/productReducer';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { PropagateLoader } from 'react-spinners';  // 👈 spinner loader
import { overrideStyle } from '../../utils/utils'; // 👈 you already use this in EditProduct

const Products = () => {
    const dispatch = useDispatch();
    const { products, totalProduct, insights, loader } = useSelector(state => state.product);

    const [currentPage, setCurrentPage] = useState(1);
    const [searchValue, setSearchValue] = useState('');
    const [parPage, setParPage] = useState(5);

    // Fetch products
    useEffect(() => {
        dispatch(get_products({ parPage: parseInt(parPage), page: parseInt(currentPage), searchValue }));
    }, [searchValue, currentPage, parPage, dispatch]);

    const handleDelete = (productId) => {
        dispatch(delete_product(productId)).then(() => {
            dispatch(get_products({ parPage: parseInt(parPage), page: parseInt(currentPage), searchValue }));
        });
    };

    return (
        <div className='px-2 lg:px-7 pt-5'>
            <div className='w-full p-4 bg-[#283046] rounded-md'>
                <Search setParPage={setParPage} setSearchValue={setSearchValue} searchValue={searchValue} />

                {/* Loader */}
                {loader ? (
                    <div className="flex justify-center items-center py-20">
                        <PropagateLoader color="#4f46e5" cssOverride={overrideStyle} />
                    </div>
                ) : (
                    <>
                        {/* Products Table */}
                        <div className='relative overflow-x-auto mt-5'>
                            <table className='w-full text-sm text-left text-[#d0d2d6]'>
                                <thead className='text-sm text-[#d0d2d6] uppercase border-b border-slate-700'>
                                    <tr>
                                        <th className='py-3 px-4'>No</th>
                                        <th className='py-3 px-4'>Image</th>
                                        <th className='py-3 px-4'>Name</th>
                                        <th className='py-3 px-4'>Category</th>
                                        <th className='py-3 px-4'>Brand</th>
                                        <th className='py-3 px-4'>Price</th>
                                        <th className='py-3 px-4'>Discount</th>
                                        <th className='py-3 px-4'>Stock</th>
                                        <th className='py-3 px-4'>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products.map((d, i) => (
                                        <tr key={d._id || i}>
                                            <td className='py-1 px-4'>{i + 1}</td>
                                            <td className='py-1 px-4'>
                                                <img className='w-[45px] h-[45px]' src={d.images[0]} alt={d.name} />
                                            </td>
                                            <td className='py-1 px-4'>{d?.name?.slice(0, 16)}...</td>
                                            <td className='py-1 px-4'>{d.category}</td>
                                            <td className='py-1 px-4'>{d.brand}</td>
                                            <td className='py-1 px-4'>${d.price}</td>
                                            <td className='py-1 px-4'>{d.discount === 0 ? 'no discount' : `${d.discount}%`}</td>
                                            <td className='py-1 px-4'>{d.stock}</td>
                                            <td className='py-1 px-4'>
                                                <div className='flex gap-4'>
                                                    <Link to={`/seller/dashboard/edit-product/${d._id}`} className='p-[6px] bg-yellow-500 rounded hover:shadow-lg hover:shadow-yellow-500/50'>
                                                        <FaEdit />
                                                    </Link>
                                                    <button onClick={() => handleDelete(d._id)} className='p-[6px] bg-red-500 rounded hover:shadow-lg hover:shadow-red-500/50'>
                                                        <FaTrash />
                                                    </button>
                                                    <Link to={`/seller/dashboard/add-banner/${d._id}`} className='p-[6px] bg-cyan-500 rounded hover:shadow-lg hover:shadow-cyan-500/50'>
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
                            <div className='w-full flex justify-end mt-4'>
                                <Pagination
                                    pageNumber={currentPage}
                                    setPageNumber={setCurrentPage}
                                    totalItem={totalProduct}
                                    parPage={parPage}
                                    showItem={4}
                                />
                            </div>
                        )}

                        {/* Insights Section */}
                        {insights && typeof insights === 'string' ? (
                            <div className='mt-6 p-6 bg-[#111827] rounded-xl shadow-lg border border-gray-700'>
                                <h2 className='text-xl font-bold text-white mb-4 flex items-center gap-2'>
                                    📊 AI Insights
                                    <span className='px-2 py-1 text-xs rounded-full bg-indigo-500 text-white'>Analyzed</span>
                                </h2>

                                <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                        h3: ({ node, ...props }) => <h3 {...props} className="text-lg text-indigo-400 border-b border-gray-700 pb-1 mt-6" />,
                                        h4: ({ node, ...props }) => <h4 {...props} className="text-md text-pink-400 mt-4" />,
                                        hr: () => <div className="my-4 border-t border-gray-700" />,
                                        li: ({ node, children, ...props }) => {
                                            let badge = "ℹ️";
                                            let textColor = "text-gray-200";

                                            const text = String(children).toLowerCase();
                                            if (text.includes("critical")) {
                                                badge = "🚨";
                                                textColor = "text-red-300";
                                            } else if (text.includes("warning")) {
                                                badge = "⚠️";
                                                textColor = "text-yellow-300";
                                            } else if (text.includes("good") || text.includes("success")) {
                                                badge = "✅";
                                                textColor = "text-green-300";
                                            }

                                            return (
                                                <li {...props} className={`flex items-start gap-2 p-1 rounded-md ${textColor}`}>
                                                    <span className="text-sm">{badge}</span>
                                                    <span>{children}</span>
                                                </li>
                                            );
                                        },
                                        p: ({ node, ...props }) => <p {...props} className="text-gray-300 leading-relaxed" />
                                    }}
                                >
                                    {insights}
                                </ReactMarkdown>
                            </div>
                        ) : (
                            <p className='mt-4 text-gray-400'>⚠️ Insights not available or No data available</p>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default Products;
