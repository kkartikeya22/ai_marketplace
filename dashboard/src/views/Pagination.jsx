import React from 'react'
import { BsChevronDoubleLeft, BsChevronDoubleRight } from 'react-icons/bs';

const Pagination = ({ pageNumber, setPageNumber, totalItem, parPage, showItem }) => {

    let totalPage = Math.ceil(totalItem / parPage)
    let startPage = pageNumber

    let dif = totalPage - pageNumber;

    if (dif <= showItem) {
        startPage = totalPage - showItem
    }
    let endPage = startPage < 0 ? showItem : showItem + startPage

    if (startPage <= 0) {
        startPage = 1
    }
    const createBtn = () => {
        const btns = []

        for (let i = startPage; i < endPage; i++) {
            btns.push(
                <li onClick={() => setPageNumber(i)} className={`
                    ${pageNumber === i ? 'bg-indigo-500 shadow-lg shadow-indigo-500/50 text-white' : 'bg-slate-700 hover:bg-indigo-500 shadow-lg hover:shadow-indigo-500/50 hover:text-white text-[#d0d2d6]'} w-[33px] h-[33px] rounded-full flex justify-center items-center cursor-pointer`
                }>
                    {i}
                </li>
            )
        }
        return btns
    }

    return (
        <ul className="flex gap-3 justify-center items-center mt-6">
            {pageNumber > 1 && (
                <li
                    onClick={() => setPageNumber(pageNumber - 1)}
                    className="w-9 h-9 rounded-full flex justify-center items-center 
                 bg-gradient-to-r from-pink-100 to-pink-200 
                 text-pink-700 cursor-pointer shadow-md 
                 hover:scale-110 hover:shadow-lg transition-all duration-300"
                >
                    <BsChevronDoubleLeft />
                </li>
            )}

            {createBtn()}

            {pageNumber < totalPage && (
                <li
                    onClick={() => setPageNumber(pageNumber + 1)}
                    className="w-9 h-9 rounded-full flex justify-center items-center 
                 bg-gradient-to-r from-blue-100 to-blue-200 
                 text-blue-700 cursor-pointer shadow-md 
                 hover:scale-110 hover:shadow-lg transition-all duration-300"
                >
                    <BsChevronDoubleRight />
                </li>
            )}
        </ul>

    )
}

export default Pagination